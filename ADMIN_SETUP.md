# Go-live security setup (do these 3 steps once)

The admin password is NOT stored anywhere in the code. It lives in Firebase Authentication.

## 1. Create the admin account (do this FIRST)
Firebase Console -> project `foodio-app-28dd2` -> Authentication
- Sign-in method: make sure **Email/Password** is enabled.
- Users -> **Add user**
  - Email: `ahnaf.mahir@usefoodio.com`
  - Password: your admin password
Do this before publishing the rules/site. If this email is not registered yet, someone else could register it.

## 2. Publish the security rules
Firebase Console -> Firestore Database -> Rules -> paste the contents of `firestore.rules` -> **Publish**
(or: `firebase deploy --only firestore:rules`)

## 3. Authorized domains
Authentication -> Settings -> Authorized domains: add your live website domain.

## Using it
- Open `/admin/login`, sign in with the admin email + password.
- Admin Panel -> Settings -> **Website Logo** -> Choose logo -> Save & publish. The site updates instantly.

## Partner & Rider accounts (now in Firebase)

Partner (restaurant) and Rider logins are **Firebase Authentication users** with a profile in Firestore
(`merchants/{uid}`, `riders/{uid}`) and a login lookup (`portalLogins/{key}`). Passwords are no longer kept in the
browser and can not be read by anyone, including the admin.

- **Publish the new `firestore.rules`** (step 2 above) BEFORE using the new build, otherwise creating/signing in
  partner & rider accounts is denied.
- Admin creates a partner login when adding a restaurant (password field) or from Restaurants -> Credentials.
- Admin creates a rider login from Riders -> Add Rider, or by approving a rider application (initial password `rider123`:
  change it from Riders -> Set password).
- **Set new password** = rotation: a new internal login (`...-v2@partner.usefoodio.com`) is created and the profile moves
  to it; the old Auth user stays behind with no profile (useless) and can be deleted in Firebase Console -> Authentication.
- Internal sign-in e-mails look like `m-<restaurantId>-v1@partner.usefoodio.com` / `r-<riderId>-v1@rider.usefoodio.com`.
  Owners never type them: they sign in with Restaurant ID, phone number or login ID.
- First time the admin signs in with this build, accounts that were created in that browser by the OLD system are copied to
  Firebase automatically (old password becomes the starting password; it must be 6+ characters), then the old plain-text
  passwords are erased from that browser. Check the browser console for `[Foodio] Migrated ...`.
- Firebase passwords need at least 6 characters.
- A browser holds ONE Firebase session: signing in to the partner/rider portal signs out the admin (and vice versa) in that
  browser. Use a private window when testing the portals while logged in as admin.

## Known remaining items (next phase)
- `orders` rules are still open for create/update/read (customers order without an account). Restrict them once order
  documents carry `restaurantId` and the assigned rider's uid.
- Staff accounts cannot log in to the admin panel (only the Super Admin can).
- Partners/riders can change their own password with `changeOwnPortalPassword()` (services/portalAuth.ts); a settings-page
  form for it is not wired up yet.

## Staff / employee logins (Admin -> Staff & Roles)

Staff accounts are real Firebase accounts now (previously they were only saved in the browser and could never sign in).

1. **Publish the new `firestore.rules`** (Firebase Console -> Firestore Database -> Rules -> paste -> Publish). Without this, creating staff fails with "Permission denied".
2. Make sure Email/Password sign-in is enabled (Authentication -> Sign-in method). It already is if partner/rider logins work.
3. Admin portal -> Staff & Roles -> **Create Employee ID**. The ID (EMP-101, EMP-102 ...) is filled automatically; pick a role, set a password (min 6), Create. Copy the ID + password from the box that appears (the password can't be shown again; use the key button to set a new one).
4. The employee signs in at `/admin/login` with the **Employee ID** (not an e-mail) and the password.

Access: staff can use operations pages (orders, restaurants, riders, customers, offers ...). Only the Super Admin can open Staff & Roles, API Integrations and Settings. Payments / Payouts / Platform Revenue / Settlements are limited to Finance Manager and Operations Manager. Suspended staff are blocked immediately.

## Customer <-> rider chat

Chat opens when a rider is assigned to an order and closes when it is delivered or cancelled. Messages are stored in
`orders/{orderId}/messages`. **Re-publish `firestore.rules`** (it now has the chat rules) or sending will show
"Chat is not available for this order right now." Only that order's customer and assigned rider can read/write the thread.
Orders placed before this update have no `customerId`, so chat is unavailable for those old orders.
