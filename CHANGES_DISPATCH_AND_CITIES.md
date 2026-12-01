# Foodio: 4 cities + pin check + city switches + 2 km rider dispatch

Copy these files over the same paths in your project (full updated files). Includes everything from
Foodio_4_cities_changed_files.zip, so you only need THIS zip. Type-checked with tsc; not built/run.

## New in this round
1. City on/off in Firestore: `settings/serviceAreas` (src/services/serviceAreas.ts). Admin -> Service Areas now has one card per city.
   Paused city: customers cannot place orders (Checkout + banner on Restaurants page).
2. Saved addresses (Account) have the map pin picker; pin is saved with the address.
3. City filter (by `cityId`) in Admin Orders and Reports.
4. Rider dispatch: a request is shown/rung only to online riders within 2 km of the restaurant pin
   (src/services/dispatch.ts, RIDER_DISPATCH_RADIUS_KM). Rider app now reads GPS while online and saves lat/lng/locAt on riders/{uid}.
   Restaurant without a pin: request goes to riders inside that city's radius.
5. Restaurant exact location: Admin -> Restaurant Locations (new page): map pin, paste Google Maps link / "lat, lng",
   "Find from address", radius, bulk lines "name, lat, lng, radius". Partner -> Delivery settings has the same pin editor and
   now copies the radius onto the restaurant record.

## You must do
- Deploy firestore.rules (riders may write lat/lng/locAt; settings/serviceAreas writable by admin/staff).
- Run the build in GitHub Actions and test: pause a city, place an order, rider at <2 km vs >2 km.
- Set a pin for every restaurant (Admin -> Restaurant Locations).

## Known limits
- 2 km filtering happens in the rider app; Firestore rules still let any active rider READ waiting orders.
- If no rider is within 2 km nobody is called (no automatic widening yet).
- Short Google links (maps.app.goo.gl) cannot be read; paste the long link or lat, lng.
- Old stray duplicates in src/ root (src/CheckoutPage.tsx, src/admin/...) are unused leftovers; not touched.
