# Service.Hub: Handover Notes

Next.js 15 frontend (Vercel) + FastAPI backend (Render, folder `backend/`) + Turso (libsql) database.

## 1. Configuration

### Render (backend)

| Variable | Value | Notes |
|---|---|---|
| `ENV` | `production` at go-live | Hides OTP codes from API responses. |
| `SECRET_KEY` | long random string | App refuses to start in production with the default. |
| `TURSO_DATABASE_URL` / `TURSO_AUTH_TOKEN` | from Turso dashboard | Two separate variables. |
| `ALLOWED_ORIGINS` | `https://service-hub-one-sage.vercel.app` | Comma-separated. Vercel preview URLs of this team are allowed automatically. |
| `ADMIN_PHONES` | `+91...` (comma-separated) | Who can open `/admin`. |
| `SUPPORT_PHONE` | helpline number | Shown on the site-wide call button. |
| `ALLOW_ANY_OTP` | **`false` at go-live** | See section 2. |
| `ALLOW_GUEST_LOGIN` | leave unset | Guest accounts skip OTP entirely. Off by default. |
| `SMS_PROVIDER` + provider keys | `msg91` or `twilio` | Not connected yet, see section 2. |
| `REDIS_URL` | optional | Only needed if you run more than one server instance. |

### Vercel (frontend)

| Variable | Value |
|---|---|
| `NEXT_PUBLIC_API_URL` | `https://service-hub-backend-18ee.onrender.com` (no trailing `/`, type **Config**) |
| `NEXT_PUBLIC_GUEST_MODE` | leave unset |

After changing a Vercel variable, redeploy. Vercel does not rebuild by itself.

## 2. Before real customers use it (important)

The app currently runs in **demo mode** because SMS delivery is not connected:

* `ALLOW_ANY_OTP=true` means any 6-digit code logs in as **any normal user's phone number**. Anyone who knows a customer's or provider's number can sign in as them.
* Admin numbers are protected from this: their code is never shown or bypassed.

To go live:
1. Create an MSG91 account, register the sender ID and the OTP template (DLT registration in India takes 1-3 days), then set `SMS_PROVIDER=msg91` and the MSG91 variables (see `backend/app/sms.py`).
2. Set `ALLOW_ANY_OTP=false` and `ENV=production`.
3. Log in once with a real SMS to confirm.

**Admin login while SMS is not live:** request the code on the login page, then read it from Render, Logs (line `OTP for +91...`).

## 3. What was verified

Run the automated checks yourself at any time (from `backend/`):

```
python tests/test_request_flow.py     # full customer -> provider flow
python tests/test_security.py         # 19 security checks
python tests/test_sms.py              # SMS provider integration (mocked)
```

`test_security.py` proves: no login without OTP, admin cannot be taken over, customers cannot read each other's data, strangers cannot read other people's chats, spam is rate-limited, oversized input is rejected, crashes never leak internals, unknown websites are blocked by CORS.

The site was also driven in a real browser at phone (360px, 390px), tablet and desktop sizes: login via OTP, reload keeps the session, no sideways scrolling, no JavaScript errors.

## 4. Honest limits

* **Free hosting sleeps.** Render's free tier stops after ~15 min idle; the first visit then takes 30-60 s. The app shows a clear message and retries. Fix: a paid Render instance, or a free uptime monitor (e.g. UptimeRobot) pinging `/health` every 5 minutes.
* **Free database limits.** Turso's free plan has storage/row limits. Watch usage in the Turso dashboard as traffic grows.
* **Backups.** Use Turso's dashboard "Export Database" regularly (or upgrade for point-in-time recovery).
* **Rate limits are per server.** Fine for one instance; set `REDIS_URL` before scaling to several.
* **Not built yet:** payments, photo/video upload (needs file storage such as Cloudinary/Supabase), AI photo search (needs a vision-AI account), real SMS.
* No software can promise zero problems. What is in place: errors are caught and shown cleanly, the server never leaks internals, the database connection recovers by itself, and every restriction is enforced on the server, not just hidden in the browser.
