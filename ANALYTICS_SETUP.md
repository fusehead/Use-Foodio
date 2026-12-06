# Google Analytics setup (website + 3 Android apps)

## Code (already done in this update)
- `src/services/analytics.ts` - one place for all analytics (native plugin on Android, Firebase JS SDK on web)
- `src/components/app/AnalyticsTracker.tsx` - starts analytics, logs a screen view on every page change, sets the customer user id
- `add_to_cart` event (CartContext.tsx) and `purchase` event (services/api.ts, only after the order really reached Firestore)
- `.github/workflows/build-apks.yml` installs `@capacitor-firebase/analytics@^8` in all 3 app builds

## Firebase / Google Analytics (you do this)
1. Firebase Console -> Project settings -> Your apps: `com.mabc.foodio`, `.restaurant`, `.rider` must all exist (they do).
   Analytics -> Admin -> Data streams: one Android stream per app (customer and restaurant exist; check rider too).
2. Re-download `google-services.json` from Firebase (Project settings -> any Android app -> google-services.json)
   AFTER the Analytics property is linked, and replace `android-res/google-services.json` in the repo. Commit and push.
3. Website: Analytics -> Admin -> Data streams -> Add stream -> Web (https://usefoodio.com). Copy the Measurement ID (G-XXXXXXXXXX).
   Put it in `firebase-applet-config.json` as `"measurementId": "G-XXXXXXXXXX"` (or build with VITE_FIREBASE_MEASUREMENT_ID).
4. Push to GitHub -> Actions builds new APKs. Install, open the app, tap around.
5. Check: Analytics -> Reports -> Realtime (or Firebase -> Analytics -> DebugView). First data can take a few minutes; normal reports up to 24-48 h.

## Test with DebugView (optional)
`adb shell setprop debug.firebase.analytics.app com.mabc.foodio` then open Firebase -> Analytics -> DebugView.

## Notes
- No personal data is sent (no phone, e-mail, name, address). Only the Firebase uid for customers.
- The Cookie Policy already mentions analytics. Add a line to the Privacy Policy that you use Google Analytics / Firebase Analytics.
