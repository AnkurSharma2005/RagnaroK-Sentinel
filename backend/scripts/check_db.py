import psycopg2
from psycopg2.extras import DictCursor
import os
from dotenv import load_dotenv
load_dotenv()
import os
import sys

def format_currency(val):
    return f"₹{val:,.2f}"

def check_capital_adequacy(c):
    print("\n--- 1. CAPITAL ADEQUACY AUDIT ---")
    c.execute("SELECT bank_name, bank_type, tier_1_capital, tier_2_capital, total_rwa, capital_adequacy_ratio, min_req_ratio FROM bank_profile WHERE id = 1")
    row = c.fetchone()
    if not row:
        print("❌ Error: No bank profile found.")
        return False
        
    name, bank_type, t1, t2, rwa, car, min_req = row
    total_capital = t1 + t2
    calculated_car = total_capital / rwa
    
    print(f"Bank Name: {name}")
    print(f"Bank Type: {bank_type}")
    print(f"Tier 1 Capital: {format_currency(t1)}")
    print(f"Tier 2 Capital: {format_currency(t2)}")
    print(f"Total Capital: {format_currency(total_capital)}")
    print(f"Total Risk-Weighted Assets (RWA): {format_currency(rwa)}")
    print(f"Capital Adequacy Ratio (CAR): {calculated_car * 100:.2f}% (Seeded: {car * 100:.2f}%)")
    print(f"Minimum Required Ratio: {min_req * 100:.2f}%")
    
    if calculated_car >= min_req:
        print("✅ COMPLIANT: Capital Adequacy Ratio is above the minimum required threshold.")
        return True
    else:
        print("❌ NON-COMPLIANT: Capital Adequacy Ratio is below the minimum required threshold!")
        return False

def check_customer_kyc(c):
    print("\n--- 2. KYC & CUSTOMER STATUS AUDIT ---")
    c.execute("SELECT COUNT(*) FROM customers")
    total = c.fetchone()[0]
    
    c.execute("SELECT COUNT(*) FROM customers WHERE kyc_status = 'VERIFIED'")
    verified = c.fetchone()[0]
    
    c.execute("SELECT COUNT(*) FROM customers WHERE kyc_status = 'PENDING'")
    pending = c.fetchone()[0]
    
    c.execute("SELECT COUNT(*) FROM customers WHERE kyc_status = 'EXPIRED'")
    expired = c.fetchone()[0]
    
    print(f"Total Customers: {total}")
    print(f"  - Verified: {verified}")
    print(f"  - Pending: {pending}")
    print(f"  - Expired: {expired}")
    
    # Check for high risk customers with outdated KYC
    c.execute("SELECT customer_id, name, kyc_last_updated, risk_classification FROM customers WHERE risk_classification = 'HIGH'")
    high_risk = c.fetchall()
    
    kyc_issues = 0
    for cid, name, last_updated, risk in high_risk:
        # Check if KYC was updated more than 2 years ago (standard high risk update cycle is 2 years)
        from datetime import datetime
        last_dt = datetime.strptime(last_updated, "%Y-%m-%d")
        diff_years = (datetime.now() - last_dt).days / 365.25
        if diff_years > 2.0:
            print(f"⚠️ Warning: High-risk customer {name} (ID: {cid}) last updated KYC on {last_updated} ({diff_years:.1f} years ago). Out of compliance!")
            kyc_issues += 1
            
    if pending == 0 and expired == 0 and kyc_issues == 0:
        print("✅ COMPLIANT: All customer KYC statuses are active and verified.")
        return True
    else:
        print(f"❌ NON-COMPLIANT: Found {pending} pending, {expired} expired, and {kyc_issues} outdated high-risk KYC records.")
        return False

