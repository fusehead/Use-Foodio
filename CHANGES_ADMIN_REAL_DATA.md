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

---
# Batch 7: opening hours now really open / close the restaurant

Problem: the weekly schedule on the Hours page was only saved on that phone/browser. It was never published, and nothing used it: customers
saw a restaurant "Open" at 3 a.m. unless the owner pressed the status button.

- Hours page: times are now real time pickers (no more typing "10:00 AM" by hand), checked before saving (no empty times, opening = closing is refused),
  shows "Right now: inside / outside your opening hours". Save = published to Firestore (`restaurants/{id}.weeklyHours` + the text `openingHours`).
- Customer site / app: a restaurant that is switched Open but is outside its schedule shows "Opens today at 10:00 AM" / "Closed · Opens tomorrow at ..." and
  checkout is blocked (same block as a closed restaurant). It opens again by itself (screens refresh every 30 s, no reload).
- Rules of the game: Bangladesh time (Asia/Dhaka); split shifts work; a slot like 06:00 PM - 02:00 AM runs past midnight; a day switched off = closed all day;
  a restaurant WITHOUT a published schedule behaves as before (open whenever its status says Open).
- The status button still wins in one direction: if the owner switches Closed (or pauses 30 min / 1 h / 2 h) it stays closed even inside the hours.
  Partner portal shows "Outside your opening hours: customers see Closed. Opens ..." when the owner is switched Open but outside the schedule.
- Internal: the "closed by schedule" value is worked out on each device and is NEVER written back to Firestore (so it can not turn into a manual close).
- Tests run for: 09:59 / 10:00 / 22:29 / 22:30, an overnight slot, a closed Friday, empty schedule, time parsing.
- Limit: the check is in the app (customer site / app). A person who bypasses the app can still write an order straight to Firestore; the rules can not read the schedule.
- Existing restaurants have no published schedule yet: the owner opens Hours and presses "Save Hours" once.

---
# Batch 8: restaurant menu / categories / orders are no longer kept in the browser (and now reach the customers)

BIG FINDING: in the restaurant portal, adding / editing / deleting a dish, changing a price, a sale price, switching a dish "Sold Out", and changing
categories were ONLY saved in that browser (localStorage). They were never published, so customers never saw them. Only the admin's menu tools published.

- Menu + categories now live in the restaurant record in Firestore (`restaurants/{id}.menu` and `.categories`): the same record the customer site reads.
  Every change in the portal is published at once; every phone / tablet of the restaurant loads the same menu (no more stale copy).
- Orders are not cached in the browser any more (they already arrived live from Firestore); the old browser copies (`foodio_partner_menu`, `foodio_partner_categories`,
  `foodio_partner_orders`) are gone.
- Sold out (new): a dish switched "Sold Out" shows "Sold out" on the customer site, can not be added to the cart, and is removed from a cart at checkout if it
  was added a moment before.
- Sale price (new): `discountPrice` in the portal = the price customers pay; the regular price shows crossed out.
- Preparation time per dish is saved with the dish.
- Fields the portal does not edit (sizes, veg / non-veg, spicy ...) are kept when the restaurant saves a dish.
- Add-dish page: category list loads from the cloud (no fake "Burgers" default).
- Not changed: the restaurant profile cache (`foodio_partner_restaurant`) stays because it still holds Delivery Settings (not published yet).
- Limit: two devices editing the menu at the exact same moment: the last save wins (the menu is saved as one list).

---
# Batch 9: restaurant Delivery Settings are now published

Problem: on the "Delivery & Order Fulfillment" page only the radius reached the customers. Minimum order, prep time, delivery on/off and the rider
note stayed in the browser, and the form showed defaults again on another phone. Also `Number(minOrder) || 150` turned a minimum of 0 into 150.

