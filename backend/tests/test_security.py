"""
Security regression suite. Run from the backend folder:

    python tests/test_security.py

Covers the things that would hurt most if they broke: login bypasses, admin
takeover, one user reading another user's data, abuse/spam limits, and
internals leaking in error responses.
"""
import os
import sys

sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))

DB_FILE = "./test_security.db"
if os.path.exists(DB_FILE):
    os.remove(DB_FILE)
os.environ.update(
    DATABASE_URL=f"sqlite:///{DB_FILE}",
    ENV="development",
    SECRET_KEY="security-test-secret-key-32-bytes-long",
    ALLOW_ANY_OTP="true",            # demo bypass ON: the dangerous configuration we must stay safe under
    ADMIN_PHONES="+919000000099",
    ALLOWED_ORIGINS="https://service-hub-one-sage.vercel.app",
)
os.environ.pop("ALLOW_GUEST_LOGIN", None)  # prove the DEFAULT is safe

import warnings
warnings.filterwarnings("ignore")
from fastapi.testclient import TestClient
from app.main import app
from app.services import auth_service

# Capture the real OTP the way an SMS provider would receive it.
SENT = {}
auth_service.send_otp_sms = lambda phone, code: SENT.__setitem__(phone, code) or True

ORIGIN = "https://service-hub-one-sage.vercel.app"
c = TestClient(app, raise_server_exceptions=False)
passed = 0


def ok(label):
    global passed
    passed += 1
    print(f"  PASS  {label}")


def login(phone, role="customer", code=None, expect=200):
    r = c.post("/auth/otp/request", json={"phone": phone})
    assert r.status_code == 200, r.text
    body = r.json()
    r = c.post("/auth/otp/verify", json={"phone": phone, "code": code or SENT[phone], "role": role, "name": "T"})
    assert r.status_code == expect, f"login {phone}: {r.status_code} {r.text}"
    return body, r.json() if r.status_code == 200 else None


def auth(tok):
    return {"Authorization": f"Bearer {tok}"}


print("== login bypasses ==")
r = c.post("/auth/guest?role=customer")
assert r.status_code == 403
ok("guest login (no OTP) is disabled by default")

ADMIN = "+919000000099"
body, _ = login(ADMIN)
assert "dev_otp" not in body
ok("admin's OTP is never returned in the API response")

c.post("/auth/otp/request", json={"phone": ADMIN})
r = c.post("/auth/otp/verify", json={"phone": ADMIN, "code": "000000", "role": "customer"})
assert r.status_code == 400
ok("ALLOW_ANY_OTP demo bypass does NOT work for the admin number")

_, admin = login(ADMIN)  # correct (real) code works
r = c.get("/admin/stats", headers=auth(admin["access_token"]))
assert r.status_code == 200
ok("admin with the real code can reach /admin/stats")

body, cust_a = login("+919000000001")
assert "dev_otp" in body
ok("normal users still get the dev code in development mode")

print("== authorization ==")
_, cust_b = login("+919000000002")
_, prov = login("+919000000003", role="provider")
_, prov2 = login("+919000000004", role="provider")
A, B, P, P2 = (auth(x["access_token"]) for x in (cust_a, cust_b, prov, prov2))

for path in ("/requests", "/auth/me", "/notifications/me", "/notifications/unread-count"):
    assert c.get(path).status_code == 401
ok("no token -> 401 on protected routes")

bad = cust_a["access_token"][:-3] + ("abc" if not cust_a["access_token"].endswith("abc") else "xyz")
assert c.get("/auth/me", headers=auth(bad)).status_code == 401
ok("tampered token -> 401")

assert c.get("/admin/stats", headers=A).status_code == 403
assert c.get("/admin/providers", headers=P).status_code == 403
ok("customers/providers cannot use admin endpoints")

r = c.post("/requests", json={"service_type": "Plumber", "description": "leaking pipe", "location_text": "Bhelma"}, headers=A)
assert r.status_code == 201
rid = r.json()["id"]
assert c.get(f"/requests/{rid}", headers=A).status_code == 200
assert c.get(f"/requests/{rid}", headers=B).status_code in (403, 404)
ok("customer B cannot read customer A's request")
assert rid not in [x["id"] for x in c.get("/requests", headers=B).json()]
ok("customer B's request list never contains A's request")

assert c.post("/requests", json={"service_type": "X", "description": "y", "location_text": "z"}, headers=P).status_code == 403
ok("providers cannot create customer requests")

assert c.post(f"/requests/{rid}/accept", headers=A).status_code == 403
ok("a customer cannot accept their own request as a provider")

assert c.post(f"/requests/{rid}/accept", headers=P).status_code == 200
assert c.patch(f"/requests/{rid}/status", json={"status": "on_the_way"}, headers=P2).status_code in (403, 404)
assert c.patch(f"/requests/{rid}/status", json={"status": "on_the_way"}, headers=B).status_code in (403, 404)
ok("only the assigned provider can change status")

assert c.get(f"/requests/{rid}/messages", headers=B).status_code in (403, 404)
assert c.post(f"/requests/{rid}/messages", json={"body": "hi"}, headers=P2).status_code in (403, 404)
ok("strangers cannot read or write another booking's chat")

print("== input & abuse limits ==")
r = c.post("/requests", json={"service_type": "Plumber", "description": "x" * 50000, "location_text": "y"}, headers=B)
assert r.status_code == 422
ok("oversized input is rejected (422)")

codes = [c.post("/requests", json={"service_type": "Plumber", "description": "spam", "location_text": "y"}, headers=B).status_code for _ in range(25)]
assert 429 in codes and codes.count(201) <= 20
ok(f"request-creation spam is throttled ({codes.count(201)} allowed, then 429)")

print("== error handling & headers ==")


@app.get("/__boom")
def boom():
    raise RuntimeError("secret internal detail /srv/app/db.py")


r = c.get("/__boom", headers={"Origin": ORIGIN})
assert r.status_code == 500
assert "secret internal" not in r.text and "Traceback" not in r.text and "/srv/app" not in r.text
assert r.headers.get("access-control-allow-origin") == ORIGIN
ok("a crash returns a clean 500 with CORS headers and no internals")

r = c.get("/health")
for h in ("x-content-type-options", "x-frame-options", "strict-transport-security", "cache-control"):
    assert h in r.headers, f"missing header {h}"
ok("security headers present on responses")

r = c.options("/auth/otp/request", headers={"Origin": "https://evil.example.com", "Access-Control-Request-Method": "POST"})
assert r.headers.get("access-control-allow-origin") is None
ok("unknown origins are blocked by CORS")

print(f"\nALL {passed} SECURITY CHECKS PASSED.")
if os.path.exists(DB_FILE):
    os.remove(DB_FILE)
