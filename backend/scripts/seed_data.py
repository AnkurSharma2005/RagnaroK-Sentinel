#!/usr/bin/env python3
"""Seed default users into the pipeline SQLite database."""
from __future__ import annotations

import sys
from pathlib import Path

BACKEND_DIR = Path(__file__).resolve().parent.parent
if str(BACKEND_DIR) not in sys.path:
    sys.path.insert(0, str(BACKEND_DIR))

from app.services.user_seed import DEFAULT_PASSWORD, DEFAULT_USERS, seed_default_users  # noqa: E402


def main() -> int:
    print("Seeding default users...")
    print(f"Default password for all accounts: {DEFAULT_PASSWORD}\n")
    seed_default_users()
    print("\nAccounts:")
    for user in DEFAULT_USERS:
        print(f"  - {user['username']} / {user['password']}  ({user['role']})")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
