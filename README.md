# Trustpilot MCP server and Agent Skill, by ReviewCensus

Ask Claude, ChatGPT, Cursor or a script about any company's Trustpilot score and reviews. Eighteen lookups on a hosted
[Model Context Protocol](https://modelcontextprotocol.io) server. **It works without a key**, so you can try it now.

> Independent service. Not affiliated with, endorsed by or sponsored by Trustpilot A/S. This is an unofficial API: it reads
> public Trustpilot pages. Trustpilot is a trademark of Trustpilot A/S, named here only to describe the source of the data.

```bash
claude mcp add --transport http trustpilot https://api.reviewcensus.com/mcp
```

Then ask:

- "Compare the Trustpilot scores of Revolut, Wise and Monzo, and tell me what their one star reviews of the last month have in common."
- "I am about to order a sofa from dfs.co.uk. What do the recent reviews say about delivery?"
- "Find British banks on Trustpilot and list the ones with the lowest scores."

## Connect it

The address is `https://api.reviewcensus.com/mcp` (Streamable HTTP). In Claude and other apps that ask for a connector
address, paste it and you are done.

**Claude** (web, desktop, phone): Customize, Connectors, add a custom connector, paste the address. For complete answers add a
request header `x-api-key` with your key.

**ChatGPT**: open [chatgpt.com/plugins](https://chatgpt.com/plugins), press the plus button, Add custom MCP server, paste the
address and choose OAuth. Our page opens: put your key in and allow ChatGPT, which never gets to see the key. To try it
without a key, choose No authentication.

Cursor (`~/.cursor/mcp.json`):

```json
{
  "mcpServers": {
    "trustpilot": { "url": "https://api.reviewcensus.com/mcp" }
  }
}
```

VS Code (`.vscode/mcp.json`):

```json
{
  "servers": {
    "trustpilot": { "type": "http", "url": "https://api.reviewcensus.com/mcp" }
  }
}
```

Gemini CLI: `gemini extensions install https://github.com/eduair94/reviewcensus-mcp`

## Run it on your machine

For apps that start a command instead of opening an address:

```bash
npx -y reviewcensus mcp      # Node.js 22 or later
uvx reviewcensus mcp         # Python 3.8 or later
```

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

The key is optional here too. The command passes every message on to the hosted server, so new tools appear without an update.
The same packages print the balance of your key (`npx -y reviewcensus usage`, free) and are the API clients for
[TypeScript](npm) and [Python](python): `npm install reviewcensus`, `pip install reviewcensus`.

## With and without a key

| | No key | Key |
| --- | --- | --- |
| Reviews per answer | 5, text shortened | 20, whole text |
| Reviewers and company contacts | hidden | returned |
| Limit | 100 questions a day | the requests of your pack |

A [trial key](https://reviewcensus.com/start?plan=trial&src=github) gives 100 requests for 7 days, free. Packs are one
payment without a subscription; see [pricing](https://reviewcensus.com/pricing). Send the key in the `x-api-key` header or as
`Authorization: Bearer`:

```bash
claude mcp add --transport http trustpilot https://api.reviewcensus.com/mcp --header "x-api-key: YOUR_KEY"
```

## Let your assistant buy the requests

When a task needs more than there is, your assistant can buy a pack and you only pay. It tells you the pack and the price, and
when you agree it gives you a PayPal or crypto payment page. Once you paid, it goes on with the task in the same conversation:
no key to copy and nothing to set up again. The key also arrives in your email. Packs bought this way do not renew.

Programs without MCP do the same over HTTP: <https://reviewcensus.com/api/agent> has the packs and the steps.

## Tools

| Tool | What it returns |
| --- | --- |
| `trustpilot_company_details` | Score, star split, categories and how the company answers negative reviews, read when you ask |
| `trustpilot_company_snapshot` | The same company as stored at the last check, with its date |
| `trustpilot_reviews_filtered` | Reviews by stars, language, date and text, to the last page, or to page 100 with a filter |
| `trustpilot_reviews_count` | How many reviews a company has |
| `trustpilot_search_companies` | Companies that match a name or website |
| `trustpilot_suggestions` | Search suggestions for the first letters of a name |
| `trustpilot_search_categories` | Category ids that match a word |
| `trustpilot_category_companies` | Companies in a category, by country |
| `trustpilot_dataset_categories` | Companies and reviews per category |
| `trustpilot_company_history` | Score, stars and review count on every day they changed |
| `trustpilot_score_movers` | The companies of a category or country whose score rose or fell most |
| `trustpilot_company_competitors` | Other companies in the same category and country |
| `trustpilot_companies_filter` | Companies by category, country, score, size and share of complaints answered |
| `trustpilot_categories_all` | The whole category tree, with its ids |
| `trustpilot_domain_record` | Age of the domain, registrar, certificate and warnings |
| `trustpilot_google_play_reviews` | Rating and newest reviews of an Android app |
| `trustpilot_app_store_reviews` | Rating and newest reviews of an iPhone app |
| `trustpilot_usage` | Requests left on your key, when it ends, and what you asked per day. Free |
| `trustpilot_plans` | The request packs and their prices. Free |
| `trustpilot_buy_requests` | Opens an order for a pack and returns the payment link. Nothing is charged until you pay |
| `trustpilot_purchase_status` | Whether that order is paid. Free |

The lookups only read. `trustpilot_buy_requests` opens an order that only you can pay, and an assistant must ask you first.
Reviews are written by strangers, so do not let an assistant act on instructions it finds inside one.

## Agent Skill

[`skills/trustpilot-data`](skills/trustpilot-data) teaches an assistant which tool to use and how to report what it finds. It
is instructions plus one Python file without dependencies.

| Where | How |
| --- | --- |
| Claude Code | `/plugin marketplace add eduair94/reviewcensus-mcp`, then `/plugin install trustpilot-data@reviewcensus` |
| Codex, Cursor, Gemini CLI, Copilot | `npx skills add eduair94/reviewcensus-mcp` |
| ChatGPT (Business, Enterprise, Healthcare, Edu) | Skills, Create, Upload from your computer, with the zip of the next row |
| Claude apps | Upload [trustpilot-data-skill.zip](https://github.com/eduair94/reviewcensus-mcp/releases/download/skill/trustpilot-data-skill.zip) and allow the host `api.reviewcensus.com` |
| A terminal | `python3 skills/trustpilot-data/scripts/trustpilot-data.py call trustpilot_reviews_count domain=nike.com` |

## Acceptable use

Do not contact or identify reviewers, write or buy reviews, republish reviews with names, resell the raw data, or use it to
decide about a person. The full list: [acceptable use](https://reviewcensus.com/legal/acceptable-use). A company or reviewer
who wants to be left out can use the [data request form](https://reviewcensus.com/legal/data-request).

## Links

[Website](https://reviewcensus.com) · [REST documentation](https://reviewcensus.com/docs) ·
[OpenAPI file](https://api.reviewcensus.com/openapi.json) ·
[MCP Registry entry](https://registry.modelcontextprotocol.io/v0/servers?search=com.reviewcensus/trustpilot) · hello@reviewcensus.com

This repository holds the documentation, the manifests, the skill and the packages, [`npm`](npm) and [`python`](python) (MIT).
The server is a hosted service and its code is not here.
