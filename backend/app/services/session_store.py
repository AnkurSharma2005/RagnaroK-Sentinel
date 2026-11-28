import time
from typing import Dict, Tuple

# Simple in-memory session store for MVP
# Format: { "session_id": (aes_key_bytes, expiry_timestamp) }


active_sessions: Dict[str, Tuple[bytes, float]] = {}

def store_session_key(session_id: str, aes_key: bytes, ttl_seconds: int = 3600000000):
    expiry = time.time() + ttl_seconds
    active_sessions[session_id] = (aes_key, expiry)

def get_session_key(session_id: str) -> bytes | None:
    session = active_sessions.get(session_id)
    if not session:
        return None
    key, expiry = session
    if time.time() > expiry:
        del active_sessions[session_id]
        return None
    return key