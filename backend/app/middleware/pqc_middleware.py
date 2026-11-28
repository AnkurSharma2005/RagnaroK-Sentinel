import json
import logging
from starlette.middleware.base import BaseHTTPMiddleware
from starlette.requests import Request
from starlette.responses import Response, JSONResponse
from app.services.session_store import get_session_key
from app.services.pqc_service import encrypt_payload, decrypt_payload

class PQCMiddleware(BaseHTTPMiddleware):
    async def dispatch(self, request: Request, call_next):
        # Skip decryption for preflight, handshake, auth, and upload endpoints
        content_type = request.headers.get("content-type", "")
        if (
            request.method == "OPTIONS"
            or request.url.path.startswith("/api/pqc/handshake")
            or request.url.path.startswith("/api/auth")
            or request.url.path == "/health"
            or "upload" in request.url.path
            or "submit-evidence" in request.url.path
            or "/pdf/parse" in request.url.path
            or "multipart/form-data" in content_type
        ):
            return await call_next(request)

        # Check for session ID
        session_id = request.headers.get("x-pqc-session-id")
        if not session_id:
            # Enforce encryption
            return JSONResponse({"detail": "Missing PQC Session ID. All requests must be encrypted."}, status_code=401)

        key = get_session_key(session_id)
        if not key:
            return JSONResponse({"detail": "PQC Session expired or invalid"}, status_code=401)

        # Intercept and Decrypt Request Body
        if request.method in ["POST", "PUT", "PATCH"]:
            body_bytes = await request.body()
            if body_bytes:
                try:
                    encrypted_data = json.loads(body_bytes)
                    if "iv" in encrypted_data and "ciphertext" in encrypted_data:
                        decrypted_dict = decrypt_payload(
                            encrypted_data["iv"], 
                            encrypted_data["ciphertext"], 
                            key
                        )
                        
                        # Starlette hack to replace request body
                        decrypted_body_bytes = json.dumps(decrypted_dict).encode('utf-8')
                        async def receive():
                            return {"type": "http.request", "body": decrypted_body_bytes}
                        request._receive = receive
                        request._body = decrypted_body_bytes
                except Exception as e:
                    logging.error(f"Decryption failed: {e}")
                    return JSONResponse({"detail": "Failed to decrypt request"}, status_code=400)

        # Call next to process request
        response = await call_next(request)
        
        # We only encrypt JSON responses. File streams/HTML should bypass or be handled differently.
        content_type = response.headers.get("content-type", "")
        if "application/json" in content_type:
            res_body = b""
            async for chunk in response.body_iterator:
                res_body += chunk
            
            try:
                res_dict = json.loads(res_body)
                encrypted_res = encrypt_payload(res_dict, key)
                
                # Create a new JSON response with the encrypted dict
                return JSONResponse(content=encrypted_res, status_code=response.status_code)
            except Exception as e:
                logging.error(f"Encryption failed: {e}")
                # Fallback to unencrypted if json parsing fails
                return Response(content=res_body, status_code=response.status_code, 
                              headers=dict(response.headers))
            
        return response
