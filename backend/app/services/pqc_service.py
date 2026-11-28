import os
import json
import base64
from cryptography.hazmat.primitives.ciphers.aead import AESGCM
from cryptography.hazmat.primitives.kdf.hkdf import HKDF
from cryptography.hazmat.primitives import hashes
from mlkem.ml_kem import ML_KEM
from mlkem.parameter_set import ML_KEM_512

def encapsulate(client_pk_bytes: bytes) -> tuple[bytes, bytes]:
    kem = ML_KEM(parameters=ML_KEM_512)
    shared_secret, ciphertext = kem.encaps(client_pk_bytes)
    return ciphertext, shared_secret

def derive_aes_key(shared_secret: bytes) -> bytes:
    # Use HKDF to expand 32-byte shared secret into 32-byte AES-256 key
    hkdf = HKDF(
        algorithm=hashes.SHA256(),
        length=32,
        salt=None,
        info=b"pqc-aes-gcm-key"
    )
    return hkdf.derive(shared_secret)

def encrypt_payload(payload_dict: dict, key: bytes) -> dict:
    aesgcm = AESGCM(key)
    iv = os.urandom(12)
    plaintext = json.dumps(payload_dict).encode('utf-8')
    ciphertext = aesgcm.encrypt(iv, plaintext, None)
    
    # AESGCM appends the 16-byte tag to the ciphertext automatically
    return {
        "iv": base64.b64encode(iv).decode('utf-8'),
        "ciphertext": base64.b64encode(ciphertext).decode('utf-8')
    }

def decrypt_payload(iv_b64: str, ciphertext_b64: str, key: bytes) -> dict:
    aesgcm = AESGCM(key)
    iv = base64.b64decode(iv_b64)
    ciphertext = base64.b64decode(ciphertext_b64)
    
    plaintext = aesgcm.decrypt(iv, ciphertext, None)
    return json.loads(plaintext.decode('utf-8'))
