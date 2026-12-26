# Map and checkout design (phase 1)

Ideas taken from the foodpanda checkout flow (patterns only, Foodio keeps its own look).

## Map
- `src/components/maps/tiles.ts` (new): base map. Uses Barikoi tiles when a Barikoi key is set (Admin -> Integrations), otherwise OpenStreetMap.
  If the Barikoi tiles keep failing (wrong / blocked key) it switches to OpenStreetMap by itself.
- `src/components/maps/pins.ts` (new): SVG pins instead of emoji. Restaurant = orange pin with a shop, customer = black pin with a house,
  rider = blue round badge with a scooter and a heading arrow. The name is a chip under the pin, always visible (a hover tooltip never shows on a phone).
  Names are escaped (a restaurant name with `<` can not inject HTML).
- `LeafletMap.tsx`: uses the above; the straight "no road route" line now animates.
- `AddressPinPicker.tsx` (rewritten, same props, so the saved-addresses page and the restaurant pin editor keep working):
  * checkout shows a small map preview (does not capture scrolling) + "Use my current location";
  * tap it -> full-screen picker: the map moves, the pin stays in the middle, "Confirm location" at the bottom;
  * with a Barikoi key the street address under the pin is looked up and fills the "Street address" field
    (only if the field is empty or was filled by the map before; what the customer typed is never overwritten).

## Checkout (src/pages/CheckoutPage.tsx)
- Title "Review and place your order"; one Delivery address card: map preview, saved addresses as chips, area, street address,
  new "Apartment / floor" (added to the address text, max 40 characters), "Note to rider".
- "Save this address for the next order" with Home / Work / Other.
- Personal details: name + phone on two lines with Edit (opens the inputs). Opens by itself when one is missing.
- Your order: item pictures, "Vouchers for your order" (the live coupons for this restaurant; "Add TkX" while below the minimum), typed coupon code still works.
- Phones (and the website on a phone): fixed bottom bar with Total, the price before discount crossed out, "See summary" (sheet) and Place order.
  When the button is off, the reason is written above it (closed, area not served, set your pin, too far...).
- All inputs are 16px on phones (iPhone Safari zooms into inputs smaller than that).
- Removed the dead `ci.note` code (it was a TypeScript error).
- Order data is unchanged (same fields, same rules). Only `address` can now end with " (Apt/Floor: ...)".

## Checked here
TypeScript (only the old AdminStaffPage error left), `vite build`, and the pins, the checkout page (390 px wide) and the full-screen picker were
opened in a headless browser and looked at. No internet in that test: map tiles were grey, coupons empty, no address lookup.

## NOT checked (please test on a phone)
1. Real map tiles (OpenStreetMap, and Barikoi once its key is set) and the address lookup under the pin.
2. Voucher cards (need live coupons), tapping Apply, "Add TkX".
3. Saving an address and choosing it again. Placing a COD order end to end. Online payment redirect.
4. The Android app (the bottom bar uses the same safe-area spacing as before).

## Not in this phase
Priority / scheduled delivery, service fee, contactless toggle, "popular with your order" upsell, tracking page bottom sheet, vector map.

---

# Phase 2 (tracking page + "Add something extra")

## Order tracking on a phone (src/pages/account/OrderTrackingPage.tsx)
- While an order is live, a phone shows a full-screen map with a bottom sheet (tap the handle or "Order details" to open it fully):
  big minutes-left number, "arrives by" time, the 6-step progress bar, the rider card (Call / Chat), the restaurant chat card,
  and, when opened, the order progress timeline, delivery details and the receipt. A back arrow and the "updated x sec ago" chip float on the map.
- The rider pin shows the minutes left ("5 min") above it; the pins are kept inside the visible part of the map above the sheet.
- On desktop, and for delivered / cancelled orders, the page is the same as before (same cards, now shared with the sheet).
- Only one map is ever mounted (phone OR desktop), decided by the window width.
- The customer's own phone in "Delivery details" now comes from the private contact document (new orders no longer keep it on the order).
- `LeafletMap.tsx`: new optional props `bottomInset`, `controlsPosition`, `zoomControl` (defaults = old behaviour). The rider's heading arrow is kept when the label text changes.
- `pins.ts`: the rider's name chip sits above the badge, the other chips under their pin.

