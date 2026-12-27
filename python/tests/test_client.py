from __future__ import annotations

import http.client
import json
import pathlib
import re
import socket
import threading
import urllib.error
from http.server import BaseHTTPRequestHandler, HTTPServer
from typing import Any, Dict, List, Mapping, Tuple

import pytest

from reviewcensus import ReviewCensus, ReviewCensusError, __version__, company_domain
from reviewcensus import client as client_module

BASE = "https://api.reviewcensus.com/trustpilot"


def answer(body: Any, status: int = 200, **headers: str) -> Tuple[int, Dict[str, str], bytes]:
    return status, {name.replace("_", "-"): value for name, value in headers.items()}, json.dumps(body).encode()


def client(*answers: Any, **options: Any) -> Tuple[ReviewCensus, List[Tuple[str, Mapping[str, str]]]]:
    calls: List[Tuple[str, Mapping[str, str]]] = []
    waiting = list(answers)

    def send(url: str, headers: Mapping[str, str], timeout: float) -> Any:
        calls.append((url, headers))
        reply = waiting.pop(0) if waiting else answer({})
        if isinstance(reply, Exception):
            raise reply
        return reply

    return ReviewCensus("test-key", send=send, **options), calls


@pytest.fixture(autouse=True)
def waits(monkeypatch: pytest.MonkeyPatch) -> List[float]:
    seconds: List[float] = []
    monkeypatch.setattr(client_module.time, "sleep", seconds.append)
    return seconds


def test_every_endpoint_and_the_key_only_in_its_header() -> None:
    api, calls = client()
    api.company("nike.com")
    api.company_snapshot("https://www.trustpilot.com/review/www.nike.com?stars=1")
    api.company_history("nike.com", since_days=90)
    api.competitors("nike.com", same_country=False, limit=5)
    api.reviews("https://www.nike.com/men", stars=[1, 2], languages="en", date="last30days", page=2)
    api.review_count("nike.com")
    api.search_companies("air max", country="GB", sort_by="reviewcount desc")
    api.suggestions("nik")
    api.search_categories("bank")
    api.categories()
    api.category_companies("bank", country="GB", sort="trustscore")
    api.category_summary(limit=5)
    api.score_movers(category="bank", direction="down")
    api.companies(category="bank", max_trust_score=2.5, min_reviews=500)
    api.domain_record("nike.com")
    api.google_play_reviews("com.nike.omega", limit=10)
    api.app_store_reviews(1095459556, country="GB")
    api.usage(days=7)
    assert [url.replace(BASE, "") for url, _ in calls] == [
        "/company/details?domain=nike.com",
        "/insights/companies/by-domain/nike.com",
        "/company/history?domain=nike.com&sinceDays=90",
        "/company/competitors?domain=nike.com&sameCountry=false&limit=5",
        "/feedbacks/filtered?domain=nike.com&stars=1%2C2&languages=en&date=last30days&page=2",
        "/reviews/count?domain=nike.com",
        "/businessunits/search?query=air+max&country=GB&sortBy=reviewcount+desc",
        "/suggestions?query=nik",
        "/categories/search?query=bank",
        "/categories/all",
        "/category/bank/companies?country=GB&sort=trustscore",
        "/insights/categories/summary?limit=5",
        "/data/movers?category=bank&direction=down",
        "/data/leads?category=bank&maxTrustScore=2.5&minReviews=500",
        "/domain/intelligence?domain=nike.com",
        "/google-play/reviews?appId=com.nike.omega&limit=10",
        "/app-store/reviews?appId=1095459556&country=GB",
        "/usage?days=7",
    ]
    assert all(headers["x-api-key"] == "test-key" and "test-key" not in url for url, headers in calls)


def test_requests_left_after_an_answer() -> None:
    api, _ = client(answer({}, x_requests_left="99"))
    assert api.requests_left is None
    api.categories()
    assert api.requests_left == 99


def test_a_busy_api_is_asked_again_after_the_time_it_says(waits: List[float]) -> None:
    api, calls = client(answer({"error": {"code": "too_fast", "message": "Too fast."}}, 429, retry_after="2"), answer({"a": 1}))
    assert api.categories() == {"a": 1}
    assert (len(calls), waits) == (2, [2.0])


