# Foodio push worker

Sends the notifications you queue in **Admin -> Notifications** to the customer, restaurant and rider phones (works even when the app is closed).

## One-time setup
1. Firebase Console -> Project settings -> **Service accounts** -> **Generate new private key**.
   Save the file as `push-worker/serviceAccountKey.json`.
   **Never commit or share this file** (it is already in `.gitignore`). It gives full access to your Firebase project.
2. Publish the new `firestore.rules` (Firebase Console -> Firestore -> Rules).
3. Install and run (Node 20+):
   ```
   cd push-worker
   npm install
   node worker.js
   ```
   Keep it running on your VPS:  `npm i -g pm2 && pm2 start worker.js --name foodio-push && pm2 save && pm2 startup`

## How it works
admin portal -> Firestore `pushBroadcasts` (status `pending`) -> this worker -> Firebase Cloud Messaging -> phone.
Phones register themselves in `fcmTokens` when someone logs in on the customer, restaurant or rider app.
If you set "When tapped, open" in the admin form, tapping the notification opens that page in the app.
Scheduled messages are sent when their time arrives (checked every 30 seconds). The result (`sentCount`, `failedCount`) is written back on the document.
If the worker is not running, messages simply wait and are sent when it starts.

## Order guard (price check) - `order-guard.js`
The customer app works out the order total itself, so this second worker re-checks every new order against the real menu,
delivery fee and promo code and writes `priceCheck: ok | mismatch` on the order. A mismatch shows as an amber alert at the top of
every admin page (button **Reviewed** clears it). It uses the same `serviceAccountKey.json`:
```
cd push-worker
node order-guard.js
pm2 start order-guard.js --name foodio-guard && pm2 save
```
- By default it only FLAGS. To also cancel a failing order automatically start it with `AUTO_CANCEL_ON_MISMATCH=true`
  (careful: a restaurant that changed a price a minute ago would also be cancelled; the customer app now refreshes old prices
  before ordering, so this is rare).
- If it is not running, orders still work; they just are not checked until it starts (it checks every waiting order on start).

## Welcome e-mail to new riders - `mail-worker.js`
When the admin approves a rider application that has an e-mail address, the admin panel queues a document in Firestore `mailQueue`.
This worker e-mails the rider a welcome message with the **Rider ID, phone and one-time password**, then erases the password from the document.
```
cd push-worker
npm install
export SMTP_HOST=smtp-relay.brevo.com SMTP_PORT=587 SMTP_USER=... SMTP_PASS=... MAIL_FROM="Foodio <no-reply@usefoodio.com>"
node mail-worker.js
```
Keep it running with pm2 (put the variables in an ecosystem file or `pm2 start mail-worker.js --name foodio-mail --update-env` after exporting them):
`pm2 start mail-worker.js --name foodio-mail && pm2 save`
Publish the new `firestore.rules` first (it adds the `mailQueue` rule). If the worker is not running, e-mails simply wait and are sent when it starts.
