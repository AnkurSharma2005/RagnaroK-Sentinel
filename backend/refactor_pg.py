import os
import re

files_to_patch = [
    "scripts/simulate_human_approval.py",
    "scripts/run_step6_verify.py",
    "scripts/trigger_new_circular.py",
    "scripts/run_step5_propose.py",
    "scripts/run_step4_routing.py",
    "scripts/scrape_circulars.py",
    "scripts/check_db.py",
    "scripts/run_step8_benchmark.py",
    "scripts/setup_pipeline_db.py",
    "scripts/init_dummy_bank.py",
    "app/services/storage_service.py",
    "app/agents/execution_planner.py"
]

import_pg = """import psycopg2
from psycopg2.extras import DictCursor
import os
from dotenv import load_dotenv
load_dotenv()
"""

for file_path in files_to_patch:
    if not os.path.exists(file_path):
        continue
    with open(file_path, "r") as f:
        content = f.read()

    # Replacements
    # 1. Imports
    content = content.replace("import sqlite3\n", import_pg)
    content = content.replace("import sqlite3", import_pg)
    
    # 2. Connection
    # Sometimes it's sqlite3.connect(DB_PATH), sqlite3.connect(db_path), sqlite3.connect(PIPELINE_DB), sqlite3.connect(CACHE_DB)
    content = re.sub(r'sqlite3\.connect\([^\)]+\)', 'psycopg2.connect(os.environ.get("DATABASE_URL"))', content)
    
    # 3. Row factory and cursors
    # Remove conn.row_factory = sqlite3.Row
    content = re.sub(r'^[ \t]*conn\.row_factory\s*=\s*sqlite3\.Row\n', '', content, flags=re.MULTILINE)
    
    # Update conn.cursor() -> conn.cursor(cursor_factory=DictCursor)
    content = content.replace("conn.cursor()", "conn.cursor(cursor_factory=DictCursor)")
    
    # 4. Bind parameters ? -> %s
    # We replace ? with %s in execute calls or just generally in strings inside execute
    # Actually, we can replace all '?' and "?" in execute strings. 
    # Let's find string literals and replace ? with %s.
    
    # Instead of full parser, replace '?' with %s if it's inside a query. 
    # The queries have ? unquoted: VALUES (?, ?, ?) -> VALUES (%s, %s, %s)
    # WHERE x = ? -> WHERE x = %s
    content = content.replace("?", "%s")
    
    # 5. AUTOINCREMENT -> SERIAL
    content = content.replace("AUTOINCREMENT", "SERIAL")
    content = content.replace("INTEGER PRIMARY KEY SERIAL", "SERIAL PRIMARY KEY")
    content = content.replace("INTEGER PRIMARY KEY", "SERIAL PRIMARY KEY")
    
    with open(file_path, "w") as f:
        f.write(content)

print("Done")
