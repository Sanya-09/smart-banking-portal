import urllib.request
import urllib.error
import json
import os
import sys

BASE_URL = os.environ.get("BASE_URL", "http://localhost:5001")

def request(method, path, data=None, token=None):
    url = f"{BASE_URL}{path}"
    headers = {"Content-Type": "application/json"}
    if token:
        headers["Authorization"] = f"Bearer {token}"
    
    body = json.dumps(data).encode("utf-8") if data is not None else None
    req = urllib.request.Request(url, data=body, headers=headers, method=method)
    
    try:
        with urllib.request.urlopen(req) as resp:
            code = resp.getcode()
            raw = resp.read().decode("utf-8")
            try:
                res_json = json.loads(raw)
            except:
                res_json = raw
            return code, res_json
    except urllib.error.HTTPError as e:
        raw = e.read().decode("utf-8")
        try:
            res_json = json.loads(raw)
        except:
            res_json = raw
        return e.code, res_json
    except Exception as ex:
        return 0, str(ex)

def run():
    print("=================================================================")
    print("LIVE API INTEGRATION VERIFICATION AGAINST SQL SERVER (PORT 5000)")
    print("=================================================================\n")

    # 1. Health Check
    code, res = request("GET", "/health")
    print(f"[1] GET /health -> HTTP {code}: {res}")
    assert code == 200, f"Health check failed with code {code}"

    # 2. Register Customer 1 (Sarah Jenkins)
    cust1_data = {
        "email": "sarah.jenkins@example.com",
        "password": "Password123!",
        "fullName": "Sarah Jenkins",
        "phoneNumber": "+1-555-0199"
    }
    code, res = request("POST", "/api/auth/register", cust1_data)
    print(f"[2] POST /api/auth/register (Sarah Jenkins) -> HTTP {code}")
    print(f"    Payload: {cust1_data['email']}, {cust1_data['fullName']}")
    print(f"    Response: {json.dumps(res, indent=2)}")
    assert code in (200, 201, 409), f"Customer registration failed: {res}"
    if code in (200, 201):
        sarah_id = res.get("userId")

    # 3. Log In Customer 1 (Sarah Jenkins)
    login_data = {
        "email": "sarah.jenkins@example.com",
        "password": "Password123!"
    }
    code, res = request("POST", "/api/auth/login", login_data)
    print(f"\n[3] POST /api/auth/login (Correct Credentials) -> HTTP {code}")
    assert code == 200, f"Login failed: {res}"
    token1 = res["token"]
    refresh1 = res["refreshToken"]
    print(f"    JWT Access Token: {token1[:28]}... (length: {len(token1)})")
    print(f"    Refresh Token: {refresh1[:24]}...")
    print(f"    Authenticated User: {res['user']['fullName']} ({res['user']['email']}), Role: {res['user']['role']}")

    # 4. Verify Invalid Credentials Rejection
    bad_login = {
        "email": "sarah.jenkins@example.com",
        "password": "WrongPassword999!"
    }
    code, res = request("POST", "/api/auth/login", bad_login)
    print(f"\n[4] POST /api/auth/login (Invalid Password) -> HTTP {code}")
    print(f"    Response: {res}")
    assert code == 401, f"Expected HTTP 401 Unauthorized, got {code}"
    print("    Rejection Verified: HTTP 401 Unauthorized returned for incorrect credentials.")

    # 5. Retrieve Authenticated Profile (Customer 1)
    code, res = request("GET", "/api/customers/me", token=token1)
    print(f"\n[5] GET /api/customers/me (Sarah Jenkins Profile) -> HTTP {code}")
    print(f"    Response: {json.dumps(res, indent=2)}")
    assert code == 200, f"Profile retrieval failed: {res}"

    # 6. Update Profile (Sarah Jenkins)
    update_data = {
        "fullName": "Sarah Jenkins",
        "phoneNumber": "+1-555-0199",
        "addressLine1": "742 Evergreen Terrace",
        "city": "Springfield",
        "state": "IL",
        "postalCode": "62704",
        "country": "USA",
        "occupation": "Senior Managing Director",
        "annualIncome": 250000.00,
        "riskTolerance": 3 # Aggressive
    }
    code, res = request("PUT", "/api/customers/me", update_data, token=token1)
    print(f"\n[6] PUT /api/customers/me (Update Wealth Profile) -> HTTP {code}")
    print(f"    Updated Profile: {json.dumps(res, indent=2)}")
    assert code == 200, f"Profile update failed: {res}"

    # 7. Retrieve Seeded Banking Products
    code, res = request("GET", "/api/products")
    print(f"\n[7] GET /api/products -> HTTP {code}")
    assert code == 200, f"Products retrieval failed: {res}"
    print(f"    Products Count in SQL Server: {len(res)}")
    for p in res:
        print(f"    - [{p['code']}] {p['name']} | Min Deposit: ${p['minimumDeposit']:,.2f} | APY: {p['interestRate']}%")
    premier_product = next(p for p in res if p["code"] == "WM-ADVISORY-PREMIER")

    # 8. Submit Application for Premier Wealth Advisory
    app_data = {
        "productId": premier_product["id"],
        "requestedAmount": 150000.00
    }
    code, res = request("POST", "/api/applications", app_data, token=token1)
    print(f"\n[8] POST /api/applications (Submit Wealth Application) -> HTTP {code}")
    print(f"    Response: {json.dumps(res, indent=2)}")
    assert code in (200, 201), f"Application submission failed: {res}"
    sarah_app_id = res["id"]
    sarah_app_num = res["applicationNumber"]

    # 9. Retrieve Customer's Applications
    code, res = request("GET", "/api/applications", token=token1)
    print(f"\n[9] GET /api/applications -> HTTP {code}")
    print(f"    Customer Applications Count: {len(res)}")
    assert len(res) >= 1, "Expected at least 1 application for customer"
    assert res[0]["id"] == sarah_app_id

    # 10. Create Support Ticket
    ticket_data = {
        "subject": "Inquiry regarding advisory allocation strategy",
        "category": "Portfolio Management",
        "priority": 1, # High
        "initialMessage": "Hello team, I recently submitted my application for the Premier Wealth Advisory Portfolio. Could my dedicated portfolio manager review municipal tax-exempt opportunities?"
    }
    code, res = request("POST", "/api/tickets", ticket_data, token=token1)
    print(f"\n[10] POST /api/tickets (Raise Support Ticket) -> HTTP {code}")
    print(f"    Response: {json.dumps(res, indent=2)}")
    assert code in (200, 201), f"Ticket creation failed: {res}"
    sarah_ticket_id = res["id"]
    sarah_ticket_num = res["ticketNumber"]

    # 11. Retrieve Ticket by ID
    code, res = request("GET", f"/api/tickets/{sarah_ticket_id}", token=token1)
    print(f"\n[11] GET /api/tickets/{sarah_ticket_id} -> HTTP {code}")
    print(f"    Ticket [{res['ticketNumber']}] Subject: {res['subject']}")
    print(f"    Messages Count: {len(res['messages'])}")
    assert code == 200

    # 12. Add Follow-Up Message
    msg_data = {
        "message": "Additionally, please let me know if my KYC documentation is required prior to funding."
    }
    code, res = request("POST", f"/api/tickets/{sarah_ticket_id}/messages", msg_data, token=token1)
    print(f"\n[12] POST /api/tickets/{sarah_ticket_id}/messages -> HTTP {code}")
    print(f"    New Message Sent By: {res['senderName']} at {res['sentAt']}")
    assert code in (200, 201)

    # 13. Test Token Refresh Rotation
    refresh_data = {
        "refreshToken": refresh1
    }
    code, res = request("POST", "/api/auth/refresh", refresh_data)
    print(f"\n[13] POST /api/auth/refresh (Token Rotation) -> HTTP {code}")
    assert code == 200, f"Token refresh failed: {res}"
    new_token1 = res["token"]
    new_refresh1 = res["refreshToken"]
    print(f"    Rotated Access Token: {new_token1[:28]}...")
    print(f"    New Refresh Token: {new_refresh1[:24]}...")
    assert new_refresh1 != refresh1, "Refresh token should rotate"

    # 14. Customer Data Isolation Testing
    # Register Customer 2 (Bob Miller)
    cust2_data = {
        "email": "bob.miller@example.com",
        "password": "Password123!",
        "fullName": "Bob Miller",
        "phoneNumber": "+1-555-0144"
    }
    code, res = request("POST", "/api/auth/register", cust2_data)
    print(f"\n[14] Customer Data Isolation Verification")
    print(f"    Registering Customer 2 (Bob Miller) -> HTTP {code}")
    
    code, res = request("POST", "/api/auth/login", {"email": cust2_data["email"], "password": cust2_data["password"]})
    assert code == 200, "Bob login failed"
    bob_token = res["token"]
    print(f"    Logged in as Bob Miller: Token {bob_token[:28]}...")

    # Bob attempts to access Sarah's Application
    code, res = request("GET", f"/api/applications/{sarah_app_id}", token=bob_token)
    print(f"    Bob attempts GET /api/applications/{sarah_app_id} (Sarah's Application) -> HTTP {code}")
    print(f"    Response: {res}")
    assert code in (403, 404), f"Expected 403 or 404, got {code}"
    print("    Isolation Verified: Unauthorized customer cannot access other customer's application.")

    # Bob attempts to access Sarah's Ticket
    code, res = request("GET", f"/api/tickets/{sarah_ticket_id}", token=bob_token)
    print(f"    Bob attempts GET /api/tickets/{sarah_ticket_id} (Sarah's Ticket) -> HTTP {code}")
    print(f"    Response: {res}")
    assert code in (403, 404), f"Expected 403 or 404, got {code}"
    print("    Isolation Verified: Unauthorized customer cannot access other customer's ticket.")

    # Bob checks his own applications list
    code, res = request("GET", "/api/applications", token=bob_token)
    print(f"    Bob checks GET /api/applications -> HTTP {code}")
    print(f"    Bob's Applications Count: {len(res)} (Sarah's applications are completely hidden)")
    assert len(res) == 0, "Bob should have 0 applications"

    print("\n=================================================================")
    print("ALL LIVE API AND DATABASE ISOLATION VERIFICATIONS PASSED!")
    print("=================================================================")

if __name__ == "__main__":
    run()
