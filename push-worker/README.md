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


## New-order alarm for the restaurant app - `order-alert.js`
The sound inside the app only rings while the app is open. This worker pushes every NEW order to the restaurant's phones
(loud "foodio_orders" channel, long ding-dong, high priority) and rings again every 40 seconds until the order is accepted or rejected.
```
node order-alert.js
pm2 start order-alert.js --name foodio-alert && pm2 save
```
It stores a small counter in Firestore `orderAlerts/{orderId}` (only this server writes it). Needs the SAME serviceAccountKey.json.
Optional: `REMIND_EVERY_SEC` (40), `MAX_ALERTS` (9), `MAX_AGE_MIN` (20).
The restaurant APK must be rebuilt once: the alarm sound file `android-res/notif-res/raw/new_order.wav` is copied into the app by the GitHub Action.
Android lets the person turn a notification channel's sound off in phone settings: in the restaurant phone keep
App info -> Notifications -> "New orders" ON, sound ON, and do not use Do Not Disturb.


## Delivery-request alarm for the rider app - `dispatch-alert.js`
Same idea as order-alert.js, for riders. Every open delivery request (collection `dispatch`) is pushed to the riders who may see it
(online, active, free, and inside the current radius of the restaurant: 2 km, 4 km after 2 min, 6 km after 4 min, everybody after 6 min),
on the loud "foodio_dispatch" channel (rising chime). Each rider is rung at most 3 times per order (every 30 s); when a rider takes the
order the ringing stops for all. Needs a composite-free setup: it only uses single-field queries (open == true, online == true, deliveryStatus in [...]).
```
node dispatch-alert.js
pm2 start dispatch-alert.js --name foodio-dispatch && pm2 save
```
It stores counters in Firestore `dispatchAlerts/{orderId}_{riderId}` (only this server writes it). Rebuild the rider APK once
(new sound `android-res/notif-res/raw/new_request.wav`). Optional: REMIND_EVERY_SEC (30), MAX_RINGS (3), MAX_AGE_MIN (30).
On the rider's phone: App info -> Notifications -> "Delivery requests" ON with sound, and battery setting "Unrestricted" so Android does not stop the app.


## Order status push for the customer app - `order-status-push.js`
Tells the customer's phone when the order moves forward (accepted / rider assigned / on the way / rider arrived / delivered / cancelled),
even when the app is closed. Each step is sent once per order and never backwards; each new message replaces the previous one of that order.
```
node order-status-push.js
pm2 start order-status-push.js --name foodio-status && pm2 save
```
It watches orders changed in the last 24 h, keeps a counter in Firestore `orderPushState/{orderId}` (only this server writes it) and never announces
old history after a restart. Uses the normal `foodio_default` channel, so the customer APK does NOT need a rebuild. The customer must have
allowed notifications in the app (Android 13+ asks once). Tapping the notification opens the order's tracking page (or its details after delivery / cancel).


## Real restaurant ratings - `rating-sync.js`
Works out each restaurant's rating = average of its customers' reviews (hidden ones left out) and writes it to the public collection
`restaurantRatings/{restaurantId}` = { rating, count }. The customer app shows "4.6 (23)", or "New" when there are no reviews yet.
```
node rating-sync.js
pm2 start rating-sync.js --name foodio-rating && pm2 save
```
Without this worker running every restaurant simply shows "New" (nothing fake is shown).


## Order accept timeout - `order-timeout.js`
Cancels an order the restaurant did not accept or reject within the time set in Admin -> Settings -> Orders ("Order acceptance timeout", default 5 min).
The order gets cancelReason "The restaurant did not respond in time" and autoCancelled = true, an online-paid order gets refundDue = true
(listed on the admin dashboard until you return the money), and a used promo code is given back to the customer.
The customer's "Order cancelled" push comes from order-status-push.js, so keep that one running as well. Orders older than 2 h are left alone (MAX_AGE_MIN).
```
node order-timeout.js
pm2 start order-timeout.js --name foodio-timeout && pm2 save
```


## Chat push - `chat-push.js`
Pushes a message to the other person's phone when they are not in the app: customer <-> rider and customer <-> restaurant.
```
node chat-push.js
pm2 start chat-push.js --name foodio-chat && pm2 save
```
First run: Firestore asks for two "collection group" indexes (`messages` and `restaurantChat`, field `createdAt`). The worker prints a link for each:
open it, press Create index, wait 1-2 minutes, restart the worker. Free, one time.