## "Add something extra" (src/components/cart/UpsellCarousel.tsx, used in the cart drawer and on checkout)
- Sauces, drinks, sides and popular dishes of the SAME restaurant, one tap to add. Only dishes that are in stock, have no size to choose and are not in the cart yet.
  If the restaurant has none of those, nothing is shown.

## Checked here
TypeScript (only the old AdminStaffPage error), `vite build`. Opened in a headless browser at phone width with a seeded order / cart:
tracking sheet closed and open, the rider chat opening over the sheet, the carousel (sold-out and size dishes left out, an added dish disappears from the list).
No internet there: map tiles grey, no road route, no live rider movement.

## NOT checked (test on a phone)
Real tiles and the road route; the rider moving and the minutes-left updating; the Android app (full-screen sheet and back button); desktop tracking page.
Not done: MapLibre vector map (needs a vector tile source), priority / scheduled delivery, service fee.

---

# "Get the Foodio App" popup fixed (it was fake)

Before: the QR was a drawn picture (not scannable), "Send SMS" sent nothing but showed "Link Sent!", and the Google Play / App Store / Direct APK
buttons downloaded nothing but showed "download initiated". The app is on neither store (the APK only lives in the GitHub build).

Now (src/components/modals/DownloadAppModal.tsx, src/services/appLinks.ts, src/components/AppPromotion.tsx):
- A real QR code (new package `qrcode`: run `npm install`). It opens the Android APK link when the APK is on the server, otherwise usefoodio.com.
  (Both were decoded back from screenshots to make sure they scan.)
- Only links that really exist are shown. Google Play / App Store buttons appear only after you put their URL in `APP_LINKS` (src/services/appLinks.ts).
  "Download for Android (APK)" appears only when `/download/foodio.apk` really exists on the server (the page checks it).
  Without any app link the popup says the app is coming soon and the button "Order on the website".
- The fake SMS form is replaced by a "Copy link" box (and the phone's Share button when there is one).
- The false "offline caching" line is gone; iPhone people are told to use the website.
- The home page "Get it on Google Play / App Store" buttons are now one honest "Get the app" button (opens the popup).

## To offer the Android app on the website
1. GitHub -> Actions -> "Build Foodio APKs" -> download the CUSTOMER artifact (a zip), unzip it, you get `app-debug.apk`.
2. Upload it (PowerShell, in the folder with the apk):
   ssh -p 22022 root@104.207.92.30 "mkdir -p /var/www/foodio/download"
   scp -P 22022 app-debug.apk root@104.207.92.30:/var/www/foodio/download/foodio.apk
   (Uploading `dist` again does not delete it. If you ever clear /var/www/foodio first, upload the APK again.)
3. Open the popup on usefoodio.com: the Android button and the APK QR code appear by themselves.
Before you give the APK to the public, set the private keystore secret `ANDROID_KEYSTORE_BASE64` in GitHub (deploy/VPS_SECURITY.md),
otherwise the app is signed with a publicly known debug key.

## Not done
A real "send the app link by SMS" button. It needs a server endpoint that sends an SMS to any number typed on a public page (costs money per SMS and
can be abused to spam people), so it needs its own limits. Say so if you want it.

## The app links are now set in the Admin Panel (no code edit)
Admin -> Settings -> "Mobile app download (QR code)" (new card under the logo card; src/components/admin/AppLinksManager.tsx).
Saved in Firestore `settings/appLinks` (everyone can read, only the admin can write: the existing `settings/{id}` rule already allows this, no new rules to publish).
- Google Play link / App Store link: empty = that button is hidden.
- Android APK link (optional): any https link to the APK. Empty = the file uploaded to the server at /download/foodio.apk, if it exists.
- QR code opens (optional): empty = automatic (Google Play, else the APK, else the App Store, else usefoodio.com).
- The card shows the QR code customers will scan (updates while you type), which buttons will be shown, and a link to test it.
  Links must start with https:// (javascript: and similar are refused). Press "Save & publish": the website popup updates by itself.
- Checked here in a headless browser: the card, a typed Play Store link changing the QR code, a wrong link turning red and blocking Save,
  and the website popup showing the Google Play button + APK button with the QR decoded back to the Play link.
- A bug found while testing and fixed: with a bad connection the first (empty, from-cache) answer from Firestore must not wipe the saved links.
