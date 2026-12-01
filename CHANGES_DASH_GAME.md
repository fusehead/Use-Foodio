# Foodio: weekly 10-second Dash game

Copy these files over the same paths in your project (full files). Type-checked with tsc (no new errors; the 2 old
`CheckoutPage.tsx` `note` errors are unchanged). The Firestore rules were NOT run in the emulator: test them (below).

## How it works
- Home screen popup (website + customer APK), only for a signed-in customer: tap 5 times in 10 seconds.
- ONE play per customer per week (week = Monday 00:00 to Sunday 23:59, Bangladesh time). A loss also uses the week's play;
  the customer tries again next Monday. Closing the popup before pressing Start costs nothing.
- Weekly limit: the first N players each week (default 100). After that the game is "full" until Monday.
- Win = a personal promo code `DASH-XXXXXX`, one use, valid for X days (admin sets X).
- Admin -> Offers & Promos -> "Weekly Dash Game" card: ON/OFF, prize type (% / ৳ / free delivery), amount, max discount,
  minimum order, players per week, days the code stays valid. Also shows this week's players, winners, codes used.
- Customers see their unused code (and a "Play this week's game" button) at the top of the Offers screens.

## Everything is in the database
- `settings/dashGame`        the admin settings
- `dashPlays/{uid}_{week}`   one doc per customer per week (this is the one-play-per-week guard)
- `dashStats/{week}`         { players } counter for the weekly limit
- `dashRewards/{CODE}`       the won code (owner uid, prize snapshot, expiry)

## Promo / offer match (how the reward uses the normal promo system)
`promos.findPromo()` now also finds `DASH-` codes (only for the customer who won it). After that the SAME code path runs
as for every other promo: `validatePromo` (dates, min order), `isPromoExhausted`, `hasUsedPromo`, `claimPromo`
(`promoUsage/{uid}_{CODE}` + `promoStats`), `promoDiscount` (percent with max cap, fixed, free delivery), and
`releasePromo` if the order fails. Each win has its own code, so "one use per customer per code" gives one use per win.
The reward is `listed:false`, so it never appears on other customers' Offers screens. Checked with a script: min order,
cap, fixed amount, free delivery, expiry, code format, week boundaries (Monday 00:00 Bangladesh time).

## You must do
1. Publish `firestore.rules` (new: dashPlays, dashStats, dashRewards + validation for settings/dashGame).
2. Rebuild the website and the APKs.
3. Admin (main admin account) -> Offers & Promos -> Weekly Dash Game -> set the prize -> tick "Game is running" -> Save.
   It is OFF until you do this.

## Test list
- Rules Playground / emulator: second play in the same week is denied; play #101 in a week is denied; a won reward with a
  different discount than the settings is denied; reading another customer's `dashRewards` doc is denied.
- Play as customer A: win, copy code, order with it (discount correct), try the code again (already used).
- Customer B types A's code: "Invalid coupon code".
- Lose once: popup does not come back until Monday; Offers screen shows "Next game: Monday ...".

## Known limits
- The tap game runs in the app, so a technical person could fake a win. The rules only accept a win 1.5 to 30 seconds after
  the server start time, the prize must equal the admin settings, and caps apply (one play per customer per week, N players
  per week), so the worst case is N discounts per week. Cash-value prizes need a server check (Cloud Function) later.
- Only the main admin account can save the game settings (same as site settings). Staff accounts are refused by the rules.
- "100 players" means 100 customers who PLAY per week, not 100 winners.
- If a customer's phone clock is wrong (hours off) near Monday 00:00, starting the game can fail until the clock is fixed.
