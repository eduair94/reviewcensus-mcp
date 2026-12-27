"""Client of the ReviewCensus API, with the standard library only."""

from __future__ import annotations

import http.client
import json
import os
import re
import socket
import time
import urllib.error
import urllib.request
from typing import Any, Callable, Dict, Mapping, Optional, Sequence, Tuple, Union, cast
from urllib.parse import quote, urlencode

from .key_usage import KeyUsage

BASE_URL = "https://api.reviewcensus.com"
__version__ = "1.0.0"

Json = Dict[str, Any]
#: Status, headers with lower case names, and body of an answer.
Answer = Tuple[int, Mapping[str, str], bytes]


class ReviewCensusError(Exception):
    """A refused or failed request. ``code`` is the one of the API, or ``config`` and ``network``."""

    def __init__(self, message: str, code: str, status: Optional[int] = None) -> None:
        super().__init__(message)
        self.code = code
        self.status = status


def company_domain(domain_or_url: str) -> str:
    """The website of a company out of any address of it, also the one of its Trustpilot page."""

    address = re.sub(r"^[a-z]+://", "", domain_or_url.strip().lower())
    page = re.match(r"(?:[a-z-]+\.)?trustpilot\.com/review/([^/?#\s]+)", address)
    domain = re.sub(r"^www\.|\.$", "", re.split(r"[/?#]", page.group(1) if page else address)[0])
    if not re.match(r"[^\s.]+(\.[^\s.]+)+\Z", domain):
        raise ReviewCensusError("That is not the website of a company, such as nike.com.", "config")
    return domain


class _SameHostOnly(urllib.request.HTTPRedirectHandler):
    """The API never redirects. Following one would send the key to another address."""

    def redirect_request(self, *args: Any, **kwargs: Any) -> None:
        return None


def _send(url: str, headers: Mapping[str, str], timeout: float) -> Answer:
    request = urllib.request.Request(url, headers=dict(headers))
    try:
        with urllib.request.build_opener(_SameHostOnly).open(request, timeout=timeout) as response:
            try:
                return response.status, _lower(response.headers), response.read()
            except (OSError, http.client.HTTPException) as error:
                # It was counted already: asking again would count twice.
                raise ReviewCensusError("The answer of the API broke on the way.", "network", response.status) from error
    except urllib.error.HTTPError as error:
        with error:
            return error.code, _lower(error.headers), error.read()


def _lower(headers: Any) -> Dict[str, str]:
    return {name.lower(): value for name, value in headers.items()}


