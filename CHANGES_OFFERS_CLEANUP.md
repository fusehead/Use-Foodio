# Foodio: offers cleanup

1. Copy the 4 files in `src/` over the same paths in your project:
   - `src/services/liveOffers.ts`  - new `fetchLiveOffers()` (same list the Offers screens show)
   - `src/services/api.ts`         - `getOffers()` now reads Firestore, not the static list
   - `src/context/AdminContext.tsx` - new `addLaunchOffers()`
   - `src/pages/admin/AdminOffersPage.tsx` - new "Add launch codes" button; limit 0 shows "unlimited"
2. Run `delete_old_files.bat` (Windows) or `delete_old_files.sh` from the project folder. It removes the files in
   `deleted_files.txt`: the old duplicate copies (`src/admin`, `src/partner`, `src/rider`, `src/account`, `src/auth`,
   `src/legal` and the old root pages) and `src/data/offers.ts`. None of them is imported by the running app.
3. Rebuild the website and the 3 APKs. Publish `firestore.rules`.
4. Admin -> Offers -> "Add launch codes" (once). WELCOME20, FREEDEL, STUDENT15, FEAST100 then appear in the admin list
   and on the customers' Offers screen with the real rules (min order, all restaurants).

Type-check (tsc): 717 errors before (all but 7 were the old duplicate files), 5 after. The 5 left were already there:
`pages/CheckoutPage.tsx` (CartItem has no `note`, lines 594-595) and `pages/admin/AdminStaffPage.tsx` line 444
(`"Super Admin"` is not a StaffRole). Not built or run (this machine cannot run the Windows build tools).
