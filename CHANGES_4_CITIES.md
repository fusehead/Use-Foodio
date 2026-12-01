# Foodio: 4-city launch (Narsingdi, Chattogram, Cox's Bazar, Sylhet)

Copy these files over the same paths in your project (they are the full updated files).

## What changed
- `src/data/bangladeshLocations.ts`: new `LAUNCH_CITIES` list (one place to turn a city on/off or set its radius), plus `LAUNCH_DISTRICTS`, `LAUNCH_DIVISIONS`, `isLaunchDistrict()`, `launchCityOf()`.
  Note: the app spells Chittagong as **Chattogram**.
- `DistrictOptions.tsx`, `LocationSelector.tsx`, `CoverageSection.tsx`, `RiderApplyPage.tsx`, `adminData.ts`: all pickers now show only the 4 launch cities instead of 64 districts.
- `LocationContext.tsx`: location list = launch cities; new `outOfCoverage` flag when "Near me" finds the customer outside every city.
- `RestaurantsPage.tsx`: shows "Foodio is not in your area yet" banner when outOfCoverage.
- `AdminContext.tsx`: service-area storage key bumped to `foodio_admin_areas_v2` so old 8-division data is not reloaded.
- `AdminAreasPage.tsx`: header text updated.
- `types/index.ts`: optional `Restaurant.deliveryRadiusKm`.

## To add a 5th city later
Add one row to `LAUNCH_CITIES` (district name must match `BD_DIVISIONS`) and add the district centre to `DISTRICT_COORDS` if missing.

## Part 2: map pin + delivery range check at checkout
- NEW `src/components/maps/AddressPinPicker.tsx`: OpenStreetMap (Leaflet) picker. Tap the map, drag the pin, or "Use my current location".
- NEW `src/services/delivery.ts`: `checkDeliveryRange()`. Radius = restaurant.deliveryRadiusKm, else the city's serviceRadiusKm, else 10 km.
- `CheckoutPage.tsx`: pin picker added; Place Order is blocked when the address is outside the 4 cities, the pin is missing (restaurant has an exact pin), or the pin is farther than the radius. Messages shown under the map.
  If the restaurant has no exact pin yet (only a district centre), the check is skipped instead of blocking customers unfairly.
- `api.ts`: order now saves `customerLat`, `customerLng` (the rider and tracking maps already read these) and `cityId` (district).
- `types/index.ts`: `Address.lat/lng`, `OrderDetails.customerLat/customerLng`.

## Before launch
- Every restaurant must have an exact map pin (lat/lng), otherwise its radius check is skipped.
- Set each restaurant's `deliveryRadiusKm` (the partner delivery settings already have a radius field; it is not yet copied onto the restaurant record).

## Not done yet
1. Admin service-area on/off is stored in the admin's browser (localStorage), not Firestore, so it does not reach customers.
2. Saved addresses (account page) do not have the pin picker yet; customers pin at checkout.
3. City-wise rider dispatch and admin reports filter by `cityId`.