class ReviewCensus:
    """Trustpilot scores, reviews and company lists.

    ``api_key`` defaults to the variable ``REVIEWCENSUS_KEY``. ``retries`` is how often a request is repeated when the API
    is busy or cannot be reached; one that may have been counted is never repeated.
    """

    def __init__(
        self,
        api_key: Optional[str] = None,
        *,
        base_url: str = BASE_URL,
        timeout: float = 60.0,
        retries: int = 2,
        send: Callable[[str, Mapping[str, str], float], Answer] = _send,
    ) -> None:
        key = (api_key or os.environ.get("REVIEWCENSUS_KEY", "")).strip()
        if not key:
            raise ReviewCensusError(
                "Set REVIEWCENSUS_KEY or pass api_key. "
                "Free trial key: https://reviewcensus.com/start?plan=trial",
                "config",
            )
        if not re.match(r"[\x21-\x7e]+\Z", key):
            # Sent as it is, the error of the standard library would show it.
            raise ReviewCensusError(
                "The key has a space, a line break or another character that keys do not have.", "config"
            )
        self._headers = {
            "accept": "application/json",
            "x-api-key": key,
            "user-agent": f"reviewcensus-python/{__version__}",
        }
        self._base_url = base_url.rstrip("/")
        self._timeout = timeout
        self._retries = retries
        self._send = send
        #: Requests the key had left at the last answer.
        self.requests_left: Optional[int] = None

    def company(self, domain: str) -> Json:
        """Score, star split, categories, contacts and how the company answers negative reviews, read when you ask."""

        return self._get("/trustpilot/company/details", domain=company_domain(domain))

    def company_snapshot(self, domain: str) -> Json:
        """The same company as stored at the last check, with its date in ``lastSeenAt``. Faster than ``company``."""

        return self._get(f"/trustpilot/insights/companies/by-domain/{quote(company_domain(domain), safe='')}")

    def company_history(self, domain: str, *, since_days: Optional[int] = None) -> Json:
        """Score, stars and review count on every day one of them changed. Without ``since_days``, everything on record."""

        return self._get("/trustpilot/company/history", domain=company_domain(domain), sinceDays=since_days)

    def competitors(
        self,
        domain: str,
        *,
        same_country: Optional[bool] = None,
        limit: Optional[int] = None,
        page: Optional[int] = None,
    ) -> Json:
        """Other companies with the same main category, largest first. ``same_country=False`` looks in every country."""

        return self._get(
            "/trustpilot/company/competitors",
            domain=company_domain(domain),
            sameCountry=same_country,
            limit=limit,
            page=page,
        )

    def reviews(
        self,
        domain: str,
        *,
        stars: Union[int, Sequence[int], None] = None,
        languages: Union[str, Sequence[str], None] = None,
        date: Optional[str] = None,
        verified: Optional[bool] = None,
        replies: Optional[bool] = None,
        search: Optional[str] = None,
        sort: Optional[str] = None,
        page: Optional[int] = None,
    ) -> Json:
        """Reviews of a company, 20 per page. With a filter the pages end at 100.

        ``date``: last30days, last3months, last6months or last12months. ``sort``: recency or relevance.
        """

        return self._get(
            "/trustpilot/feedbacks/filtered",
            domain=company_domain(domain),
            stars=stars,
            languages=languages,
            date=date,
            verified=verified,
            replies=replies,
            search=search,
            sort=sort,
            page=page,
        )

    def review_count(self, domain: str) -> Json:
        """How many reviews a company has."""

        return self._get("/trustpilot/reviews/count", domain=company_domain(domain))

    def search_companies(
        self, query: str, *, country: Optional[str] = None, sort_by: Optional[str] = None, page: Optional[int] = None
    ) -> Json:
        """Companies that match a name or a website.

        ``sort_by``: relevance, trustscore desc, trustscore asc, reviewcount desc or reviewcount asc.
        """

        return self._get("/trustpilot/businessunits/search", query=query, country=country, sortBy=sort_by, page=page)

    def suggestions(self, query: str) -> Json:
        """Search suggestions for the first letters of a name."""

        return self._get("/trustpilot/suggestions", query=query)

    def search_categories(self, query: str) -> Json:
        """Category ids that match a word."""

        return self._get("/trustpilot/categories/search", query=query)

    def categories(self) -> Json:
        """The whole category tree, with its ids."""

        return self._get("/trustpilot/categories/all")

    def category_companies(
        self, category_id: str, *, country: Optional[str] = None, sort: Optional[str] = None, page: Optional[int] = None
    ) -> Json:
        """Companies that Trustpilot lists in a category. ``sort``: latest_review, trustscore or reviews_count."""

        return self._get(
            f"/trustpilot/category/{quote(category_id, safe='')}/companies", country=country, sort=sort, page=page
        )

    def category_summary(self, *, limit: Optional[int] = None) -> Json:
        """How many companies and reviews are on record per category. ``limit`` goes up to 100."""

        return self._get("/trustpilot/insights/categories/summary", limit=limit)

    def score_movers(
        self,
        *,
        category: Optional[str] = None,
        country: Optional[str] = None,
        window_days: Optional[int] = None,
        direction: Optional[str] = None,
        min_reviews: Optional[int] = None,
        limit: Optional[int] = None,
    ) -> Json:
        """Companies whose score rose or fell most, biggest change first. Needs ``category``, ``country`` or both.

        ``direction``: any, up or down.
        """

        return self._get(
            "/trustpilot/data/movers",
            category=category,
            country=country,
            windowDays=window_days,
            direction=direction,
            minReviews=min_reviews,
            limit=limit,
        )

    def companies(
        self,
        *,
        category: Optional[str] = None,
        country: Optional[str] = None,
        min_trust_score: Optional[float] = None,
        max_trust_score: Optional[float] = None,
        min_reviews: Optional[int] = None,
        max_reviews: Optional[int] = None,
        max_reply_percentage: Optional[int] = None,
        sort_by: Optional[str] = None,
        order: Optional[str] = None,
        limit: Optional[int] = None,
        page: Optional[int] = None,
    ) -> Json:
        """Companies by category, country, score, size and share of negative reviews answered.

        ``sort_by``: numberOfReviews or trustScore. ``order``: desc or asc.
        """

        return self._get(
            "/trustpilot/data/leads",
            category=category,
            country=country,
            minTrustScore=min_trust_score,
            maxTrustScore=max_trust_score,
            minReviews=min_reviews,
            maxReviews=max_reviews,
            maxReplyPercentage=max_reply_percentage,
            sortBy=sort_by,
            order=order,
            limit=limit,
            page=page,
        )

    def domain_record(self, domain: str) -> Json:
        """Age of a domain, registrar, certificate, mail servers and simple warnings."""

        return self._get("/trustpilot/domain/intelligence", domain=company_domain(domain))

    def google_play_reviews(
        self, app_id: str, *, language: Optional[str] = None, country: Optional[str] = None, limit: Optional[int] = None
    ) -> Json:
        """Rating and newest reviews of an Android app. ``app_id`` is its package name, as ``com.nike.omega``."""

        return self._get(
            "/trustpilot/google-play/reviews", appId=app_id, language=language, country=country, limit=limit
        )

    def app_store_reviews(self, app_id: Union[str, int], *, country: Optional[str] = None) -> Json:
        """Rating and newest reviews of an iPhone app. ``app_id`` is the number after ``id`` in its App Store address."""

        return self._get("/trustpilot/app-store/reviews", appId=app_id, country=country)

    def usage(self, *, days: Optional[int] = None) -> KeyUsage:
        """Requests left, when the key ends and what it asked in the last 7, 30 or 90 days. Free: it is not counted."""

        return cast(KeyUsage, self._get("/trustpilot/usage", days=days))

    def _get(self, path: str, **query: Any) -> Json:
        given = {name: _text(value) for name, value in query.items() if value is not None}
        url = self._base_url + path + ("?" + urlencode(given) if given else "")
        attempt = 0
        while True:
            last = attempt >= self._retries
            wait = 0.5 * 2**attempt
            try:
                status, headers, body = self._send(url, self._headers, self._timeout)
            except (OSError, http.client.HTTPException) as error:
                # Before Python 3.10 a socket that waits too long has an error of its own.
                timed_out = isinstance(getattr(error, "reason", error), (TimeoutError, socket.timeout))
                # An error with a reason is of a connection that did not open. Once the request left, the API may have
                # counted it: asking again would count twice.
                if last or timed_out or not isinstance(error, urllib.error.URLError):
                    raise ReviewCensusError(f"Could not reach the API: {error}", "network") from error
            else:
                if "x-requests-left" in headers:
                    self.requests_left = int(headers["x-requests-left"])
                if 200 <= status < 300:
                    return _parsed(body, status)
                # Only 503 and a 429 that says when to come back are sure to be free. Without retry-after, 429 means that the
                # key has no requests left.
                after = headers.get("retry-after", "")
                if last or not (status == 503 or (status == 429 and after.isdigit())):
                    raise _refusal(status, body)
                if after.isdigit():
                    wait = min(float(after), 60.0)
            time.sleep(wait)
            attempt += 1


def _text(value: Any) -> str:
    if isinstance(value, (list, tuple, set, range)):
        return ",".join(map(str, value))
    return str(value).lower() if isinstance(value, bool) else str(value)


def _parsed(body: bytes, status: int) -> Json:
    """The JSON of a good answer. It was counted already, so a broken one is an error and not a reason to ask again."""

    try:
        return cast(Json, json.loads(body))
    except ValueError as error:
        raise ReviewCensusError("The answer of the API is not valid JSON.", "network", status) from error


def _refusal(status: int, body: bytes) -> ReviewCensusError:
    try:
        error = json.loads(body)["error"]
        return ReviewCensusError(error["message"], error["code"], status)
    except (ValueError, KeyError, TypeError):  # not our JSON: a proxy on the way answered
        return ReviewCensusError(f"HTTP {status}", "http", status)
