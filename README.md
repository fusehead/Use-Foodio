# Foodio

React + Firebase (Firestore) food delivery platform for Bangladesh.
One codebase builds 3 Android apps: **customer**, **restaurant**, **rider**.

## 1. Firebase (one time)
1. Firebase Console -> project `foodio-app-28dd2` -> Project settings -> Your apps -> **Add app -> Web (</>)**.
2. Copy the `apiKey`, `appId`, `messagingSenderId` into `firebase-applet-config.json`.
3. Build -> Firestore Database -> Create database (if not created) -> then **Rules** tab -> paste `firestore.rules` -> Publish.
   (These rules are open for testing. Lock them down before real launch.)

### Customer login (Firebase Authentication)
Console -> Authentication -> Get started -> Sign-in method: enable **Email/Password** and **Google**.
Authentication -> Settings -> **Authorized domains**: add your Spaceship domain (and `localhost` for testing).
Login works with email or phone + password. Google sign-in works on the website; OTP is not enabled yet.

## 2. Build the APKs
1. Push this folder to your private GitHub repo `fusehead/foodio` (branch `main`).
2. GitHub -> Actions -> **Build Foodio APKs** (runs automatically on push, or press *Run workflow*).
3. Open the finished run -> **Artifacts** -> download `foodio-customer-apk`, `foodio-restaurant-apk`, `foodio-rider-apk`.
4. Unzip, send `app-debug.apk` to your phone, install.

## 3. Test the realtime flow
customer places order -> restaurant app shows it -> restaurant taps Accept -> rider app gets the call -> rider accepts and advances steps -> customer tracking updates live.

## Run locally
```
npm install
npm run dev
```

## Android app notes
- Apps use the SAME Firestore/Auth project (`foodio-app-28dd2`) via `firebase-applet-config.json`.
- Firebase Console -> Authentication -> Settings -> Authorized domains: add `localhost` (the APK runs on https://localhost).
- GitHub repo -> Settings -> Secrets -> Actions: add `VITE_GOOGLE_MAPS_API_KEY` and `VITE_BARIKOI_API_KEY`.
- Google sign-in is disabled inside the APK (WebView limitation); email/phone + password works.