- Saved to the restaurant record in Firestore: `minimumOrder`, `deliveryRadiusKm`, `deliveryAvailable`, `prepTimeMinutes`, `riderNotes`.
- The form loads the saved values from the cloud (any phone / tablet shows the same values).
- Minimum order is enforced at checkout: the HIGHER of the platform minimum (Admin -> Settings) and the restaurant's own minimum. Message names the amount to add.
- Delivery OFF: the restaurant shows "Not delivering right now" and can not take orders (menu can still be looked at).
- Prep time -> customer estimate: `deliveryTimeMinutes = prep + 15`, text "prep+10 - prep+20 min" (e.g. prep 20 -> "30-40 min").
- Rider note (packaging / pick-up) is shown to the rider on the delivery screen ("Note from the restaurant").
- Validation: prep 5-120 min, minimum 0-5000, radius 1-50 km; 0 is accepted as a minimum order.
- Note: restaurants created before this keep the minimum the admin typed when creating them (default 120 in older versions); it now really applies at checkout.

---
# Batch 10: order history date filter + customer call / chat

## Restaurant portal -> Orders
- Date filter: All time / Today / Yesterday / Last 7 days / Last 30 days / Pick dates (from - to). Works together with the status tabs, search and payment filter.
  Shows how many orders are listed and the completed sales of that list. Orders without a recorded time (very old / cached) can not be placed on a day: they are hidden while a date
  filter is on, and a note says how many.
- "Download CSV": exactly the orders listed (order, date, time, customer name, area, items, amounts, payment, status, cancel reason). Customer phone and address are NOT exported.

## Customer <-> restaurant chat (new)
- Restaurant portal, order details: "Call customer" (phone dialer) and "Chat" (unread badge, quick replies like "Sorry, one item is finished. Can we replace it?").
  (The label "Phone (Masked)" was wrong: the number was never masked, now it says "Phone".)
- Customer tracking page: "Message <restaurant>" card + chat panel. Open while the order is active (placed -> delivered / completed / cancelled), then it closes.
- Thread = `orders/{id}/restaurantChat`. Rules: only that order's customer and an ACTIVE partner of that order's restaurant can read / write; messages can not be edited; admin / staff can read (support).
- `push-worker/chat-push.js` (new worker): pushes a chat message to the other person's phone when their app is closed (customer <-> restaurant AND customer <-> rider).
  First run needs two collection-group indexes (the worker prints the links). Start: `pm2 start chat-push.js --name foodio-chat && pm2 save`
- Publish firestore.rules again.

---
# Batch 11: Payments page (cancelled orders were counted)

Found from the admin screenshot: a cancelled order was listed in Admin -> Payments as "Pending" and was added to "Gross Volume" and "Pending COD".
- Payment status is now worked out where the order is read (`docToAdminOrder`), so Orders, Order details and Payments all agree:
  cash-on-delivery order delivered = **Paid** (cash collected), cancelled = **Cancelled** (no money moved, new grey badge + filter), anything in progress = **Pending**.
  (Before, nothing ever marked a delivered COD order as Paid, so it stayed "Pending" forever.)
- Payments totals leave cancelled orders out: Gross Volume = all orders except cancelled, Settled & Paid = delivered COD, Pending COD = orders not delivered yet.
  The header shows "Orders: N · M cancelled".
- Payment ids are now `PAY-<order number>` (they used to be 1000 + position in the list, so every id shifted when a new order arrived).
- Removed the invented "TXN-BK-88290..." transaction ids (there is no online gateway yet, so there is no real transaction id).
- "Refund" button only for online payments (a delivered cash order can not be refunded from here). Online-paid cancelled orders (when the gateway exists) show "Refund due".
- Settlements, Platform Revenue, Dashboard and Customers pages already counted only completed (delivered) orders, so cancelled orders never reached them.
- Not tracked yet: the cash riders collect on COD orders and must hand over to Foodio (no "cash with rider" ledger).

---
# Batch 12: old restaurants can no longer come back + Test Data Cleanup tool

