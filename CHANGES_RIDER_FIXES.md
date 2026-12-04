# Foodio: rider app / portal fixes (1-13 + admin alert)  — cumulative, copy every file in this zip over the same path in your project

Type-checked with tsc: no new errors (the 3 old ones in CheckoutPage.tsx / AdminStaffPage.tsx are unchanged).
Not run on a phone or against the real Firestore: please test with the list at the bottom.

## Round 1 (1-4)
1. Live GPS during a trip now runs in RiderContext, so the customer's tracking map keeps moving when the rider opens another screen.
2. Logout / switching rider clears the previous rider's trip, history, notifications and profile from the device. Logout is blocked
   during an active delivery (`riderLogout()` returns true/false). Unsent earnings are kept on purpose.
3. A rider who cancels an accepted order is not called for the same order again.
4. If accepting fails (another rider was faster / no internet / permission error) the rider's screen goes back to normal.

## Round 2 (5-10)
5. **Order nobody takes no longer gets stuck.** The call to riders widens with the waiting time: 2 km -> 4 km after 2 min -> 6 km after
   4 min -> every rider in the city after 6 min (`DISPATCH_WIDENING` in `services/dispatch.ts`, change the numbers there).
   New order field `requestedAt` (written when the restaurant accepts, or when a rider releases the order; a released order starts at
   the 4 km step). The rider app re-checks every 15 s. Older orders without `requestedAt` use `updatedAt`.
6. **GPS warning** (`components/rider/GpsStatusNotice.tsx`) on Dashboard and Available Deliveries: location blocked, not supported,
   still finding the location, or signal lost.
7. Removed the old `foodio_orders` localStorage sync from RiderContext (it only wrote into the rider's own phone).
   PartnerContext still has the same old sync for the restaurant side: not touched.
8. **Dhaka / demo leftovers removed:** profile defaults (phone, email, address, area, service area, emergency contact) are empty;
   `serviceArea` now really comes from the rider's account (before, the Profile page always showed "Dhaka" because the code wrote an
   unused field `assignedAreas`); the application form no longer starts with "Dhaka" pre-selected (that area was not even
   selectable, so a rider could submit without choosing one) and no fake date of birth; old saved drafts are cleaned on load;
   default city in the register form / website rider form is the first launch city; Dashboard shows "<area> Fleet".
9. **Rider applications now really reach the admin.** Before, both the portal form (/rider/apply) and the website form only made up a
   reference number; nothing was saved, and the admin list lived in the admin's own browser. Now:
   - new collection `riderApplications` (Firestore), service `services/riderApplications.ts`;
   - **new rule block in `firestore.rules`** (anyone can create a "Pending" application, only admin/staff can read, approve, reject);
   - AdminContext loads the list from Firestore after admin/staff sign-in; Approve / Reject are saved to Firestore;
   - on approval the rider's emergency contact comes from the application (was a fake "Family Contact");
   - both forms show an error if sending fails instead of pretending it worked.
10. **alert() pop-ups replaced** by a small message at the top of the rider screens (`RiderToast`); notifications show a real
    time ("5 min ago") instead of "Just now" forever, and only the newest 50 are kept.

## Round 3 (11-13)
11. **No more shared default passwords.** `rider123` (Add Rider, Set password) and `restaurant123` (Add Restaurant, merchant
    password) are gone: the forms start with a random password and have a "Generate a new random password" button
    (`services/randomPassword.ts`, also used when an application is approved). Riders / restaurants that were ALREADY created with
    `rider123` / `restaurant123` still have it: reset their password from the admin panel.
    (Also removed the leftover Dhaka defaults in Add Rider.)
12. **A rider can no longer edit an order freely.** In `firestore.rules` the rider may now only:
    (a) TAKE an order that is still waiting for a rider (only the assignment fields, with their own rider id), and
    (b) on THEIR OWN order, move the delivery steps forward, share GPS, or release it (allowed fields and values are listed in the
    rule; they can never give the order to another rider, and total / customer / restaurant can never change).
