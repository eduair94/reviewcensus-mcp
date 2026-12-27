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
| `trustpilot_company_history` | `/trustpilot/company/history?domain=&sinceDays=` |
| `trustpilot_score_movers` | `/trustpilot/data/movers?category=&country=&windowDays=&direction=&minReviews=&limit=` |
| `trustpilot_company_competitors` | `/trustpilot/company/competitors?domain=&sameCountry=&page=&limit=` |
| `trustpilot_companies_filter` | `/trustpilot/data/leads?category=&country=&minTrustScore=&maxTrustScore=&minReviews=&maxReviews=&maxReplyPercentage=&sortBy=&order=&page=&limit=` |
| `trustpilot_categories_all` | `/trustpilot/categories/all` |
| `trustpilot_domain_record` | `/trustpilot/domain/intelligence?domain=` |
| `trustpilot_google_play_reviews` | `/trustpilot/google-play/reviews?appId=&language=&country=&limit=` |
| `trustpilot_app_store_reviews` | `/trustpilot/app-store/reviews?appId=&country=` |
| `trustpilot_usage` | `/trustpilot/usage?days=` (7, 30 or 90; free) |

```bash
curl "https://api.reviewcensus.com/trustpilot/company/details?domain=nike.com" -H "x-api-key: $REVIEWCENSUS_KEY"
```

Without a key, call the MCP address:

```bash
curl -X POST https://api.reviewcensus.com/mcp \
  -H "content-type: application/json" -H "accept: application/json, text/event-stream" \
  -d '{"jsonrpc":"2.0","id":1,"method":"tools/call","params":{"name":"trustpilot_reviews_count","arguments":{"domain":"nike.com"}}}'
```

## Buying requests

`GET https://reviewcensus.com/api/agent` has the packs, their prices and the steps. The user agrees to the price first and pays
on the page of the answer.

```bash
curl -X POST https://reviewcensus.com/api/agent/orders -H "content-type: application/json" \
  -d '{"requests":10000,"email":"USER_EMAIL","payWith":"paypal"}'
curl -X POST https://reviewcensus.com/api/agent/orders/status -H "content-type: application/json" \
  -d '{"orderId":"ORDER_ID","token":"TOKEN"}'
```

The answers are under `data`: `{"success":true,"data":{...}}`. In it, the first gives `orderId`, `token`, `amount` and `payUrl`;
the second, every 10 seconds, gives `apiKey` once `status` is `paid`, and until then a `note` that says what to do.

A refusal here is `{"success":false,"code":"AMOUNT_NOT_SOLD","error":"..."}`: `code` for programs, `error` to read. With
`TOO_MANY` (429), ask again after `retryAfterSeconds` and do not open another order: it says nothing about the payment.

## Errors

Refusals look like `{"error":{"code":"key","message":"..."}}`, except those of the buying requests above.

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

**Companies that need help with reviews.** `trustpilot_search_categories` for the id, then `trustpilot_companies_filter`
with that category, a country, `maxTrustScore=3` and `minReviews=500`.

**What happened to a score.** `trustpilot_company_history`, find the days it moved, then `trustpilot_reviews_filtered` for
those weeks. Say when we first read the company: before that day there is no history.