## Old browser copies can't re-create restaurants
`restaurantStorage.ts` used to upload the restaurants a browser remembered whenever Firestore returned an empty list. An old browser (test / deleted restaurants) could
bring them back. Removed: restaurants are only created from the admin panel now.

## Admin -> Test Data Cleanup (Super Admin only, `/admin/data-cleanup`)
Removes old TEST orders and everything hanging on them, so Settlements / Platform Revenue / Payments / Dashboard start clean before launch.
1. Choose "orders created BEFORE" date + time, and which orders (all, or only cancelled / unfinished and keep delivered ones). Optional: give promo codes back (on), delete payout requests (off).
2. "Check what would be deleted": counts and a list (nothing is deleted).
3. "Download backup (required)": a JSON file with every order that would go. The Delete button stays locked until it is downloaded.
4. Type `DELETE <number>` to confirm, then "Delete permanently". The result is written to the Activity Log.
- Deleted with an order: its chat messages (both threads), rider earning, rider review, restaurant review, dispatch card, and (optional) the promo use (counter -1).
- Orders go LAST, so if something fails half way the orders are still listed and the tool can be run again.
- Never touched: restaurants, riders, customers, staff, menus, offers, commission rates, settings. Orders from the last hour are always kept.
- Server-side counters (`orderAlerts`, `orderPushState`, `dispatchAlerts`) are left; they are harmless.
- No rules change needed (the admin could already delete these).

---
# Batch 13: Rider Cash (cash-on-delivery money riders hold)

Problem: on a cash-on-delivery order the RIDER collects the customer's money, but nothing tracked how much each rider holds or hands back to Foodio.

## Admin -> Finance -> Rider Cash (`/admin/rider-cash`, Super Admin / Finance / Operations)
- Per rider: COD trips, **Collected** (total of his delivered cash-on-delivery orders, counted from the orders, nothing typed), **Handed over** (recorded by staff), **Cash in hand** (= collected - handed over), and **Oldest cash** (how long the oldest un-handed-over money has been with him: handovers are matched to the oldest orders first).
- Top cards: cash with riders now, total collected, total handed over, longest unsettled.
- "Record handover": amount (can not exceed what he holds), method (Cash at office / bKash / Nagad / Rocket / Bank transfer / Other), transaction reference (required for mobile money / bank), note. Saved with the staff member's name and written to the Activity Log.
- Handover history. A saved handover can not be edited; only the Super Admin can delete a wrong one (also logged).
- Cancelled orders collect nothing and are never counted.

## Rider app -> Earnings
- New card "Cash you hold for Foodio": collected / handed over / still with you + his latest handovers (live). Hidden until he has collected cash.

## Database
- New collection `cashHandovers` (rules: only admin / finance / operations staff can create; the rider can read his own; no edits; admin can delete). Publish firestore.rules again.
- Test Data Cleanup has a new optional box to delete test handover records.

## Not part of this
- The rider's EARNING (delivery pay) is not netted against the cash he holds: both are shown separately (Settlements = what Foodio owes him, Rider Cash = what he owes Foodio). If you let riders keep their pay out of the cash, record the net amount received.

---
# Batch 14: Refund now really records a refund

Problem: "Refund" in Admin -> Payments only CANCELLED the order. It never marked the payment as refunded, so the status did not change and "Total Refunds" stayed 0.
(And since Batch 11 the button was hidden for cash-on-delivery orders.)

