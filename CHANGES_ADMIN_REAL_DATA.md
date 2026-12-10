# Admin panel: demo removed, everything real + saved in Firestore

## IMPORTANT first step
Publish the new `firestore.rules` (Firebase Console -> Firestore Database -> Rules -> paste -> Publish).
New collections: adminConfig, categories, activityLogs, reviewModeration. Without this, saving settings shows an error.

## Demo / fake things removed
- Demo Simulator modal, simulateNewOrder / simulateAdvanceWorkflow / simulateResetDemo, "Load sample restaurant" (+ sample Royal Kitchen data)
- "Demo Switcher" role buttons (Settings and top bar): role now comes from the real account only
- Demo OTP page (AdminVerifyPage), fake IP in the activity log, "Demo platform calculation" label
- Fake map with fixed markers in Delivery detail -> real Leaflet map (restaurant, customer pin, rider live GPS)
- Fake distances (3.2 km), fake ETA (25 min), fake phone numbers in Deliveries / Delivery detail
- Sample "Special Smoky Beef Burger" pre-filled in Add Restaurant
- SMS "[Simulation] SMS sent" message (now says clearly that no SMS worker is connected yet)

## Now saved in Firestore (not in the browser)
| What | Where |
|---|---|
| Customer rules: min order, base delivery fee, per-km, peak surcharge, max radius, tax %, prep time | settings/platform (public read, admin write) |
| Commission %, promo commission, rider pay, auto-assign, security, settlement cycle | adminConfig/platform (admin/staff read, admin write) |
| Platform name, phone, e-mail, address, hotline, maintenance mode | settings/general (as before) |
| Google Maps key, Barikoi key | settings/integrations (public read: they are browser keys) |
| SMS gateway token, payment gateway secrets, media (Cloudinary) | adminConfig/sms, /payments, /media (ADMIN ONLY, never public) |
| Categories (seeded once with the 7 defaults) | categories |
| Activity log (who did what, with time) | activityLogs |
| Offers list | offers (the same docs customers use) |
| Review moderation (Published/Hidden/Flagged) | reviewModeration |
| Riders list / suspend | riders (cloud accounts); suspend is a real account switch |
| Notification history | pushBroadcasts (what was really queued/sent) |
| Deliveries | worked out live from orders (nothing stored twice) |

## Settings that really change the app
- Minimum order: checkout blocks orders below it
- Base delivery fee: used when a restaurant has no fee of its own; default for new restaurants
- Max delivery radius: used when a restaurant/city has no radius of its own
- Default commission %: used for new restaurants and approved applications
- Maintenance mode, contact details, logo: as before

## Saved but not yet enforced anywhere (needs more work)
tax %, per-km fee, peak surcharge, rider base/per-km pay, order acceptance timeout, auto-assign riders,
cancellation window, 2FA / session timeout / password expiry / login attempts, SMS sending, bKash/Nagad.

---
# Batch 1: restaurant portal (reviews, notifications, settings, password)

## New / changed Firestore collections (publish firestore.rules again!)
- `restaurantReviews/{orderId}`: customer -> restaurant review (1 per order, own order only). Restaurant can only add a `reply`; admin/staff can only change `status` (Published / Hidden / Flagged). Hidden reviews disappear from the portal.
- `partnerState/{restaurantId}`: notification read marks + notification preference (same on every device).
- (the temporary `reviewModeration` idea was dropped: moderation is the `status` field on the review itself)

## What changed
- Customer app: after delivery, a new "How was the food from <restaurant>?" card (next to the rider card).
- Partner Reviews: real reviews + replies saved in Firestore (no more browser-only list).
- Admin Reviews: now shows the restaurant reviews (hide / flag / publish saved on the review).
- Partner Notifications: worked out from real data (new orders and cancellations of the last 7 days, payout decisions of the last 30 days). Only the read marks are stored. No more "Status updated" noise from your own clicks.
- Partner Settings: order-notification switch saved in Firestore; "Change password" really changes the Firebase password (re-checks the current one); removed the fake toggles (promo, announcements, auto-print "hardware demo").
- Partner Dashboard: "Today's sales" used to add ALL completed orders ever; now only today's.
- Removed the unused hard-coded 7-day analytics array (the Earnings page already uses real data).

---
# Batch 2: fake cards removed, new-order alarm for the Android restaurant app

## Fake content removed (public pages)
- Partner landing page: the fake "Royal Burger House 4.8 / Incoming Order Simulation #FD-1032" card -> neutral "What you get" panel
- Rider landing page: fake rider "Rafiqul Islam 4.9 (142 deliveries)" + fake delivery request card -> neutral panel; "Explore Demo Portal" button removed
- Offers page: "demo vouchers" footnote removed (the codes are real)
- Rider register: "Demo Account Creation" label; rider delivery screen: "Simulated Call / masked VoIP" text -> real "Call now" (phone dialer)

