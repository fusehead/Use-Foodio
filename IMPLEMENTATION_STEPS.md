# Foodio update - implementation steps (30 Nov / 1 Dec)

## What is in this project
- App /search page now uses the app-style AppSearchPage (src/App.tsx)
- Fake "Verified Bangladesh Foodie" badge removed (src/components/account/AccountLayout.tsx)
- Firestore rules: orders by role, customers cannot change own status (firestore.rules)
- Rider approval makes a random password, shown once to the admin (src/context/AdminContext.tsx)
- build-apks.yml: Android backup/HTTP off, optional private signing key, Google sign-in check step
- .gitignore: key files are never committed
- deploy/nginx-foodio.conf + deploy/VPS_SECURITY.md for the Spaceship VPS

## Step 1 - Firebase Admin key (first!)
Firebase Console -> Project settings -> Service accounts: delete the old key, generate a new one.
Never put it in the repo (push-worker/serviceAccountKey.json is gitignored).

## Step 2 - Push the code
1. Extract this zip and copy its files over your repo folder.
2. Delete foodio-app-...adminsdk...json from the repo if it is there.
3. git add -A && git commit -m "Security update, app search, fixes" && git push

## Step 3 - Deploy Firestore rules
firebase deploy --only firestore:rules
Then test: customer login + place order + tracking, partner portal orders, rider available deliveries, admin orders.

## Step 4 - Google sign-in in the app
1. After the build finishes, open job "build (customer)" -> step "Google sign-in check". Compare the SHA-1 with
   Firebase Console -> Project settings -> your Android app -> SHA certificate fingerprints. Add it if missing,
   then download the new google-services.json into android-res/.
2. Google Cloud Console -> Google Auth Platform -> Audience: if "Testing", click Publish app.
3. Firebase Console -> Authentication -> Sign-in method: Google must be Enabled.
4. Uninstall the old Foodio app from the phone, install the new APK from the build artifact.
5. The phone needs a Google account and an updated Google Play services.

## Step 5 - Website on the VPS
1. npm ci && npm run build
2. Upload dist/ to /var/www/foodio/ on the VPS (rsync/scp).
3. Put deploy/nginx-foodio.conf at /etc/nginx/sites-available/foodio and enable it.
4. sudo certbot --nginx -d usefoodio.com -d www.usefoodio.com
5. sudo nginx -t && sudo systemctl reload nginx
6. Use the site (login, order, maps, portals) with the browser console open. If there are no CSP warnings,
   rename Content-Security-Policy-Report-Only to Content-Security-Policy in the config and reload.

## Step 6 - Harden the VPS
Follow deploy/VPS_SECURITY.md section 2 (SSH key only, firewall, fail2ban, auto updates).
Check your key login works BEFORE disabling password login.

## Step 7 - Google Cloud keys
Restrict the Maps and Firebase API keys to usefoodio.com (referrer) / the Android package + SHA-1.
Enable Firebase App Check.

## Step 8 - Later / optional
- Private APK signing key: deploy/VPS_SECURITY.md section 3 (users must reinstall once).
- npm audit fix on your own computer.
- Not done yet (asked to do later): phone OTP signup / OTP password reset, Facebook login.
