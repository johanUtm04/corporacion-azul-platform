#!/usr/bin/env python3
"""Clean and validate Cloudflare API credentials without printing secret values.

Writes masked CF_TOKEN_CLEAN and CF_ACCT_CLEAN to GITHUB_ENV for downstream steps.
Handles common copy-paste wrappers: Bearer prefix, KEY= labels, ASCII and curly
quotes, backticks, markdown formatting, surrounding text around cfut_/cfat_ tokens,
and Account IDs pasted inside a dashboard URL.
"""

from __future__ import annotations

import os
import re
import sys

KNOWN_LABELS = (
    "CLOUDFLARE_API_TOKEN",
    "CLOUDFLARE_TOKEN",
    "API_TOKEN",
    "API_KEY",
    "CF_TOKEN",
    "TOKEN",
    "TOKEN_VALUE",
)


def clean_token(raw: str) -> str:
    s = raw.strip()
    if s.lower().startswith("bearer "):
        s = s[7:].strip()

    for label in KNOWN_LABELS:
        if s.upper().startswith(label + "="):
            s = s.split("=", 1)[1].strip()
            break

    # Preferred path: extract prefixed Cloudflare token directly from any wrapper.
    match = re.search(r"cf(?:ut|at)_[A-Za-z0-9]{40,64}", s)
    if match:
        return match.group(0)

    # Fallback for legacy unprefixed tokens: strip surrounding wrappers/quotes.
    for _ in range(4):
        s = s.strip().strip("\"'“”‘’`<>*()[]").strip()

    if not s or len(s) < 20 or len(s) > 120:
        raise ValueError(f"token length {len(s)} outside expected 20-120 range after cleanup")
    if not all(32 <= ord(c) <= 126 for c in s) or re.search(r"\s", s):
        raise ValueError(
            f"token still contains non-ASCII or whitespace characters after cleanup (length={len(s)}). "
            "Copy the token directly from Cloudflare (plain text), avoiding Word/Docs/Notion smart quotes."
        )
    return s


def clean_account_id(raw: str) -> str:
    s = raw.strip()
    if "=" in s:
        s = s.split("=", 1)[1].strip()
    for _ in range(4):
        s = s.strip().strip("\"'“”‘’`<>*()[]").strip()

    if re.fullmatch(r"[A-Za-z0-9_-]{16,64}", s):
        return s

    # Fallback: extract 32-hex Account ID from a pasted URL or surrounding text.
    match = re.search(r"[a-fA-F0-9]{32}", s)
    if match:
        return match.group(0).lower()

    raise ValueError(f"Account ID invalid format (length={len(s)}). Expected 32 hex characters (0-9, a-f).")


def main() -> None:
    try:
        token = clean_token(os.environ.get("RAW_CF_TOKEN") or "")
        account = clean_account_id(os.environ.get("RAW_CF_ACCT") or "")
    except ValueError as exc:
        sys.exit(f"::error::Cloudflare credential cleanup failed: {exc}")

    print(f"::add-mask::{token}")
    print(f"::add-mask::{account}")

    github_env = os.environ.get("GITHUB_ENV")
    if not github_env:
        # Allow local testing without GITHUB_ENV.
        print("Validated locally (GITHUB_ENV not set).")
        return

    with open(github_env, "a", encoding="utf-8") as fh:
        fh.write(f"CF_TOKEN_CLEAN={token}\nCF_ACCT_CLEAN={account}\n")

    kind = "prefixed " + token[:5] if token.startswith(("cfut_", "cfat_")) else "legacy unprefixed"
    print(f"Credentials cleaned and masked: token type={kind}, token length={len(token)}, account length={len(account)}")


if __name__ == "__main__":
    main()