def check_exposures(c):
    print("\n--- 3. CREDIT EXPOSURE CONCENTRATION AUDIT ---")
    c.execute("SELECT borrower_name, individual_exposure_amount, group_exposure_amount, individual_limit, group_limit FROM credit_exposures")
    rows = c.fetchall()
    
    violations = 0
    for name, ind_exp, grp_exp, ind_lim, grp_lim in rows:
        print(f"Borrower: {name}")
        print(f"  - Individual Exposure: {format_currency(ind_exp)} (Limit: {format_currency(ind_lim)})")
        print(f"  - Group Exposure: {format_currency(grp_exp)} (Limit: {format_currency(grp_lim)})")
        
        ind_viol = ind_exp > ind_lim
        grp_viol = grp_exp > grp_lim
        
        if ind_viol:
            print(f"    ❌ VIOLATION: Individual exposure exceeds the limit by {format_currency(ind_exp - ind_lim)}!")
            violations += 1
        if grp_viol:
            print(f"    ❌ VIOLATION: Group exposure exceeds the limit by {format_currency(grp_exp - grp_lim)}!")
            violations += 1
            
        if not ind_viol and not grp_viol:
            print("    ✅ Compliant")
            
    if violations == 0:
        print("✅ COMPLIANT: All credit exposures are within concentration risk limits.")
        return True
    else:
        print(f"❌ NON-COMPLIANT: Found {violations} credit exposure limit violations.")
        return False

def check_loans_and_provisions(c):
    print("\n--- 4. LOANS & ASSET PROVISIONING AUDIT (IRAC) ---")
    c.execute("SELECT loan_id, loan_type, outstanding_balance, days_past_due, asset_classification, provision_amount, stressed_asset_resolution_status FROM loans")
    rows = c.fetchall()
    
    classification_errors = 0
    provision_errors = 0
    
    for lid, ltype, balance, dpd, classification, provision, res_status in rows:
        print(f"Loan ID: {lid} | Type: {ltype} | Balance: {format_currency(balance)} | DPD: {dpd}")
        
        # 1. Verify Asset Classification
        expected_class = 'STANDARD'
        if dpd > 90:
            if dpd <= 365:
                expected_class = 'SUB_STANDARD'
            elif dpd <= 1095: # Doubtful up to 3 years
                expected_class = 'DOUBTFUL'
            else:
                expected_class = 'LOSS'
                
        # Loss assets can also be designated manually, but generally dpd dictates.
        # Let's verify if current classification matches expected DPD categories.
        # Loss asset can have any DPD if identified as loss by auditors.
        if classification == 'LOSS':
            class_check = True # Always valid if identified as loss
        elif classification != expected_class:
            # Standard vs NPA check
            if (classification == 'STANDARD' and dpd > 90) or (classification != 'STANDARD' and dpd <= 90):
                print(f"    ❌ CLASSIFICATION ERROR: Classified as {classification} but DPD is {dpd} (Expected: {expected_class})")
                classification_errors += 1
                class_check = False
            else:
                print(f"    ℹ️ Notice: Classified as {classification} (DPD: {dpd}, Expected DPD classification: {expected_class})")
                class_check = True
        else:
            class_check = True
            
        # 2. Verify Provisioning Amount (secured basis assumed)
        # Standard housing: 0.25%, other standard: 0.40%
        # Substandard: 15%
        # Doubtful: 40% (doubtful 1-3 years), 25% (doubtful < 1 year)
        # Loss: 100%
        if classification == 'STANDARD':
            expected_prov = balance * (0.0025 if ltype == 'HOUSING' else 0.0040)
        elif classification == 'SUB_STANDARD':
            expected_prov = balance * 0.15
        elif classification == 'DOUBTFUL':
            # Seeded values: DPD 450 -> 40%
            expected_prov = balance * (0.40 if dpd > 365 else 0.25)
        elif classification == 'LOSS':
            expected_prov = balance * 1.00
            
        diff = abs(provision - expected_prov)
        if diff > 1.0: # Allow small rounding
            print(f"    ❌ PROVISIONING ERROR: Provision is {format_currency(provision)} (Expected: {format_currency(expected_prov)})")
            provision_errors += 1
        else:
            print(f"    ✅ Provision: {format_currency(provision)} ({classification} rate matches)")
            
    if classification_errors == 0 and provision_errors == 0:
        print("✅ COMPLIANT: All loans are correctly classified and provisioned according to IRAC norms.")
        return True
    else:
        print(f"❌ NON-COMPLIANT: Found {classification_errors} classification errors and {provision_errors} provisioning errors.")
        return False

