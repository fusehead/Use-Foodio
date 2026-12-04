# Foodio: customer order safety (copy every file over the same path, then publish firestore.rules)

Files: firestore.rules, src/pages/CheckoutPage.tsx, src/services/api.ts (CheckoutPage also has "Cash on Delivery only" from the previous round).
Syntax-checked only (rules brackets balanced, TS files parse). NOT run in the Rules Playground or on a phone: test with the list below.

## firestore.rules (orders)
- A customer can no longer UPDATE an order after placing it (the customer app never does this).
  Before, a customer could change status / restaurantStatus / deliveryStatus / riderId / payment fields of their own order.
  Restaurant partner (own restaurant), the rider who took it, and admin / staff are unchanged.
- A NEW order from a customer must start fresh: status PENDING, restaurantStatus new, deliveryStatus NONE, no rider / riderLocation /
  completedAt, paymentMethod cod, paymentStatus Pending.
- When an online payment gateway is added later, relax paymentMethod / paymentStatus in `isFreshCustomerOrder`.

## CheckoutPage.tsx / api.ts
- No more fallback restaurant "narsingdi-burger-house": if the cart has no restaurant, the order is stopped with a message.
- No more fallback area "Dhaka": default area = selected city, else the first launch city; an order with no area is stopped.
- Removed demo defaults in the checkout form: name "Ahnaf Mahir" and phone "01712345678" (fields now start empty if the account has none).

## Not changed (on purpose)
- `total` is still calculated in the app (needs a Cloud Function / server check, separate job).
- Restaurant partner can still edit more fields of an order than needed (separate pass).
- orderSync.ts display fallbacks `|| 'Dhaka'` (rider / restaurant screens) are untouched.

## Test list
- Customer places a normal COD order: succeeds, restaurant app shows it.
- Rules Playground: customer UPDATE on own order -> denied. Customer CREATE with status DELIVERED, or with riderId, or paymentMethod online -> denied.
- Restaurant accept / prepare / ready, rider take / deliver: still work.
- Checkout with an account that has no phone: phone field is empty (not 01712345678).
