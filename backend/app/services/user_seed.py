"""Default application users for local development and demos."""
from __future__ import annotations

from typing import TypedDict

from app.services.auth import init_users_db, register_user


class SeedUser(TypedDict):
    username: str
    password: str
    role: str


DEFAULT_PASSWORD = "password123"

DEFAULT_USERS: list[SeedUser] = [
    {"username": "it_security", "password": DEFAULT_PASSWORD, "role": "IT Security"},
    {"username": "risk_management", "password": DEFAULT_PASSWORD, "role": "Risk Management"},
    {"username": "operations", "password": DEFAULT_PASSWORD, "role": "Operations"},
    {"username": "compliance", "password": DEFAULT_PASSWORD, "role": "Compliance"},
    {"username": "compliance_officer", "password": DEFAULT_PASSWORD, "role": "compliance_officer"},
]


def seed_default_users() -> None:
    """Insert default users if they do not already exist."""
    init_users_db()
    for user in DEFAULT_USERS:
        result = register_user(user["username"], user["password"], user["role"])
        status = "created" if result.get("success") else result.get("message", "skipped")
        print(f"  {user['username']} ({user['role']}): {status}")
