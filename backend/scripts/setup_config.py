import os
import sys

def main():
    # Base directory is one level up from backend/scripts, i.e., backend
    backend_dir = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
    env_path = os.path.join(backend_dir, ".env")
    
    print(f"Checking configuration at: {env_path}")
    
    default_env_content = """# RAGnarok Sentinel Configuration
GOOGLE_API_KEY=
DUMMY_BANK_DB_PATH=data/dummy_bank.db
RBI_CACHE_DB_PATH=data/rbi_cache.db
"""
    
    if not os.path.exists(env_path):
        with open(env_path, "w", encoding="utf-8") as f:
            f.write(default_env_content)
        print(f"Created a default .env file at {env_path}")
    else:
        print(f".env file already exists at {env_path}")
        # Let's read it to verify key configs are there
        with open(env_path, "r", encoding="utf-8") as f:
            content = f.read()
            
        updated = False
        lines = content.splitlines()
        keys = [line.split("=")[0].strip() for line in lines if "=" in line]
        
        # Add missing default keys
        if "DUMMY_BANK_DB_PATH" not in keys:
            lines.append("DUMMY_BANK_DB_PATH=data/dummy_bank.db")
            updated = True
        if "RBI_CACHE_DB_PATH" not in keys:
            lines.append("RBI_CACHE_DB_PATH=data/rbi_cache.db")
            updated = True
            
        if updated:
            with open(env_path, "w", encoding="utf-8") as f:
                f.write("\n".join(lines) + "\n")
            print("Updated .env file with missing path variables.")
        else:
            print(".env configuration is up to date.")

if __name__ == "__main__":
    main()
