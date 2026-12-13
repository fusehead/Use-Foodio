# Foodio: what to do after taking this update (in this order)

## 1. Firebase (once)
- [ ] Firestore -> Rules: paste the new `firestore.rules` and **Publish**.
      (New collections: adminConfig, categories, activityLogs, restaurantReviews, restaurantRatings, partnerState, cashHandovers, restaurantChat.)
- [ ] Admin panel -> Settings: press **Save** once (publishes the platform settings to Firestore).
- [ ] Admin panel -> Integrations: enter the maps / SMS / payment keys again (they are now saved in the cloud, not in one browser).

## 2. Build and upload the website
- [ ] `npm install` then `npm run build`, upload `dist` as usual (this zip has no node_modules / dist).

## 3. VPS: the workers (folder `push-worker`, with serviceAccountKey.json)
- [ ] `npm install`
- [ ] `pm2 start ecosystem.config.cjs && pm2 save`   (starts all 9 workers)
- [ ] First start of `chat-push.js`: Firestore prints two links ("create index"). Open each, press Create index, wait 1-2 min, then `pm2 restart foodio-chat`.
- [ ] `pm2 logs` for a minute: no red errors.

## 4. Android apps
- [ ] Rebuild the **restaurant** APK (new-order alarm sound) and the **rider** APK (delivery-request chime + cash card). Customer APK needs no rebuild.
- [ ] On the restaurant / rider phones: notifications ON, sound ON, battery "Unrestricted".

## 5. Clean the test data, then go live
- [ ] Admin -> Test Data Cleanup: Check (nothing is deleted) -> Download backup -> confirm.
- [ ] Every restaurant owner: Hours page -> **Save Hours** once, Delivery page -> **Save** once (publishes them to customers).

## 6. Quick test (10 minutes)
- [ ] Place a COD order from the customer site -> the restaurant phone rings (and again every 40 s) -> accept -> customer gets "Order accepted".
- [ ] A rider near the restaurant gets the request chime -> takes it -> "Rider assigned" on the customer phone.
- [ ] Deliver it -> customer can rate the restaurant and the rider -> restaurant rating appears ("New" before).
- [ ] Admin -> Rider Cash shows the cash the rider holds -> Record handover -> rider's card drops.
- [ ] Settlements / Payments / Platform Revenue show only completed orders; a cancelled one shows "Cancelled".
