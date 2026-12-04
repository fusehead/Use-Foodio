# Foodio: order total check (cumulative with CHANGES_CUSTOMER_ORDER_SAFETY.md - copy every file over the same path)

Checked: full `tsc --noEmit` = only the 3 old errors (CheckoutPage `note` x2, AdminStaffPage). The order-guard logic was tested with a fake
database (4 honest orders pass, 12 tampered / wrong orders are flagged). NOT run against the real Firebase, not run on a phone,
rules not run in the Rules Playground: please use the test list below.

## Three layers
1. **Customer app (no more stale prices).** `CartContext.syncCartWithMenu()` refreshes dish / size prices and the delivery fee from the
   restaurant's CURRENT menu and removes dishes that are gone. Checkout runs it on open, whenever restaurants update, and once more
   when "Place Order" is pressed (if something changed: amber notice / message, coupon reset, customer confirms the new total).
   This also fixes "Order again", which used to bring the OLD prices and the old delivery fee.
2. **firestore.rules (blocks nonsense immediately).** A new customer order must add up: total = subtotal + deliveryFee - discount,
   nothing negative, 1-60 items, delivery fee = the restaurant's own fee, and a discount needs a promo code this customer really claimed
   for THIS order (promoUsage/<uid>_<CODE> with orderRef = order id). Customers cannot write the priceCheck fields.
   Rules cannot loop over the items, so they cannot compare each dish with the menu: that is layer 3.
3. **push-worker/order-guard.js (real price check, runs on your server).** Re-checks every new order: each dish / size price vs the
   restaurant menu, delivery fee, discount vs the promo (offers, Dash reward, built-in codes), quantities, payment (cod only), total.
   Writes `priceCheck: ok | mismatch` + `priceCheckNote` on the order. Mismatch = amber alert on every admin page
   (`PriceMismatchAlert`, button "Reviewed"). It only FLAGS by default; `AUTO_CANCEL_ON_MISMATCH=true` also cancels.

New files: services/priceCheck.ts, components/admin/PriceMismatchAlert.tsx, push-worker/order-guard.js.
Changed: firestore.rules, context/CartContext.tsx, pages/CheckoutPage.tsx, components/admin/AdminLayout.tsx,
push-worker/package.json + README.md (api.ts is the same as in the previous zip).

## You must do
- Publish the new `firestore.rules`, rebuild the website + customer APK.
- On the server run the guard next to the push worker: `cd push-worker && node order-guard.js` (pm2: `pm2 start order-guard.js --name foodio-guard`).
  Without it orders still work, they are just not price-checked. (Same `serviceAccountKey.json` as worker.js.)

## Test list
- Normal COD order (no coupon, and with a coupon): placed, restaurant sees it, guard log says `ok`, no admin alert.
- Restaurant changes a dish price / delivery fee, customer opens checkout with the old cart: amber notice, new total shown, order goes with the new price.
- "Order again" on an old order: prices are the current ones.
- Rules Playground, customer CREATE: total that does not add up -> denied; discount without a claimed code -> denied;
  delivery fee different from the restaurant's -> denied.
- Fake a cheap order (change a price in the browser dev tools): rules may accept it (sums add up), guard marks `mismatch`, admin alert appears.

## Known limits
- Nothing cancels a tampered order by default: staff decide (or turn on AUTO_CANCEL_ON_MISMATCH). The restaurant can see the order
  for a few seconds before the guard flags it.
- A customer who claimed a coupon for an auto-cancelled order does not get the coupon back (admin can delete the promoUsage doc).
- Restaurant partner can still change more order fields than needed (separate pass). A real Cloud Function would be cleaner than
  rules + worker, but needs the Firebase Blaze plan.
