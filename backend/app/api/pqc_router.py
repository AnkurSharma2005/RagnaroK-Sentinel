from fastapi import APIRouter, HTTPException, Body
import base64
import uuid
from app.services.pqc_service import encapsulate, derive_aes_key
from app.services.session_store import store_session_key

router = APIRouter(prefix="/api/pqc", tags=["PQC"])

@router.post("/handshake")
def pqc_handshake(payload: dict = Body(...)):
    """
    Expects { "client_public_key": "base64_encoded_pk" }
    Returns { "session_id": "uuid", "ciphertext": "base64_encoded_ct" }
    """
    b64_pk = payload.get("client_public_key")
    if not b64_pk:
        raise HTTPException(status_code=400, detail="client_public_key is required")
        
    try:
        pk_bytes = base64.b64decode(b64_pk)
        if len(pk_bytes) != 800: # ML-KEM-512 pk length is 800 bytes
            raise HTTPException(status_code=400, detail=f"Invalid ML-KEM-512 public key length: {len(pk_bytes)}")
            
        ciphertext_bytes, shared_secret = encapsulate(pk_bytes)
        
        aes_key = derive_aes_key(shared_secret)
        
        session_id = str(uuid.uuid4())
        store_session_key(session_id, aes_key)
        
        return {
            "session_id": session_id,
            "ciphertext": base64.b64encode(ciphertext_bytes).decode('utf-8')
        }
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))
