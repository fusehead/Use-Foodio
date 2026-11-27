# Platform Revenue update

## Formula (one place: src/services/ledger.ts)
Per COMPLETED order:
- commission        = subtotal x restaurant commission %
- restaurantPayable = subtotal - commission   (a promo never reduces this)
- promoCost         = discount                (every promo is paid by Foodio; FREEDEL discount = delivery fee)
- net commission    = commission - promoCost  (can be negative)

Dashboard, Reports, Settlements, Payout Requests, Platform Revenue and the restaurant's Earnings page all use it.

## New
- Admin -> Platform Revenue: commission, promo cost, net commission, day-wise, promo-code-wise, restaurant-wise,
  delivery margin, and the commission % editor per restaurant.
- Firestore `commissionRates/{restaurantId}` = { rate }. Admin-only write; admin + that restaurant's partner can read.

## Deploy
1. Publish the new firestore.rules (Firebase Console -> Firestore -> Rules), otherwise commissionRates is blocked.
2. Open Admin -> Platform Revenue once while signed in as admin: existing restaurants' commission % is copied to the cloud.
3. Check each restaurant's % in the "By restaurant" table and Save if it should not be 15.

## Behaviour changes
- Dashboard / Reports money now counts COMPLETED orders only (before: every non-cancelled order).
- Restaurant portal reads the % from commissionRates (before: always 15%).
- Orders now save `promoCode` (older orders show as "code not recorded").
- Changing a restaurant's % recalculates its earlier orders too (the % is not stored per order).
