"""The command ``uvx reviewcensus``: local MCP server and balance of the key."""

from __future__ import annotations

from .client import BASE_URL, __version__
from .local_cli import LocalApp, run_cli

APP = LocalApp(
    name="reviewcensus",
    version=__version__,
    title="Trustpilot data by ReviewCensus",
    mcp_url=BASE_URL + "/mcp",
    usage_url=BASE_URL + "/trustpilot/usage",
    key_header="x-api-key",
    key_env=("REVIEWCENSUS_KEY",),
    key_url="https://reviewcensus.com/pricing",
)


def main() -> int:
    return run_cli(APP)
