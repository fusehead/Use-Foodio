# SMS gateway changed to Preveia Air (replaces Greenweb / BulkSMSBD / SSL Wireless / AlphaSMS / custom)

Based on "Preveia Air SMS API guide, version 1, 19 Dec 2026".

## What changed
- push-worker/otp-api.js: sendSms() now calls `POST https://air.preveia.com/v1/sms` with
  `Authorization: Bearer <key>`, `Idempotency-Key: otp-<uuid>`, JSON `{ "to": "01XXXXXXXXX", "text": "..." }`.
  - 201 = sent (if the answer says status "failed" it is reported as an error).
  - Timeout / network error / 5xx: retried up to 3 times (1 s, then 2 s) with the SAME Idempotency-Key, so the customer never gets two codes.
  - 400 / 401 / 402 / 403 / 409 / 422 / 429: not retried. The reason from Preveia Air is in the worker log (`pm2 logs foodio-otp`).
  - The key is only ever sent to https://air.preveia.com (the old "endpoint URL" setting is ignored on purpose).
- Admin -> Integrations -> SMS and Admin -> Settings: the provider list has only "Preveia Air". Sender ID / endpoint fields removed (Preveia assigns the sending number).
- src/services/authStorage.ts: if the saved SMS settings belong to the old gateway, they load EMPTY and OFF, so the old key is not reused by mistake.
- DEPLOY_CHECKLIST.md: SMS step updated.

## What you do
1. Copy the 5 files over your project, `npm run build`, upload `dist`.
2. VPS: `pm2 restart foodio-otp`.
3. Admin panel -> Integrations -> SMS: provider Preveia Air, paste the key (pva_...), tick Active, Save. (Wait up to 30 s: the worker re-reads the settings every 30 s.)
4. VPS, inside push-worker: `node otp-api.js --test 01XXXXXXXXX` -> you must get the SMS.
5. Try a real login with a mobile number in the app.
No app (APK) rebuild is needed for this change: the server sends the SMS. Only the website/admin build changes.

## Tested
The sendSms() code was tested against a mock server (201, 201+failed, 422, 401, 503 then 201 with the same key, old provider name). It was NOT tested against the real Preveia Air.

## Things to know
- The login SMS is plain English ("Foodio: your login code is 123456. Valid for 5 minutes. Do not share it with anyone.") = 1 SMS part.
- Preveia limits: 60 SMS per minute and 5,000 SMS per day for the whole company (Foodio's own cap OTP_DAILY_CAP is 3000/day). Over the limit gives 429.
- If Preveia bills from a prepaid balance and it runs out, sending fails with 402: top it up or logins stop.
- Keep the key only in the admin panel / server. Never in the app code.
