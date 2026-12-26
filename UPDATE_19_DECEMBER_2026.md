# Foodio update, 19 December 2026 (on top of "update 4 December")

Three things in this update. Details are in the CHANGES files named below.

1. SMS gateway is now Preveia Air (the old gateway was refusing, which broke mobile-number login)  -> CHANGES_PREVEIA_SMS.md
2. The customer's phone number is private: restaurants cannot read it, even with dev tools        -> CHANGES_PRIVATE_CUSTOMER_PHONE.md
3. Small fix: the rider's new-request alarm now stops ringing for requests nobody took for 20 minutes (src/services/alertSound.ts)

4. Map, checkout and tracking redesign (phase 1 + 2: SVG pins, location picker, checkout layout, phone tracking sheet, 'Add something extra'): SVG pins, full-screen location picker, new checkout layout -> CHANGES_MAP_CHECKOUT_DESIGN.md
5. The "Get the Foodio App" download popup was fake (drawn QR, SMS that sent nothing, store buttons with no app): now a real QR, only real links -> CHANGES_MAP_CHECKOUT_DESIGN.md (last section)

Checked here: TypeScript (only the 3 old errors remain: CheckoutPage `note` x2, AdminStaffPage) and `vite build` passes.
NOT tested against the real Firestore, the real Preveia Air, or on a phone. Test with the lists in the CHANGES files.

## Files changed (see the zip; the map / checkout design adds: src/components/maps/{AddressPinPicker.tsx,LeafletMap.tsx,pins.ts,tiles.ts}, src/pages/CheckoutPage.tsx, src/pages/account/OrderTrackingPage.tsx, src/components/cart/{CartDrawer.tsx,UpsellCarousel.tsx})
firestore.rules, DEPLOY_CHECKLIST.md,
push-worker/: otp-api.js, pay-api.js, migrate-order-phones.js (new)
src/context/: AdminContext.tsx, PartnerContext.tsx, RiderContext.tsx
src/pages/: account/OrderDetailsPage.tsx, admin/AdminDeliveryDetailPage.tsx, admin/AdminIntegrationsPage.tsx,
            admin/AdminOrderDetailPage.tsx, admin/AdminSettingsPage.tsx, partner/PartnerOrderDetailsPage.tsx, partner/PartnerOrdersPage.tsx
src/services/: adminStats.ts, alertSound.ts, authStorage.ts, dataCleanup.ts, firebase.ts, orderContact.ts (new), orderSync.ts

## Go live, in this order
0. Keep a backup of your current project folder, and of the live `dist` folder.
1. Put the files in your project folder (the *_CHANGED_FILES_ONLY zip: copy it over your folder and say yes to replace),
   then:  npm run build
2. Publish the new `firestore.rules` (Firebase console -> Firestore -> Rules -> Publish) and upload the new `dist` to the server
   AT THE SAME TIME. One without the other makes ordering fail for a few minutes.
3. Copy the new files from push-worker/ to the VPS, then:
      pm2 restart foodio-pay
      pm2 restart foodio-otp
4. Admin panel -> Integrations -> SMS: provider "Preveia Air", paste the key (pva_...), tick Active, Save.
   On the VPS (inside push-worker):  node otp-api.js --test 01XXXXXXXXX   -> the SMS must arrive.
5. Try a real login with a mobile number on the website.
6. Old orders: on the VPS, inside push-worker:
      node migrate-order-phones.js          (dry run, only counts)
      node migrate-order-phones.js --run    (moves the numbers into the private documents)
7. Rebuild and release ALL THREE APKs (customer, restaurant, rider). The old customer APK cannot place orders any more.
8. Test (5 min): place a COD order; in the Firebase console orders/{id} has no `phone` and orders/{id}/private/contact has it;
   the restaurant login shows no number; the rider who takes the order sees it; admin sees it on the order page.
