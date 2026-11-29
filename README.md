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
- Google sign-in in the customer APK uses the native plugin `@capacitor-firebase/authentication` (installed by the workflow for the customer build only).
  It needs: Firebase Console -> Authentication -> Sign-in method -> **Google enabled**, and the debug keystore **SHA-1** added to the Android app
  (Project settings -> Your apps -> com.mabc.foodio -> Add fingerprint), then re-download `google-services.json` into `android-res/`.
  Debug keystore SHA-1: `F7:42:B0:B9:C7:FF:70:47:E0:3E:ED:45:2C:3A:C0:50:D6:DD:76:E4`
- Restaurant and rider apps: register `com.mabc.foodio.restaurant` and `com.mabc.foodio.rider` in Firebase too, then use the combined `google-services.json`.
