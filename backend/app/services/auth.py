"""Authentication services for register and login functions."""
import base64
import hashlib
import hmac
import json
import os
import sqlite3
import time
from typing import Any, Dict

from app.core.config import PIPELINE_DB_PATH

BACKEND_DIR = PIPELINE_DB_PATH.parent.parent
DB_PATH = str(PIPELINE_DB_PATH)
JWT_SECRET = os.getenv("JWT_SECRET", "super-secret-key-ragnarok-sentinel")


def init_users_db() -> None:
    """Ensures the users table exists in the database."""
    conn = sqlite3.connect(DB_PATH)
    cursor = conn.cursor()
    cursor.execute("""
        CREATE TABLE IF NOT EXISTS users (
            username TEXT PRIMARY KEY,
            hashed_password TEXT NOT NULL,
            role TEXT DEFAULT 'user'
        )
    """)
    conn.commit()
    conn.close()


def base64url_encode(data: bytes) -> str:
    """Helper to base64url encode bytes."""
    return base64.urlsafe_b64encode(data).decode('utf-8').rstrip('=')


def base64url_decode(data: str) -> bytes:
    """Helper to base64url decode a string."""
    padding = '=' * (4 - (len(data) % 4))
    return base64.urlsafe_b64decode(data + padding)


def create_jwt(payload: dict, secret: str = JWT_SECRET, expires_in: int = 3600) -> str:
    """Generates a standard HS256 JWT token."""
    header = {"alg": "HS256", "typ": "JWT"}
    payload_copy = dict(payload)
    payload_copy["exp"] = int(time.time()) + expires_in

    header_b64 = base64url_encode(json.dumps(header).encode('utf-8'))
    payload_b64 = base64url_encode(json.dumps(payload_copy).encode('utf-8'))

    message = f"{header_b64}.{payload_b64}".encode('utf-8')
    signature = hmac.new(secret.encode('utf-8'), message, hashlib.sha256).digest()
    signature_b64 = base64url_encode(signature)

    return f"{header_b64}.{payload_b64}.{signature_b64}"


def decode_jwt(token: str, secret: str = JWT_SECRET) -> dict:
    """Decodes and validates a standard HS256 JWT token."""
    try:
        parts = token.split(".")
        if len(parts) != 3:
            raise ValueError("Invalid token structure")

        header_b64, payload_b64, signature_b64 = parts

        message = f"{header_b64}.{payload_b64}".encode('utf-8')
        expected_signature = hmac.new(secret.encode('utf-8'), message, hashlib.sha256).digest()
        expected_signature_b64 = base64url_encode(expected_signature)

        if not hmac.compare_digest(signature_b64, expected_signature_b64):
            raise ValueError("Signature verification failed")

        payload = json.loads(base64url_decode(payload_b64).decode('utf-8'))

        if payload.get("exp", 0) < int(time.time()):
            raise ValueError("Token has expired")

        return payload
    except Exception as exc:
        raise ValueError(f"Invalid token: {exc}")


def hash_password(password: str) -> str:
    """Hashes a password with a unique salt using pbkdf2_hmac."""
    salt = os.urandom(16)
    key = hashlib.pbkdf2_hmac('sha256', password.encode('utf-8'), salt, 100000)
    return salt.hex() + ":" + key.hex()


def verify_password(password: str, stored_hash: str) -> bool:
    """Verifies a password against the stored salt and hashed key."""
    try:
        salt_hex, key_hex = stored_hash.split(":")
        salt = bytes.fromhex(salt_hex)
        key = bytes.fromhex(key_hex)
        new_key = hashlib.pbkdf2_hmac('sha256', password.encode('utf-8'), salt, 100000)
        return new_key == key
    except Exception:
        return False


def register_user(username: str, password: str, role: str = "user") -> Dict[str, Any]:
    """Registers a new user in the database."""
    allowed_roles = {
        "user",
        "Compliance",
        "IT Security",
        "Risk Management",
        "Operations",
        "compliance_officer",
    }
    if role not in allowed_roles:
        role = "user"

    init_users_db()
    conn = sqlite3.connect(DB_PATH)
    cursor = conn.cursor()
    cursor.execute("SELECT username FROM users WHERE username = ?", (username,))
    if cursor.fetchone():
        conn.close()
        return {"success": False, "message": "Username already exists"}

    hashed = hash_password(password)
    cursor.execute(
        "INSERT INTO users (username, hashed_password, role) VALUES (?, ?, ?)",
        (username, hashed, role)
    )
    conn.commit()
    conn.close()

    # Automatically generate JWT on successful registration
    token = create_jwt({"username": username, "role": role})
    return {
        "success": True,
        "message": "User registered successfully",
        "token": token,
        "username": username,
        "role": role,
    }


def login_user(username: str, password: str) -> Dict[str, Any]:
    """Authenticates a user and returns a token on success."""
    init_users_db()
    conn = sqlite3.connect(DB_PATH)
    cursor = conn.cursor()
    cursor.execute("SELECT hashed_password, role FROM users WHERE username = ?", (username,))
    row = cursor.fetchone()
    conn.close()

    if not row:
        return {"success": False, "message": "Invalid username or password"}

    stored_hash, role = row
    if not verify_password(password, stored_hash):
        return {"success": False, "message": "Invalid username or password"}

    token = create_jwt({"username": username, "role": role})
    return {
        "success": True,
        "message": "Login successful",
        "token": token,
        "username": username,
        "role": role,
    }