def test_a_key_without_requests_is_not_asked_again() -> None:
    api, calls = client(answer({"error": {"code": "used_up", "message": "No requests left."}}, 429))
    with pytest.raises(ReviewCensusError, match="No requests left") as caught:
        api.categories()
    assert (caught.value.code, caught.value.status, len(calls)) == ("used_up", 429, 1)


def test_nobody_answers() -> None:
    api, calls = client(*[urllib.error.URLError("refused")] * 3)
    with pytest.raises(ReviewCensusError) as caught:
        api.categories()
    assert (caught.value.code, len(calls)) == ("network", 3)


def test_a_request_that_takes_too_long_is_not_asked_again() -> None:
    for error in (socket.timeout("timed out"), urllib.error.URLError(socket.timeout("timed out"))):
        api, calls = client(error)
        with pytest.raises(ReviewCensusError):
            api.categories()
        assert len(calls) == 1


def test_a_connection_that_breaks_is_not_asked_again() -> None:
    for error in (http.client.RemoteDisconnected("closed"), http.client.BadStatusLine("?"), ConnectionResetError("reset")):
        api, calls = client(error, answer({"a": 1}))
        with pytest.raises(ReviewCensusError) as caught:
            api.categories()
        assert (caught.value.code, len(calls)) == ("network", 1)


def test_only_a_503_is_asked_again_of_the_errors_of_a_server() -> None:
    api, calls = client((503, {}, b"<html>"), answer({"a": 1}))
    assert api.categories() == {"a": 1}
    assert len(calls) == 2
    for status in (500, 502, 504):
        api, calls = client((status, {}, b"<html>"), answer({"a": 1}))
        with pytest.raises(ReviewCensusError, match=f"HTTP {status}"):
            api.categories()
        assert len(calls) == 1


def test_an_answer_cut_on_the_way_is_not_asked_again() -> None:
    asked = []

    class Half(BaseHTTPRequestHandler):
        def do_GET(self) -> None:
            asked.append(self.path)
            self.send_response(200)
            self.send_header("content-length", "100")
            self.end_headers()
            self.wfile.write(b'{"categories"')

        def log_message(self, *args: Any) -> None:
            pass

    server = HTTPServer(("127.0.0.1", 0), Half)
    threading.Thread(target=server.serve_forever, daemon=True).start()
    try:
        with pytest.raises(ReviewCensusError, match="broke on the way") as caught:
            ReviewCensus("test-key", base_url=f"http://127.0.0.1:{server.server_port}").categories()
    finally:
        server.shutdown()
        server.server_close()
    assert (caught.value.code, caught.value.status, len(asked)) == ("network", 200, 1)


def test_a_broken_good_answer_is_not_asked_again() -> None:
    api, calls = client((200, {}, b'{"categories": ['))
    with pytest.raises(ReviewCensusError, match="not valid JSON"):
        api.categories()
    assert len(calls) == 1


def test_an_answer_that_is_not_from_the_api() -> None:
    api, _ = client((403, {}, b"<html>"))
    with pytest.raises(ReviewCensusError, match="HTTP 403"):
        api.categories()


def test_company_domains() -> None:
    assert company_domain(" HTTPS://www.Nike.com/men?a=1 ") == "nike.com"
    assert company_domain("fr-be.trustpilot.com/review/www.shop.co.uk") == "shop.co.uk"
    assert company_domain("trustpilot.com") == "trustpilot.com"
    for wrong in ("", "nike", "..", "air max.com"):
        with pytest.raises(ReviewCensusError):
            company_domain(wrong)


def test_a_key_pasted_badly_is_refused_without_showing_it() -> None:
    with pytest.raises(ReviewCensusError, match="^The key has a space") as caught:
        ReviewCensus("secret\nsecond")
    assert "secret" not in str(caught.value)


def test_the_key_comes_from_the_environment(monkeypatch: pytest.MonkeyPatch) -> None:
    monkeypatch.delenv("REVIEWCENSUS_KEY", raising=False)
    with pytest.raises(ReviewCensusError, match="plan=trial"):
        ReviewCensus()
    monkeypatch.setenv("REVIEWCENSUS_KEY", "from-env")
    ReviewCensus()


def test_the_version_is_the_one_of_the_package() -> None:
    text = (pathlib.Path(__file__).parents[1] / "pyproject.toml").read_text(encoding="utf-8")
    found = re.search(r'^version = "([^"]+)"', text, re.MULTILINE)
    assert found and found.group(1) == __version__
