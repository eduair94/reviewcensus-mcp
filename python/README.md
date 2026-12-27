# reviewcensus

<!-- mcp-name: com.reviewcensus/trustpilot -->

Trustpilot scores, reviews, score history and company lists, for Python and AI apps. One package with a client and a local
MCP server, and no dependencies. The same for Node.js: [`reviewcensus` on npm](https://www.npmjs.com/package/reviewcensus).

> Independent service. Not affiliated with, endorsed by or sponsored by Trustpilot A/S. This is an unofficial API: it reads
> public Trustpilot pages. Trustpilot is a trademark of Trustpilot A/S, named here only to describe the source of the data.

## MCP server on your machine

```bash
uvx reviewcensus mcp
```

It works without a key, with five shortened reviews per answer, people and contacts hidden, and 30 questions in 15
minutes, 100 a day. Put your key in `REVIEWCENSUS_KEY` for the rest.

**Claude Code**

```bash
claude mcp add trustpilot -e REVIEWCENSUS_KEY=your-key -- uvx reviewcensus mcp
```

**Claude Desktop, Cursor and other apps** with an `mcpServers` file:

```json
{
  "mcpServers": {
    "trustpilot": {
      "command": "uvx",
      "args": ["reviewcensus", "mcp"],
      "env": { "REVIEWCENSUS_KEY": "your-key" }
    }
  }
}
```

The command connects your app to the hosted server `https://api.reviewcensus.com/mcp`, so new tools appear without an update.
Apps that accept an address can use that one directly.

## Balance and usage of your key

```bash
REVIEWCENSUS_KEY=your-key uvx reviewcensus usage
```

In PowerShell: `$env:REVIEWCENSUS_KEY="your-key"; uvx reviewcensus usage`

Requests left, when the key ends, how long the balance lasts, and what you asked per day. It is free. In code it is
`usage()`, and in an AI app the tool `trustpilot_usage`.

## In your code

An answer uses one request. So does "not found" (404): a company that is not on Trustpilot, or a page past the last one.
What the API refuses or cannot read uses none. When an answer is lost on the way it may have been counted, so the client
does not ask again.

The API needs a key. A [trial key](https://reviewcensus.com/start?plan=trial) gives 100 requests for 7 days, free and without
a card. For more, see the [prices](https://reviewcensus.com/pricing).

```bash
pip install reviewcensus
```

```python
from reviewcensus import ReviewCensus

api = ReviewCensus()  # reads REVIEWCENSUS_KEY

rating = api.company("nike.com")["data"]["rating"]
complaints = api.reviews("nike.com", stars=[1, 2], languages="en", date="last30days")
print(rating["trustScore"], len(complaints["data"]["pageProps"]["reviews"]), api.requests_left)
```

| Method | What it returns |
| --- | --- |
| `company(domain)` | Score, star split, categories, contacts and replies to negative reviews, read when you ask |
| `company_snapshot(domain)` | The same company as stored at the last check, with its date |
| `company_history(domain, since_days=)` | Score, stars and review count on every day they changed |
| `competitors(domain, same_country=)` | Other companies with the same main category |
| `reviews(domain, stars=, languages=, date=, ...)` | Reviews, 20 per page |
| `review_count(domain)` | How many reviews a company has |
| `search_companies(query, country=, sort_by=)` | Companies that match a name or a website |
| `suggestions(query)` | Search suggestions for the first letters of a name |
| `search_categories(query)`, `categories()` | Category ids that match a word, or the whole tree |
| `category_companies(category_id, country=, sort=)` | Companies that Trustpilot lists in a category |
| `category_summary(limit=)` | Companies and reviews on record per category |
| `score_movers(category=, country=, ...)` | Companies whose score rose or fell most |
| `companies(category=, country=, max_trust_score=, ...)` | Companies by score, size and share of negative reviews answered |
| `domain_record(domain)` | Age of a domain, registrar, certificate and warnings |
| `google_play_reviews(app_id)`, `app_store_reviews(app_id)` | Rating and newest reviews of an app |
| `usage(days=)` | Balance and usage of your key, free |

A `domain` is the website of the company; any address of it works, also the one of its Trustpilot page. With filters, a list
of reviews ends at page 100.

A refused request raises `ReviewCensusError` with `code`, `status` and the reason as its text. When the API is busy the client
waits and asks again, twice at most; `ReviewCensus(retries=0)` turns that off. Python 3.8 or later.

Do not put your key in the code of a web page: everyone who opens it can read the key. What the data may be used for is in the
[acceptable use](https://reviewcensus.com/legal/acceptable-use).

[Documentation](https://reviewcensus.com/docs) · [Source](https://github.com/eduair94/reviewcensus-mcp) · hello@reviewcensus.com · MIT