def check_ppi_limits(c):
    print("\n--- 5. PPI WALLET LIMITS AUDIT ---")
    c.execute("SELECT ppi_id, customer_id, ppi_type, limit_amount, current_balance, status FROM ppi_issuances")
    rows = c.fetchall()
    
    violations = 0
    for pid, cid, ppi_type, limit_val, balance, status in rows:
        print(f"PPI ID: {pid} | Type: {ppi_type} | Balance: {format_currency(balance)} (Limit: {format_currency(limit_val)})")
        
        # Check PPI limits: Small PPI balance limit is 10,000 INR
        if ppi_type == 'SMALL_PPI' and balance > 10000.0:
            print("    ❌ VIOLATION: Small PPI balance exceeds regulatory limit of ₹10,000.00!")
            violations += 1
        # Full KYC PPI limit is 200,000 INR
        elif ppi_type == 'FULL_KYC_PPI' and balance > 200000.0:
            print("    ❌ VIOLATION: Full KYC PPI balance exceeds limit of ₹200,000.00!")
            violations += 1
        elif balance > limit_val:
            print(f"    ❌ VIOLATION: Balance exceeds set limit of {format_currency(limit_val)}!")
            violations += 1
        else:
            print("    ✅ Compliant")
            
    if violations == 0:
        print("✅ COMPLIANT: All prepaid instruments conform to balance limits.")
        return True
    else:
        print(f"❌ NON-COMPLIANT: Found {violations} PPI wallet limit violations.")
        return False

def check_it_security_settings(c):
    print("\n--- 6. IT SECURITY CONTROLS AUDIT ---")
    c.execute("SELECT setting_key, setting_value, last_updated_at FROM it_security_settings")
    rows = c.fetchall()
    
    settings = {r[0]: r[1] for r in rows}
    
    # Check MFA
    mfa = settings.get("mfa_enabled")
    pw_exp = settings.get("password_expiry_days")
    lockout = settings.get("failed_login_limit")
    
    print(f"MFA Enabled: {mfa}")
    print(f"Password Expiry: {pw_exp} days")
    print(f"Failed Login Account Lockout Limit: {lockout}")
    
    issues = 0
    if mfa != 'TRUE':
        print("    ❌ SECURITY RISK: Multi-Factor Authentication (MFA) is not globally enabled!")
        issues += 1
    if not pw_exp or int(pw_exp) > 90:
        print(f"    ❌ SECURITY RISK: Password expiry cycle ({pw_exp} days) exceeds the maximum recommended 90 days!")
        issues += 1
    if not lockout or int(lockout) > 3:
        print(f"    ❌ SECURITY RISK: Failed login attempts threshold ({lockout}) exceeds the maximum recommended 3 attempts!")
        issues += 1
        
    if issues == 0:
        print("✅ COMPLIANT: All target IT security control policies are active.")
        return True
    else:
        print(f"❌ NON-COMPLIANT: Found {issues} IT security configuration risks.")
        return False

def check_compliance_history(c):
    print("\n--- 7. COMPLIANCE REGISTRY RECORDS ---")
    c.execute("SELECT id, circular_id, ref_num, department_assigned, status, verified_at FROM compliance_records")
    rows = c.fetchall()
    print(f"Total Registered compliance actions: {len(rows)}")
    for r in rows:
        print(f"  - Action ID {r[0]} | Circular Ref: {r[2]} | Assigned Dept: {r[3]} | Status: {r[4]} (Verified at: {r[5]})")
    return True

def main():
    backend_dir = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
    db_path = os.path.join(backend_dir, "data", "dummy_bank.db")
    
    if not os.path.exists(db_path):
        print(f"Error: Database not found at {db_path}. Please run init_dummy_bank.py first.")
        sys.exit(1)
        
    conn = psycopg2.connect(os.environ.get("DATABASE_URL"))
    c = conn.cursor(cursor_factory=DictCursor)
    
    print("=" * 80)
    print("🏦  DUMMY BANK COMPLIANCE & STATUS REPORT  🏦")
    print("=" * 80)
    
    results = [
        check_capital_adequacy(c),
        check_customer_kyc(c),
        check_exposures(c),
        check_loans_and_provisions(c),
        check_ppi_limits(c),
        check_it_security_settings(c),
        check_compliance_history(c)
    ]
    
    conn.close()
    
    print("\n" + "=" * 80)
    if all(results):
        print("🎉 OVERALL STATUS: FULLY COMPLIANT WITH HISTORICAL REGULATIONS 🎉")
    else:
        print("⚠️ OVERALL STATUS: NON-COMPLIANT OR SEVERITY WARNINGS DETECTED ⚠️")
    print("=" * 80)

if __name__ == "__main__":
    main()