- "Refund" button shows on every **Paid** line (delivered cash-on-delivery too: a customer complaint is refunded by hand).
- Dialog: amount (full or partial, never above the order total), reason (wrong item / quality / late / ...), how the money was returned (Cash / bKash / Nagad / Rocket / Bank / Credit on next order) and the transaction reference (required for mobile money / bank).
- Saved on the order in Firestore: `paymentStatus = Refunded`, `refundAmount`, `refundMethod`, `refundReason`, `refundReference`, `refundedAt`, `refundedBy`. The order is NOT cancelled (a delivered order stays delivered). Also written to the Activity Log. A refunded order can not be refunded twice.
- Payments: status "Refunded" with "৳X via method", "Total Refunds" = the refunded amounts. Order details page shows the refund (amount, method, reason, who, when). Orders list badge = Refunded.
- This only RECORDS a refund: no payment gateway is connected, so send the money yourself first, then confirm.
- Refunds are NOT subtracted from restaurant settlements, rider pay or Platform Revenue (who bears the cost is your decision). Say so and I can add "refund borne by restaurant / Foodio".
- No rules change needed (admin / staff can already update orders).

---
# Batch 15: mobile-number login (SMS code). ONE MOBILE NUMBER = ONE ACCOUNT

Problem: the number typed at sign-up was never verified (anybody could use anybody's number), and the `phones` lock could be written by any signed-in user.

## How it works now
- Customer site / app: ONE screen "Log in or sign up": mobile number -> 6-digit SMS code -> (new number only) his name -> in. **Google sign-in stays** (see below). E-mail/password sign-up is gone from the screen; `/register` now redirects to `/login`.
- `push-worker/otp-api.js` (new server, pm2 name `foodio-otp`, 127.0.0.1:3100, nginx forwards `/api/otp/`): sends and checks the codes, then gives the app a login token.
  - Code: 6 digits, valid 5 minutes, works once, stored only as a hash. 5 wrong tries lock it. A new code only every 60 s and 5 per hour per number; per-IP limits; a daily SMS cap (3000, `OTP_DAILY_CAP`) protects your SMS bill.
  - The number is locked to its account in `phones/{01XXXXXXXXX}` AND on the Firebase Auth user (its phone number is unique there). A number that already has an account logs into THAT account; it can never get a second one.
  - The login token carries the verified number (claim `phone`).
- SMS gateway = Admin -> Integrations -> SMS (Greenweb / BulkSMSBD / SSL Wireless / AlphaSMS / custom). Switch it ACTIVE. Test it from the VPS: `node otp-api.js --test 01XXXXXXXXX`.
  (The provider requests follow each provider's public API as I know it; the first test SMS confirms them. If one is refused, send me the gateway's error line.)
- Rules: `phones` can no longer be read or written from an app. A customer ORDER can only be created by an account whose login token has the verified `phone` claim (so nobody can skip the SMS step by calling Firebase directly).
- Profile page: the login number is read-only; e-mail is optional.

## Things to know
- Existing test customers (e-mail / Google) can not place orders until they log in with their number (a number already linked to an old account logs into it). Pre-launch: simplest is to let everybody sign up again and delete the old test customers.
- Needs: nginx `location /api/otp/` (in deploy/nginx-foodio.conf), `pm2 start ecosystem.config.cjs --only foodio-otp`, publish firestore.rules, rebuild the customer APK. Node 18+ on the VPS (it uses the built-in fetch).
- It stops one number from having two accounts; it can not stop someone buying another SIM.


## Batch 15b: Google login stays, but the number must be verified before the first order
- Login screen: "Continue with Google" is back under the mobile-number box.
- A Google account has no verified number yet. When it presses **Place Order** a window opens: "Verify your mobile number" -> number -> SMS code. When the code is right the order is placed at once (he does not press the button again). Checkout also shows a note beforehand. Profile page: "Not verified yet - Verify now".
- The number is then locked to that Google account (one number = one account). If the number already belongs to ANOTHER account, he is told "This number already has a Foodio account. Log in with your mobile number to use it, or enter a different number." (Merging two accounts is not built.)
- Server: `POST /api/otp/send-link` and `/api/otp/link` (need the person's Firebase login in the `Authorization` header). The verified number is saved on his login (claim `phone`), so the database rules allow the order; nobody can fake it from the app.
- A number saved earlier but never verified (old sign-up) does not count as taken: whoever proves the number now gets it.
- Also: the profile's made-up default birthday (15 May 1998) is gone.
