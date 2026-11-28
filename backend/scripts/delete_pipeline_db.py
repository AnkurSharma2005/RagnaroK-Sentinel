#!/usr/bin/env python3
"""Delete and re-initialize the pipeline SQLite database."""
from __future__ import annotations

import os
import sys
from pathlib import Path

BACKEND_DIR = Path(__file__).resolve().parent.parent
if str(BACKEND_DIR) not in sys.path:
    sys.path.insert(0, str(BACKEND_DIR))

from app.core.config import PIPELINE_DB_PATH
from app.repositories.audit_repo import init_pipeline_db
from app.services.user_seed import seed_default_users, DEFAULT_PASSWORD, DEFAULT_USERS

def main() -> int:
    print("=" * 60)
    print("🗑️  DELETING PIPELINE DATABASE  🗑️")
    print("=" * 60)
    print(f"Pipeline DB Path: {PIPELINE_DB_PATH}")

    if PIPELINE_DB_PATH.exists():
        try:
            PIPELINE_DB_PATH.unlink()
            print("✅ Successfully deleted the pipeline database file.")
        except Exception as exc:
            print(f"❌ Error deleting database file: {exc}")
            return 1
    else:
        print("ℹ️  Pipeline database file does not exist. Nothing to delete.")

    print("\nRe-initializing fresh pipeline database tables...")
    try:
        init_pipeline_db()
        print("✅ Database tables created successfully.")
    except Exception as exc:
        print(f"❌ Error re-initializing database: {exc}")
        return 1

    print("\nSeeding default users...")
    try:
        seed_default_users()
        print("✅ Default users seeded successfully.")
        print(f"Default password for all accounts: {DEFAULT_PASSWORD}")
        for user in DEFAULT_USERS:
            print(f"  - {user['username']} ({user['role']})")
    except Exception as exc:
        print(f"❌ Error seeding default users: {exc}")
        return 1

    print("\n" + "=" * 60)
    print("🎉 Pipeline database has been successfully reset!")
    print("=" * 60)
    return 0

if __name__ == "__main__":
    raise SystemExit(main())