13. **Riders no longer see the customer's name, phone or exact address before taking an order.**
    - New collection `dispatch/{orderId}` = the "job card" riders see: restaurant, pickup pin, items, money, distance, customer AREA
      and a drop-off pin rounded to ~100 m. The restaurant creates it when it accepts the order (same atomic write as the order).
    - Riders can NOT read an order until they take it; the customer's name, phone, exact address and instructions appear on the
      rider's screen right after the take-over succeeds (the app then listens to the order).
    - Taking an order is now one atomic write (order + job card), accepted by the rules only while the order is still waiting.
      Releasing reopens the job card.
    - The request card shows "Exact address and phone are shown after you accept"; "Call Customer" appears only after taking it.

## Round 4: admin alert for orders nobody takes
- When an order the restaurant accepted has waited for a rider for 5+ minutes (by then the call has already widened to the whole
  city), every admin page shows a red banner (order number as a link, restaurant, area, amount, minutes waiting) and beeps every
  30 s while at least one such order exists. Staff can then phone riders / the restaurant / the customer.
- It reads the riders' job cards (`dispatch`, open = true), so it needs the same rules and apps as item 13. The number of minutes is
  `ADMIN_ALERT_AFTER_MIN` in `services/dispatch.ts`. Sound can be silenced with the admin sound setting key `foodio_sound_admin = off`
  (no switch in the UI yet). The browser needs one tap on the page before it may play sound (a small "Tap to turn on" bar appears).
- New files: `components/admin/StuckOrdersAlert.tsx`; changed: `AdminContext.tsx`, `AdminLayout.tsx`, `dispatch.ts`, `alertSound.ts`.

## You must do
- **Publish the new `firestore.rules`** in Firebase (new `riderApplications` and `dispatch` blocks, stricter `orders` rules) AND
  rebuild the website + rider APK + restaurant app at the same time (the old apps do not know the job cards).
- Orders that are ALREADY waiting for a rider when you deploy have no job card, so riders will not see them: deploy when none is
  waiting, or let the restaurant press Accept again / tell the customer.
- Reset the password of any rider / restaurant that was created with `rider123` / `restaurant123`.

## Test list
- (11-13) Rider A and Rider B online: restaurant accepts an order. The card shows the restaurant, area and money but NO customer
  name/phone/address. Both press Accept at the same time: one gets it, the other sees "Order already taken".
  The winner now sees the customer's name, phone and address, the Call Customer button works, steps and GPS keep working,
  Delivered credits the earning. Cancel (release) puts the card back for others.
- (11) Add Rider / Add Restaurant show a random password; no `rider123` anywhere.
- Rider form on /rider/apply and the website "Become a rider" form: submit, then check the admin Rider Applications page; approve one
  (login is created) and reject another.
- Restaurant accepts an order, no rider within 2 km: after ~2 min a rider 3-4 km away gets the call; after ~6 min any rider in the city.
- Dashboard with location blocked shows the amber warning.
- Rider A's trip, then Rider B login on the same phone: no old data.

## Not done / things to know
- Anyone on the internet can create an application (that is how an application form works): spam is possible. Firebase App Check
  or a captcha would limit it.
- /rider/register and /rider/verify are old demo pages (not linked from anywhere except the forgot-password page; the verify page
  accepts any code and has a "fill demo code" button). Consider deleting those routes.
- The customer and restaurant side of the `orders` rule are unchanged (they can still edit more fields of their own order than they
  should, for example a customer could change `restaurantStatus`); only the rider side was tightened. Worth a separate pass.
- Job cards stay in `dispatch` after delivery (closed, `open=false`); they are small, an admin can delete old ones.
- The rules were checked for syntax only (brackets) and could not be run against Firebase here: use the Rules Playground or the
  test list below.
