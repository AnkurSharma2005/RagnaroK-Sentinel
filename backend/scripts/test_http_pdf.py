import base64
import json
import urllib.request
import urllib.error
from mlkem.ml_kem import ML_KEM
from mlkem.parameter_set import ML_KEM_512

def test_pdf_export():
    print("1. Generating ML-KEM-512 keypair...")
    kem = ML_KEM(parameters=ML_KEM_512)
    pk_bytes, sk_bytes = kem.key_gen()
    
    pk_b64 = base64.b64encode(pk_bytes).decode('utf-8')
    print(f"   Public key length: {len(pk_bytes)} bytes (base64 length: {len(pk_b64)})")
    
    print("2. Initiating PQC Handshake with backend...")
    url_handshake = "http://localhost:8000/api/pqc/handshake"
    req_data = json.dumps({"client_public_key": pk_b64}).encode('utf-8')
    
    req = urllib.request.Request(
        url_handshake,
        data=req_data,
        headers={"Content-Type": "application/json"},
        method="POST"
    )
    
    try:
        with urllib.request.urlopen(req) as response:
            res_data = json.loads(response.read().decode('utf-8'))
    except urllib.error.HTTPError as e:
        print(f"❌ Handshake failed: {e.code} - {e.read().decode('utf-8')}")
        return
        
    session_id = res_data["session_id"]
    ciphertext_b64 = res_data["ciphertext"]
    print(f"✅ Handshake successful. Session ID: {session_id}")
    
    shared_secret = kem.decaps(sk_bytes, ciphertext_bytes)
    print(f"✅ Shared secret derived: {shared_secret.hex()[:16]}...")
    
    circular_id = "13426"
    print(f"3. Requesting exported compliance PDF report for circular {circular_id}...")
    url_pdf = f"http://localhost:8000/api/circulars/{circular_id}/export-pdf"
    
    req_pdf = urllib.request.Request(
        url_pdf,
        headers={"x-pqc-session-id": session_id},
        method="GET"
    )
    
    try:
        with urllib.request.urlopen(req_pdf) as response:
            pdf_content = response.read()
        output_path = "backend/data/test_compliance_report.pdf"
        with open(output_path, "wb") as f:
            f.write(pdf_content)
        print(f"✅ Saved generated PDF report to {output_path} ({len(pdf_content)} bytes)")
    except urllib.error.HTTPError as e:
        print(f"❌ PDF export failed: {e.code} - {e.read().decode('utf-8')}")
        
    print(f"4. Requesting original circular PDF for circular {circular_id}...")
    url_orig = f"http://localhost:8000/api/circulars/{circular_id}/pdf"
    
    req_orig = urllib.request.Request(
        url_orig,
        headers={"x-pqc-session-id": session_id},
        method="GET"
    )
    
    try:
        with urllib.request.urlopen(req_orig) as response:
            orig_content = response.read()
        output_path_orig = "backend/data/test_original.pdf"
        with open(output_path_orig, "wb") as f:
            f.write(orig_content)
        print(f"✅ Saved original PDF to {output_path_orig} ({len(orig_content)} bytes)")
    except urllib.error.HTTPError as e:
        print(f"❌ Original PDF download failed: {e.code} - {e.read().decode('utf-8')}")

if __name__ == "__main__":
    test_pdf_export()
