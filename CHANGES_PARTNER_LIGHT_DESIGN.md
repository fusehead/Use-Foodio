# Foodio Restaurant (partner) app: same light design as the Rider / Customer apps
Copy every file in this folder over the same path in your project, then `npm run build` (website) and rebuild the restaurant APK.
Type-check (`tsc --noEmit`): no new errors. NOT run on a phone: please look at each screen.

What changed (look only, no logic changes except the 2 fixes at the bottom)
- Page background #F6F7F9 and content width max-w-5xl, same as the rider app (PartnerLayout).
- Every card: thin light border + the same soft two-layer shadow as the rider cards (all logged-in partner pages).
- Page titles: same size / weight as rider pages (text-xl sm:text-2xl font-black).
- Form cards (Add / Edit menu item, Edit restaurant, Delivery settings): tighter padding on phones (p-5 sm:p-8).
- Dashboard welcome card: soft orange tint + area / restaurant ID line, same as the rider welcome card.
- Mobile: restaurant name now also shows in the top bar; bottom-bar active tab uses the same orange pill as the rider app;
  the side drawer shows the restaurant logo / name / phone like the rider drawer.
- Kept on purpose (same as rider): dark active tab chips, orange / green / red action buttons, status colours.

Not touched: login / register / apply / verify / forgot / set-password screens and the public partner landing page.

Two small fixes while there
1. Dashboard said "Good afternoon" all day: now Good morning / afternoon / evening from the phone clock.
2. Sidebar "Customer Storefront" always opened one fixed restaurant (narsingdi-burger-house): now opens the signed-in restaurant.
   (Uses restaurant.id as the storefront id, please check once that the link opens the right restaurant.)

Files: src/components/partner/PartnerLayout.tsx and the pages listed in the folder src/pages/partner/.
No firestore.rules / worker change.
