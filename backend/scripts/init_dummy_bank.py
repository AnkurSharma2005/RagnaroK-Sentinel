import psycopg2
from psycopg2.extras import DictCursor
import os
from dotenv import load_dotenv
load_dotenv()
import os
import sys
from datetime import date, datetime

def main():
    # Base directory setup
    backend_dir = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
    data_dir = os.path.join(backend_dir, "data")
    os.makedirs(data_dir, exist_ok=True)
    
    db_path = os.path.join(data_dir, "dummy_bank.db")
    print(f"Initializing Dummy Bank Database at: {db_path}")
    
    conn = psycopg2.connect(os.environ.get("DATABASE_URL"))
    c = conn.cursor(cursor_factory=DictCursor)
    
    # Drop existing tables
    c.execute("""
        DROP TABLE IF EXISTS compliance_records CASCADE;
        DROP TABLE IF EXISTS it_security_settings CASCADE;
        DROP TABLE IF EXISTS ppi_issuances CASCADE;
        DROP TABLE IF EXISTS atm_terminals CASCADE;
        DROP TABLE IF EXISTS credit_exposures CASCADE;
        DROP TABLE IF EXISTS loans CASCADE;
        DROP TABLE IF EXISTS accounts CASCADE;
        DROP TABLE IF EXISTS customers CASCADE;
        DROP TABLE IF EXISTS bank_profile CASCADE;
    """)
    
    # 1. Create bank_profile table
    c.execute("""
        CREATE TABLE bank_profile (
            id SERIAL PRIMARY KEY,
            bank_name TEXT NOT NULL,
            bank_type TEXT NOT NULL,
            tier_1_capital REAL NOT NULL,
            tier_2_capital REAL NOT NULL,
            total_rwa REAL NOT NULL,
            capital_adequacy_ratio REAL NOT NULL,
            min_req_ratio REAL NOT NULL
        )
    """)
    
    # 2. Create customers table
    c.execute("""
        CREATE TABLE customers (
            customer_id SERIAL PRIMARY KEY,
            name TEXT NOT NULL,
            pan TEXT UNIQUE NOT NULL,
            aadhaar TEXT UNIQUE NOT NULL,
            kyc_status TEXT NOT NULL CHECK(kyc_status IN ('VERIFIED', 'PENDING', 'EXPIRED')),
            kyc_last_updated TEXT NOT NULL,
            risk_classification TEXT NOT NULL CHECK(risk_classification IN ('LOW', 'MEDIUM', 'HIGH'))
        )
    """)
    
    # 3. Create accounts table
    c.execute("""
        CREATE TABLE accounts (
            account_id SERIAL PRIMARY KEY,
            customer_id INTEGER NOT NULL,
            account_type TEXT NOT NULL CHECK(account_type IN ('SAVINGS', 'CURRENT', 'TERM_DEPOSIT')),
            balance REAL NOT NULL DEFAULT 0.0,
            status TEXT NOT NULL CHECK(status IN ('ACTIVE', 'DORMANT', 'FROZEN')),
            created_at TEXT NOT NULL,
            FOREIGN KEY (customer_id) REFERENCES customers(customer_id) ON DELETE CASCADE
        )
    """)
    
    # 4. Create loans table
    c.execute("""
        CREATE TABLE loans (
            loan_id SERIAL PRIMARY KEY,
            customer_id INTEGER NOT NULL,
            loan_type TEXT NOT NULL CHECK(loan_type IN ('HOUSING', 'COMMERCIAL', 'MSME', 'PERSONAL')),
            approved_amount REAL NOT NULL,
            outstanding_balance REAL NOT NULL,
            interest_rate REAL NOT NULL,
            days_past_due INTEGER NOT NULL DEFAULT 0,
            asset_classification TEXT NOT NULL CHECK(asset_classification IN ('STANDARD', 'SUB_STANDARD', 'DOUBTFUL', 'LOSS')),
            provision_amount REAL NOT NULL DEFAULT 0.0,
            stressed_asset_resolution_status TEXT NOT NULL CHECK(stressed_asset_resolution_status IN ('NONE', 'IN_RESOLUTION', 'RESOLVED', 'FAILED')),
            FOREIGN KEY (customer_id) REFERENCES customers(customer_id) ON DELETE CASCADE
        )
    """)
    
    # 5. Create credit_exposures table
    c.execute("""
        CREATE TABLE credit_exposures (
            id SERIAL PRIMARY KEY,
            borrower_name TEXT NOT NULL,
            individual_exposure_amount REAL NOT NULL,
            group_exposure_amount REAL NOT NULL,
            individual_limit REAL NOT NULL,
            group_limit REAL NOT NULL
        )
    """)
    
    # 6. Create atm_terminals table
    c.execute("""
        CREATE TABLE atm_terminals (
            terminal_id SERIAL PRIMARY KEY,
            operator_type TEXT NOT NULL CHECK(operator_type IN ('BANK_OWNED', 'WHITE_LABEL')),
            location TEXT NOT NULL,
            status TEXT NOT NULL CHECK(status IN ('ACTIVE', 'INACTIVE')),
            last_audit_date TEXT NOT NULL
        )
    """)
    
    # 7. Create ppi_issuances table
    c.execute("""
        CREATE TABLE ppi_issuances (
            ppi_id SERIAL PRIMARY KEY,
            customer_id INTEGER NOT NULL,
            ppi_type TEXT NOT NULL CHECK(ppi_type IN ('SMALL_PPI', 'FULL_KYC_PPI')),
            limit_amount REAL NOT NULL,
            current_balance REAL NOT NULL DEFAULT 0.0,
            status TEXT NOT NULL CHECK(status IN ('ACTIVE', 'SUSPENDED')),
            FOREIGN KEY (customer_id) REFERENCES customers(customer_id) ON DELETE CASCADE
        )
    """)
    
    # 8. Create it_security_settings table
    c.execute("""
        CREATE TABLE it_security_settings (
            setting_key TEXT PRIMARY KEY,
            setting_value TEXT NOT NULL,
            last_updated_at TEXT NOT NULL
        )
    """)
    
    # 9. Create compliance_records table (audit tracking of historical circulars)
    c.execute("""
        CREATE TABLE compliance_records (
            id SERIAL PRIMARY KEY,
            circular_id TEXT NOT NULL,
            ref_num TEXT NOT NULL,
            department_assigned TEXT NOT NULL,
            action_taken TEXT NOT NULL,
            status TEXT NOT NULL CHECK(status IN ('COMPLIANT', 'NON_COMPLIANT')),
            verified_at TEXT NOT NULL
        )
    """)
    
    conn.commit()
    print("Database tables created successfully. Seeding data...")
    
    # SEEDING DATA (Aligned to be 100% compliant with historical regulations)
    
    # 1. Seed bank_profile (Compliant with Basel III capital adequacy)
    # Tier 1 Capital = 90 Cr, Tier 2 Capital = 20 Cr. Total capital = 110 Cr. Total RWA = 800 Cr.
    # CAR = (90 + 20) / 800 = 13.75% (Min required is 9%)
    c.execute("""
        INSERT INTO bank_profile (id, bank_name, bank_type, tier_1_capital, tier_2_capital, total_rwa, capital_adequacy_ratio, min_req_ratio)
        VALUES (1, 'RAGnarok Sentinel Bank', 'Commercial Bank', 90000000.0, 20000000.0, 800000000.0, 0.1375, 0.09)
    """)
    
    # 2. Seed customers (With valid KYC and risk profiling)
    customers_data = [
        ('Aarav Mehta', 'APZPM1234A', '123456789012', 'VERIFIED', '2026-01-15', 'LOW'),
        ('Aditi Sharma', 'BPZPM5678B', '234567890123', 'VERIFIED', '2025-11-20', 'MEDIUM'),
        ('Vikram Singh', 'CPZPM9012C', '345678901234', 'VERIFIED', '2026-02-10', 'HIGH'), # High risk updated within 1 year
        ('Priya Patel', 'DPZPM3456D', '456789012345', 'VERIFIED', '2025-08-05', 'LOW'),
        ('Karan Malhotra', 'EPZPM7890E', '567890123456', 'VERIFIED', '2026-03-01', 'MEDIUM'),
        ('Rohan Das', 'FPZPM2345F', '678901234567', 'VERIFIED', '2025-12-12', 'LOW'),
        ('Ananya Sen', 'GPZPM6789G', '789012345678', 'VERIFIED', '2026-04-18', 'HIGH'), # High risk updated recently
        ('Siddharth Joshi', 'HPZPM0123H', '890123456789', 'VERIFIED', '2025-10-30', 'MEDIUM'),
        ('Sneha Rao', 'IPZPM4567I', '901234567890', 'VERIFIED', '2026-02-22', 'LOW'),
        ('Kabir Kapoor', 'JPZPM8901J', '012345678901', 'VERIFIED', '2026-01-05', 'LOW')
    ]
    c.executemany("""
        INSERT INTO customers (name, pan, aadhaar, kyc_status, kyc_last_updated, risk_classification)
        VALUES (%s, %s, %s, %s, %s, %s)
    """, customers_data)
    
    # 3. Seed accounts (With normal balances and active/dormant status according to standards)
    accounts_data = [
        (1, 'SAVINGS', 450000.0, 'ACTIVE', '2025-05-10'),
        (2, 'SAVINGS', 820000.0, 'ACTIVE', '2025-06-12'),
        (3, 'CURRENT', 1500000.0, 'ACTIVE', '2025-07-22'),
        (4, 'TERM_DEPOSIT', 5000000.0, 'ACTIVE', '2025-08-01'),
        (5, 'SAVINGS', 125000.0, 'ACTIVE', '2025-09-15'),
        (6, 'SAVINGS', 5000.0, 'DORMANT', '2022-03-04'), # Dormant because inactive for over 2 years
        (7, 'CURRENT', 9500000.0, 'ACTIVE', '2025-10-18'),
        (8, 'SAVINGS', 620000.0, 'ACTIVE', '2025-11-01'),
        (9, 'TERM_DEPOSIT', 10000000.0, 'ACTIVE', '2025-12-05'),
        (10, 'SAVINGS', 35000.0, 'ACTIVE', '2026-01-02')
    ]
    c.executemany("""
        INSERT INTO accounts (customer_id, account_type, balance, status, created_at)
        VALUES (%s, %s, %s, %s, %s)
    """, accounts_data)
    
    # 4. Seed loans (Aligned with Asset Classification and Provisioning Rules)
    # Standard: Provision standard loan (e.g. standard residential housing loan standard provision = 0.25%, other standard = 0.40%)
    # Sub-standard: DPD > 90 and <= 365. Provision = 15% (unsecured portion 25%, let's assume 15% general secured substandard provisioning).
    # Doubtful (up to 1 year): Provision = 25% (secured)
    # Doubtful (1-3 years): Provision = 40% (secured)
    # Doubtful (>3 years): Provision = 100%
    # Loss: Provision = 100%
    loans_data = [
        # customer_id, loan_type, approved, outstanding, interest_rate, DPD, asset_classification, provision, resolution_status
        (1, 'HOUSING', 3000000.0, 2800000.0, 8.5, 0, 'STANDARD', 7000.0, 'NONE'), # 0.25% provision for standard housing = 7000
        (2, 'PERSONAL', 500000.0, 420000.0, 12.0, 0, 'STANDARD', 1680.0, 'NONE'), # 0.40% standard provision = 1680
        (3, 'COMMERCIAL', 20000000.0, 18500000.0, 9.5, 0, 'STANDARD', 74000.0, 'NONE'), # 0.40% standard provision = 74000
        (4, 'MSME', 8000000.0, 7200000.0, 10.0, 0, 'STANDARD', 28800.0, 'NONE'), # 0.40% standard provision = 28800
        (5, 'PERSONAL', 300000.0, 250000.0, 13.5, 120, 'SUB_STANDARD', 37500.0, 'IN_RESOLUTION'), # DPD 120, Sub-standard, 15% provision = 37500
        (8, 'HOUSING', 5000000.0, 4000000.0, 9.0, 450, 'DOUBTFUL', 1600000.0, 'NONE'), # DPD 450 (Doubtful 1-3 years), 40% provision = 1.6M
        (10, 'PERSONAL', 200000.0, 150000.0, 14.0, 800, 'LOSS', 150000.0, 'FAILED') # Loss asset, 100% provision = 150000
    ]
    c.executemany("""
        INSERT INTO loans (customer_id, loan_type, approved_amount, outstanding_balance, interest_rate, days_past_due, asset_classification, provision_amount, stressed_asset_resolution_status)
        VALUES (%s, %s, %s, %s, %s, %s, %s, %s, %s)
    """, loans_data)
    
    # 5. Seed credit_exposures (Aligned with concentration risk management limits)
    # Total Tier 1 capital = 90 Cr. Max exposure limit = 15% of 90 Cr = 13.5 Cr (individual), 25% of 90 Cr = 22.5 Cr (group)
    # Let's seed exposures that are fully within these limits to start in a compliant state.
    exposures_data = [
        # borrower, individual exposure, group exposure, individual limit, group limit
        ('Tata Group Entities', 8000000.0, 22000000.0, 13500000.0, 22500000.0), # Compliant (8M < 13.5M, 22M < 22.5M)
        ('Reliance Industries', 12000000.0, 19000000.0, 13500000.0, 22500000.0), # Compliant
        ('Adani Enterprises', 5000000.0, 15000000.0, 13500000.0, 22500000.0), # Compliant
        ('Infosys Technologies', 3500000.0, 3500000.0, 13500000.0, 22500000.0), # Compliant
        ('L&T Infrastructure', 11000000.0, 11000000.0, 13500000.0, 22500000.0) # Compliant
    ]
    c.executemany("""
        INSERT INTO credit_exposures (borrower_name, individual_exposure_amount, group_exposure_amount, individual_limit, group_limit)
        VALUES (%s, %s, %s, %s, %s)
    """, exposures_data)
    
    # 6. Seed atm_terminals (White Label ATMs audit tracking compliance)
    terminals_data = [
        ('BANK_OWNED', 'Mumbai Main Branch Lobby', 'ACTIVE', '2026-02-15'),
        ('WHITE_LABEL', 'Bangalore Metro Station', 'ACTIVE', '2026-03-10'), # Audited recently
        ('WHITE_LABEL', 'Pune Mall Ground Floor', 'ACTIVE', '2026-04-01')
    ]
    c.executemany("""
        INSERT INTO atm_terminals (operator_type, location, status, last_audit_date)
        VALUES (%s, %s, %s, %s)
    """, terminals_data)
    
    # 7. Seed ppi_issuances (PPI limits: Small PPI limit = 10k, Full KYC PPI limit = 200k)
    ppi_data = [
        (1, 'FULL_KYC_PPI', 200000.0, 145000.0, 'ACTIVE'), # Within limit
        (2, 'SMALL_PPI', 10000.0, 7500.0, 'ACTIVE'), # Within limit
        (4, 'SMALL_PPI', 10000.0, 9500.0, 'ACTIVE'),
        (9, 'FULL_KYC_PPI', 200000.0, 1500.0, 'ACTIVE')
    ]
    c.executemany("""
        INSERT INTO ppi_issuances (customer_id, ppi_type, limit_amount, current_balance, status)
        VALUES (%s, %s, %s, %s, %s)
    """, ppi_data)
    
    # 8. Seed it_security_settings (IT cyber security compliance rules)
    security_data = [
        ('mfa_enabled', 'TRUE', '2026-01-01 00:00:00'),
        ('password_expiry_days', '90', '2026-01-01 00:00:00'),
        ('failed_login_limit', '3', '2026-01-01 00:00:00'),
        ('session_timeout_seconds', '600', '2026-01-01 00:00:00'),
        ('api_encryption_standard', 'AES-256', '2026-01-01 00:00:00')
    ]
    c.executemany("""
        INSERT INTO it_security_settings (setting_key, setting_value, last_updated_at)
        VALUES (%s, %s, %s)
    """, security_data)
    
    # 9. Seed compliance_records (History of complying with the first 5 older circulars)
    compliance_data = [
        ('13243', 'RBI/2025-2026/167DOR.CRE.REC.371/21.04.018/2025-26', 'DOR.CRE', 'Updated financial statement disclosure template in CIMS reporting system.', 'COMPLIANT', '2026-01-10 10:00:00'),
        ('13244', 'RBI/2025-2026/168DOR.CRE.REC.373/21-01-002/2025-26', 'DOR.CRE', 'Assigned risk weight of 75% for high-quality infrastructure project loans.', 'COMPLIANT', '2026-01-12 11:30:00'),
        ('13245', 'RBI/2025-2026/169DOR.CRE.REC.372/07-03-008/2025-26', 'DOR.CRE', 'Applied NBFC infrastructure concentration limits mapping.', 'COMPLIANT', '2026-01-15 14:00:00'),
        ('13246', 'RBI/2025-2026/170CO.DPSS.ODD.No.S1072/06-08-024/2025-2026', 'DPSS', 'Implemented MTSS transaction reporting formats in CIMS interface.', 'COMPLIANT', '2026-01-18 16:15:00'),
        ('13247', 'RBI/2025-2026/171CO.DPSS.ODD.No.S1073/06-08-024/2025-2026', 'DPSS', 'Updated White Label ATM return reporting schedules.', 'COMPLIANT', '2026-01-20 09:45:00')
    ]
    c.executemany("""
        INSERT INTO compliance_records (circular_id, ref_num, department_assigned, action_taken, status, verified_at)
        VALUES (%s, %s, %s, %s, %s, %s)
    """, compliance_data)
    
    conn.commit()
    conn.close()
    
    print("Database seeding completed successfully.")

if __name__ == "__main__":
    main()
