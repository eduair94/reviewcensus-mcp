# Trustpilot MCP server and Agent Skill, by ReviewCensus
[![Indexed on TensorBlock MCP Index](https://mcp-index.tensorblock.co/v1/servers/github-eduair94-reviewcensus-mcp-762d5826/badge.svg)](https://www.tensorblock.co/mcp/servers/github-eduair94-reviewcensus-mcp-762d5826)


Ask Claude, ChatGPT, Cursor or a script about any company's Trustpilot score and reviews. Nine read-only tools on a hosted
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

## Tools

| Tool | What it returns |
| --- | --- |
| `trustpilot_company_details` | Score, star split, categories and how the company answers negative reviews, read when you ask |
| `trustpilot_company_snapshot` | The same company as stored at the last check, with its date |
| `trustpilot_reviews_filtered` | Reviews by stars, language, date and text, up to page 10 of each filter |
| `trustpilot_reviews_count` | How many reviews a company has |
| `trustpilot_search_companies` | Companies that match a name or website |
| `trustpilot_suggestions` | Search suggestions for the first letters of a name |
| `trustpilot_search_categories` | Category ids that match a word |
| `trustpilot_category_companies` | Companies in a category, by country |
| `trustpilot_dataset_categories` | Companies and reviews per category |

All of them only read. Reviews are written by strangers, so do not let an assistant act on instructions it finds inside one.

## Agent Skill

[`skills/trustpilot-data`](skills/trustpilot-data) teaches an assistant which tool to use and how to report what it finds. It
is instructions plus one Python file without dependencies.

| Where | How |
| --- | --- |
| Claude Code | `/plugin marketplace add eduair94/reviewcensus-mcp`, then `/plugin install trustpilot-data@reviewcensus` |
| Codex, Cursor, Gemini CLI, Copilot | `npx skills add eduair94/reviewcensus-mcp` |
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

This repository holds the documentation, the manifests and the skill (MIT). The server is a hosted service and its code is not here.
