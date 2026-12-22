# ReviewCensus requests and recipes

## REST

Base address `https://api.reviewcensus.com`, key in the `x-api-key` header. REST always needs a key. All requests are GET.
OpenAPI file: <https://api.reviewcensus.com/openapi.json>.

| Tool | Address |
| --- | --- |
| `trustpilot_company_details` | `/trustpilot/company/details?domain=` |
| `trustpilot_company_snapshot` | `/trustpilot/insights/companies/by-domain/{domain}` |
| `trustpilot_reviews_filtered` | `/trustpilot/feedbacks/filtered?domain=&page=&stars=&languages=&date=&verified=&replies=&search=&sort=` |
| `trustpilot_reviews_count` | `/trustpilot/reviews/count?domain=` |
| `trustpilot_search_companies` | `/trustpilot/businessunits/search?query=&country=&page=&sortBy=` |
| `trustpilot_suggestions` | `/trustpilot/suggestions?query=` |
| `trustpilot_search_categories` | `/trustpilot/categories/search?query=` |
| `trustpilot_category_companies` | `/trustpilot/category/{categoryId}/companies?country=&page=&sort=` |
| `trustpilot_dataset_categories` | `/trustpilot/insights/categories/summary?limit=` |

```bash
curl "https://api.reviewcensus.com/trustpilot/company/details?domain=nike.com" -H "x-api-key: $REVIEWCENSUS_KEY"
```

Without a key, call the MCP address:

```bash
curl -X POST https://api.reviewcensus.com/mcp \
  -H "content-type: application/json" -H "accept: application/json, text/event-stream" \
  -d '{"jsonrpc":"2.0","id":1,"method":"tools/call","params":{"name":"trustpilot_reviews_count","arguments":{"domain":"nike.com"}}}'
```

## Errors

Refusals look like `{"error":{"code":"key","message":"..."}}`.

| Status | Meaning | Counted |
| --- | --- | --- |
| 400 | A value is missing or wrong; the message names it | no |
| 401 | The key is missing, wrong or has ended | no |
| 404 | Trustpilot has no such page, or no more reviews for that filter | yes |
| 429 | Too fast, or the pack is used up | no |
| 451 | The company or person asked to be left out | no |
| 503 | The data service did not answer; wait and ask again | no |

## Recipes

**Check a seller before paying.** `trustpilot_company_details`, then `trustpilot_reviews_filtered stars=1,2
date=last3months`. Report the score, the number of reviews, whether the page is claimed, and what recent complaints share.

**Why customers leave a competitor.** For each one, `trustpilot_reviews_filtered stars=1,2 date=last30days`. Group the
reasons and count them. Do not quote reviewer names.

**Morning check of a brand.** `trustpilot_reviews_count`, compare it with yesterday's number, and only when it grew ask for
`trustpilot_reviews_filtered sort=recency`.

**Companies that need help with reviews.** `trustpilot_search_categories`, then `trustpilot_category_companies` with a
country. Keep those with a low score and many reviews, and read `replyBehavior` in the details of the best few.