## New-order alarm (restaurant APK)
The in-app sound only rings while the app is open. New:
- `push-worker/order-alert.js`: pushes every NEW order to the restaurant's phones (high priority, loud channel `foodio_orders`) and rings again every 40 s (max 9 times) until the order is accepted / rejected / cancelled. Run it like the other workers: `pm2 start order-alert.js --name foodio-alert && pm2 save`
- `android-res/notif-res/raw/new_order.wav`: 14-second ding-dong alarm, copied into the APK by the existing GitHub Action
- Restaurant app creates the `foodio_orders` channel (sound = new_order) at login
- Needs: rebuild the restaurant APK once + start the new worker on the VPS (same serviceAccountKey.json)

## Busy mode
Already existed: the status button (top bar of the portal) -> "Closed for 30 min / 1 hour / 2 hours". It is published to Firestore, the customer site shows the restaurant closed, and it reopens by itself.

---
# Batch 3: delivery-request alarm for the Android rider app

- `push-worker/dispatch-alert.js` (new worker): pushes every open delivery request (`dispatch` collection) to the riders who are allowed to see it:
  online (heartbeat < 3 min), account Active, not on a delivery, and inside the current radius of the restaurant pin
  (2 km -> 4 km after 2 min -> 6 km after 4 min -> every online rider after 6 min; no pin = every free online rider). Same rule as the app.
  Loud channel `foodio_dispatch`, rising chime, high priority. Each rider is rung at most 3 times per order (every 30 s). The ringing stops for everybody the moment one rider takes the order.
- `android-res/notif-res/raw/new_request.wav`: 10-second rising chime (different from the restaurant's ding-dong)
- Rider app creates the `foodio_dispatch` channel at login (src/services/pushNotifications.ts)
- Start it: `pm2 start dispatch-alert.js --name foodio-dispatch && pm2 save` (same serviceAccountKey.json), then rebuild the rider APK once.
- Server-side collection `dispatchAlerts` (ring counters) is written only by the worker (default-deny rules already block the apps).

---
# Batch 4: order status push for the customer app

- `push-worker/order-status-push.js` (new worker): customer's phone gets a push when the order is accepted, a rider is assigned, food is on the way,
  the rider has arrived, delivered, or cancelled (with reason). Once per step, never backwards, one notification per order (replaced as it moves on).
- No APK rebuild needed (uses the existing `foodio_default` channel). Start: `pm2 start order-status-push.js --name foodio-status && pm2 save`
- Server-side collection `orderPushState` (counters) is written only by the worker (default-deny rules already block the apps).
- Tapping the push opens `/account/orders/<id>/track` (or `/account/orders/<id>` after delivered / cancelled).

---
# Batch 5: real restaurant ratings (no more fake 5.0)

Problem: every restaurant showed a hard-coded 5.0 (new restaurants even "5.0 (1)"), and every dish showed "★ 5.0".
- Ratings now come ONLY from the customers' reviews: `push-worker/rating-sync.js` averages the published reviews and writes the public collection
  `restaurantRatings/{restaurantId}` (rules: everyone reads, nobody writes from an app). Start it: `pm2 start rating-sync.js --name foodio-rating && pm2 save`
- Customer site / app: card, restaurant page and modal show "4.6 (23)", or "New" / "No reviews yet" when there are none. The stored rating on the restaurant document is ignored.
- New restaurants start with rating 0 / 0 reviews (was 5.0 / 1 review).
- Dish-level "★ 5.0" removed from menu cards and the quick-view (there is no real dish rating data).
- Publish firestore.rules again (new collection `restaurantRatings`).

---
# Batch 6: order accept timeout

- `push-worker/order-timeout.js` (new worker): an order the restaurant did not accept / reject within "Order acceptance timeout" (Admin -> Settings -> Orders, default 5 min)
  is cancelled automatically: cancelReason "The restaurant did not respond in time", autoCancelled = true, online-paid orders get refundDue = true,
  a used promo code is given back to the customer. The customer's "Order cancelled" push comes from order-status-push.js.
- The wait is counted from when the server first sees the order (not the customer's phone clock). Orders older than 2 h are never touched.
- Admin dashboard: red "Needs your attention" box with orders auto-cancelled in the last 24 h and online-paid cancelled orders still waiting for a refund.
- Start: `pm2 start order-timeout.js --name foodio-timeout && pm2 save` (same serviceAccountKey.json). No rules change, no APK rebuild.
