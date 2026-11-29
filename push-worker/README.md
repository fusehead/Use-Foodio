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
