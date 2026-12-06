# Rider one-time password + change password

Flow
1. Admin approves a rider (or creates one / sets a new password). The password is a ONE-TIME password
   (welcome e-mail says so). The rider profile gets `mustChangePassword: true`.
2. Rider signs in at /rider/login with Rider ID/phone + one-time password.
3. Every rider page redirects to /rider/set-password until the rider chooses their own password.
   (Saved flag survives a page reload; the rider can only sign out or save a new password.)
4. After saving, `mustChangePassword` becomes false and the rider enters the app.
5. Rider -> Profile -> "Change Password" (current + new + confirm) any time.

Files changed
- src/services/portalAuth.ts   (mustChangePassword flag, setFirstRiderPassword, changeOwnPortalPassword)
- src/context/RiderContext.tsx (mustChangePassword, setFirstPassword, changePassword)
- src/pages/rider/RiderSetPasswordPage.tsx (NEW)
- src/pages/rider/RiderProfilePage.tsx (Change Password button + modal)
- src/App.tsx                  (guard + /rider/set-password route)
- src/context/AdminContext.tsx, src/pages/admin/AdminRidersPage.tsx (wording: one-time password)
- push-worker/mail-worker.js   (e-mail wording)  -> restart mail-worker on the VPS
- firestore.rules              (rider may only switch mustChangePassword OFF) -> PUBLISH in Firebase Console

Deploy
- npm run build, upload dist as usual
- Publish firestore.rules
- Copy push-worker/mail-worker.js to the VPS and restart it
Riders created BEFORE this update are not forced to change (flag missing); they can use Profile -> Change Password.

Reload logs the rider out (fix)
- src/services/portalAuth.ts -> subscribePortalSession: a failed profile read (slow / no network on page load) used to
  count as "not signed in" and logged the rider out. Now network errors are retried (and again when the phone is back
  online) and the session is kept; the screen is signed out only when the account really is not allowed.

Rider profile <-> admin sync (email / vehicle model / vehicle number)
- On approval the application's email, vehicle model, address and emergency contact are stored on the rider login
  (riders/{uid}), so the rider's Edit Profile is pre-filled (no need to type the e-mail again).
- Edit Profile now SAVES TO THE CLOUD (before: only on the phone). The admin panel reads these live
  (name, e-mail, vehicle model, vehicle number for motorcycle/scooter, emergency contact).
- Phone number is read-only for riders (it is the login); vehicle number field is shown only for motorcycle/scooter.
- firestore.rules: riders may edit only those text fields (max 150 chars). PUBLISH the rules again.
- Riders approved BEFORE this update have no saved e-mail/model: they enter it once, then it is saved.
Files: portalAuth.ts, RiderContext.tsx, AdminContext.tsx, RiderProfilePage.tsx, firestore.rules

One application per e-mail / phone / NID  +  NID front & back photos
- NEW src/services/riderIdentity.ts: each application also writes key docs riderIdentity/{email|phone|nid}_<sha256>
  in ONE atomic batch with the application. firestore.rules allow a key only to be created (never changed), so the
  database itself refuses a second application with the same e-mail, phone or NID. Nothing readable is stored in the keys.
- /rider/apply: new required "NID Number" field (10/13/17 digits); step 1 -> Next checks e-mail/phone/NID first.
  Website quick form (RiderModal): NID number is now required and checked the same way.
- Admin rejects an application -> its keys are deleted, so the person can apply again. Approved/pending keep blocking.
- Old applications (before this update) get their keys automatically the first time the admin panel opens (needs rules published).
- Documents: NID needs TWO photos (front + back). Photos are compressed harder (3 photos must fit in one 1 MB document).
  Admin rider page shows NID front + back. Older uploads without a back side show a note; reject to request both.
- Admin application card shows the NID number.
Files: riderIdentity.ts (new), riderApplications.ts, riderKyc.ts, RiderKycGate.tsx, RiderApplyPage.tsx, RiderModal.tsx,
       AdminContext.tsx, AdminRiderDetailPage.tsx, AdminRiderApplicationsPage.tsx, RiderContext.tsx, types/index.ts,
       types/admin.ts, firestore.rules  -> PUBLISH firestore.rules

E-mail is now REQUIRED on both rider application forms (valid format), checked in the form, in riderApplications.ts and in
firestore.rules (riderApplications). Files: RiderApplyPage.tsx, RiderModal.tsx, riderApplications.ts, types/index.ts, firestore.rules

Rider Settings: Dispatch & Emergency = +880 09617-00-88-77 (tap to call), Support = support@usefoodio.com (tap to mail).
"Reset Demo State" removed; Log Out / Save Preferences redesigned. Forgot-password page hotline updated too.
Files: RiderSettingsPage.tsx, RiderForgotPasswordPage.tsx
