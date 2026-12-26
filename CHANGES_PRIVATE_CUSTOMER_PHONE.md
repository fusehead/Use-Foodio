# Foodio: customer's phone number is now private (restaurants cannot read it, even with dev tools)

## How it works
The number is no longer saved on the order. It is saved in a separate document:
`orders/{orderId}/private/contact` = { phone, customerId, createdAt }

Who can read it (firestore.rules): admin / staff, the customer who placed the order, and the ACTIVE rider who TOOK the order.
The restaurant's account cannot read it. Restaurant and customer talk through the in-app chat (the Call button is gone).
The customer creates it in the same batch as the order. Nobody except admin / staff can change it later.
New customer orders that still contain `phone` (or `deliveryAddress.phone`) are rejected by the rules.

## Files (copy over the same paths)
- firestore.rules                       - order phone optional; new `private` rules; fresh orders must not carry a phone
- push-worker/pay-api.js                - online-payment orders: no phone on the order, private contact written in one batch
- push-worker/migrate-order-phones.js   - NEW, one-time: moves the number off OLD orders
- src/services/orderContact.ts          - NEW: fetchOrderPhone() and useOrderPhone()
- src/services/firebase.ts              - saveOrderToFirestore(): order + private contact in one batch
- src/services/orderSync.ts, src/context/PartnerContext.tsx, src/pages/partner/PartnerOrdersPage.tsx,
  src/pages/partner/PartnerOrderDetailsPage.tsx - restaurant app shows no number, no Call button
- src/context/RiderContext.tsx          - rider loads the number after taking the order
- src/pages/admin/AdminOrderDetailPage.tsx, AdminDeliveryDetailPage.tsx - admin loads the number on the detail page
- src/pages/account/OrderDetailsPage.tsx - customer sees own number from the private document
- src/services/adminStats.ts, src/context/AdminContext.tsx - customer order totals now match by account id (orders had no usable id before)
- src/services/dataCleanup.ts           - test-data cleanup also deletes the private contacts

## Deploy (order matters)
1. Publish firestore.rules AND upload the new website `dist` at the same time (new website + old rules = orders fail; old website + new rules = orders fail).
   A customer with an old cached page sees "could not send your order": a refresh fixes it.
2. `pm2 restart foodio-pay` (pay-api.js).
3. Rebuild and release ALL THREE APKs (customer, restaurant, rider).
   Old customer APK cannot place orders any more. Old rider APK shows no customer number. Old restaurant APK still shows numbers of old orders.
4. Old orders: `node migrate-order-phones.js` (dry run, counts only), then `node migrate-order-phones.js --run`.
   Until this is run, old orders still have the number on them.

## Test (not run against real Firestore, only syntax-checked. Please test before launch)
1. Customer: place a COD order. Firebase console: orders/{id} has NO `phone`; orders/{id}/private/contact has the number.
2. Customer: order details page still shows own number.
3. Restaurant login: no number anywhere; Chat works. (Optional: in dev tools try to read the private doc: must be denied.)
4. Rider: take the order: customer name appears, then the number a moment later, Call works. A different rider cannot read it.
5. Admin: order detail and delivery detail show the number; Customers page order counts are right.
6. Online payment (EPS test): order appears, private contact exists.

## Known gaps
- Admin Payments list shows no number for new orders (it is only on the order / delivery detail pages).
- The restaurant still sees the customer's name and address (you only asked for the number).
- Rules could not be run in the Firestore emulator here, only checked for balanced syntax.
