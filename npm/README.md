# reviewcensus

Trustpilot scores, reviews, score history and company lists, for TypeScript, JavaScript and AI apps. One package with a typed
client and a local MCP server, and no dependencies. The same for Python: [`reviewcensus` on PyPI](https://pypi.org/project/reviewcensus/).

> Independent service. Not affiliated with, endorsed by or sponsored by Trustpilot A/S. This is an unofficial API: it reads
> public Trustpilot pages. Trustpilot is a trademark of Trustpilot A/S, named here only to describe the source of the data.

## MCP server on your machine

```bash
npx -y reviewcensus mcp
```

It works without a key, with five shortened reviews per answer, people and contacts hidden, and 30 questions in 15
minutes, 100 a day. Put your key in `REVIEWCENSUS_KEY` for the rest.

**Claude Code**

```bash
claude mcp add trustpilot -e REVIEWCENSUS_KEY=your-key -- npx -y reviewcensus mcp
```

**Claude Desktop, Cursor and other apps** with an `mcpServers` file:

```json
{
  "mcpServers": {
    "trustpilot": {
      "command": "npx",
      "args": ["-y", "reviewcensus", "mcp"],
      "env": { "REVIEWCENSUS_KEY": "your-key" }
    }
  }
}
```

On Windows, if the app cannot start `npx`, use `"command": "cmd"` with `"args": ["/c", "npx", "-y", "reviewcensus", "mcp"]`.

The command connects your app to the hosted server `https://api.reviewcensus.com/mcp`, so new tools appear without an update.
Apps that accept an address can use that one directly.

## Balance and usage of your key

```bash
REVIEWCENSUS_KEY=your-key npx -y reviewcensus usage
```

In PowerShell: `$env:REVIEWCENSUS_KEY="your-key"; npx -y reviewcensus usage`

Requests left, when the key ends, how long the balance lasts, and what you asked per day. It is free. In code it is
`usage()`, and in an AI app the tool `trustpilot_usage`.

## In your code

An answer uses one request. So does "not found" (404): a company that is not on Trustpilot, or a page past the last one.
What the API refuses or cannot read uses none. When an answer is lost on the way it may have been counted, so the client
does not ask again.

The API needs a key. A [trial key](https://reviewcensus.com/start?plan=trial) gives 100 requests for 7 days, free and without
a card. For more, see the [prices](https://reviewcensus.com/pricing).

```bash
npm install reviewcensus
```

```ts
import { ReviewCensus } from 'reviewcensus';

const api = new ReviewCensus(); // reads REVIEWCENSUS_KEY

const { data } = await api.company('nike.com');
const complaints = await api.reviews('nike.com', { stars: [1, 2], languages: 'en', date: 'last30days' });
console.log(data.rating.trustScore, complaints.data.pageProps.reviews.length, api.requestsLeft);
```

| Method                                                 | What it returns                                                                            |
| ------------------------------------------------------ | ------------------------------------------------------------------------------------------ |
| `company(domain)`                                      | Score, star split, categories, contacts and replies to negative reviews, read when you ask |
| `companySnapshot(domain)`                              | The same company as stored at the last check, with its date                                |
| `companyHistory(domain, { sinceDays })`                | Score, stars and review count on every day they changed                                    |
| `competitors(domain, { sameCountry })`                 | Other companies with the same main category                                                |
| `reviews(domain, { stars, languages, date, ... })`     | Reviews, 20 per page                                                                       |
| `reviewCount(domain)`                                  | How many reviews a company has                                                             |
| `searchCompanies(query, { country, sortBy })`          | Companies that match a name or a website                                                   |
| `suggestions(query)`                                   | Search suggestions for the first letters of a name                                         |
| `searchCategories(query)`, `categories()`              | Category ids that match a word, or the whole tree                                          |
| `categoryCompanies(categoryId, { country, sort })`     | Companies that Trustpilot lists in a category                                              |
| `categorySummary({ limit })`                           | Companies and reviews on record per category                                               |
| `scoreMovers({ category, country, ... })`              | Companies whose score rose or fell most                                                    |
| `companies({ category, country, maxTrustScore, ... })` | Companies by score, size and share of negative reviews answered                            |
| `domainRecord(domain)`                                 | Age of a domain, registrar, certificate and warnings                                       |
| `googlePlayReviews(appId)`, `appStoreReviews(appId)`   | Rating and newest reviews of an app                                                        |
| `usage({ days })`                                      | Balance and usage of your key, free                                                        |

A `domain` is the website of the company; any address of it works, also the one of its Trustpilot page. With filters, a list
of reviews ends at page 100.

A refused request throws `ReviewCensusError` with `code`, `status` and the reason in `message`. When the API is busy the
client waits and asks again, twice at most; `new ReviewCensus({ retries: 0 })` turns that off. Node 22 or later.

Do not put your key in the code of a web page: everyone who opens it can read the key. What the data may be used for is in the
[acceptable use](https://reviewcensus.com/legal/acceptable-use).

[Documentation](https://reviewcensus.com/docs) · [Source](https://github.com/eduair94/reviewcensus-mcp) · hello@reviewcensus.com · MIT
