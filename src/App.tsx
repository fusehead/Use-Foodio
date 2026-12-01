import React, { useState } from 'react';
import { BrowserRouter, Routes, Route, Navigate, useLocation } from 'react-router-dom';

// Providers
import { AuthProvider } from './context/AuthContext';
import { AdminProvider, useAdmin } from './context/AdminContext';
import { PartnerProvider, usePartner } from './context/PartnerContext';
import { RiderProvider, useRider } from './context/RiderContext';
import { CartProvider } from './context/CartContext';
import { FavoritesProvider } from './context/FavoritesContext';
import { LocationProvider } from './context/LocationContext';
import { APP_MODE, IS_APP } from './appMode';
import { AppHomePage } from './pages/AppHomePage';
import { AppExplorePage } from './pages/AppExplorePage';
import { AppOffersPage } from './pages/AppOffersPage';
import { AppSearchPage } from './pages/AppSearchPage';
import { DebugRestaurantsPage } from './pages/DebugRestaurantsPage';
import { AppTopBar } from './components/app/AppTopBar';
import { ReadyGate } from './components/app/ReadyGate';
import { OfflineBanner } from './components/app/OfflineBanner';
import { BackButtonHandler } from './components/app/BackButtonHandler';
import { PushRegistrar } from './components/app/PushRegistrar';
import { useSiteContact } from './services/siteSettings';
import { MaintenanceScreen } from './components/MaintenanceScreen';
import { IntroSplash } from './components/common/IntroSplash';
import { DashGamePopup } from './components/game/DashGamePopup';

// Protected Route Guards
const AdminGuard: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { isAdminAuthenticated, adminAuthReady } = useAdmin();
  if (!adminAuthReady) {
    return <div className="min-h-screen bg-neutral-950" />;
  }
  if (!isAdminAuthenticated) {
    return <Navigate to="/admin/login" replace />;
  }
  return <>{children}</>;
};

// Super Admin only (staff management, settings, API keys). Staff are sent back to the dashboard.
const SuperAdminGuard: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { isAdminAuthenticated, adminAuthReady, isSuperAdmin } = useAdmin();
  if (!adminAuthReady) return <div className="min-h-screen bg-neutral-950" />;
  if (!isAdminAuthenticated) return <Navigate to="/admin/login" replace />;
  if (!isSuperAdmin) return <Navigate to="/admin/dashboard" replace />;
  return <>{children}</>;
};

// Money pages: Super Admin, Finance Manager and Operations Manager only.
const FinanceGuard: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { isAdminAuthenticated, adminAuthReady, canSeeFinance } = useAdmin();
  if (!adminAuthReady) return <div className="min-h-screen bg-neutral-950" />;
  if (!isAdminAuthenticated) return <Navigate to="/admin/login" replace />;
  if (!canSeeFinance) return <Navigate to="/admin/dashboard" replace />;
  return <>{children}</>;
};

const PartnerGuard: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { isPartnerLoggedIn } = usePartner();
  if (!isPartnerLoggedIn) {
    return <Navigate to="/partner/login" replace />;
  }
  return <>{children}</>;
};

const RiderGuard: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { isRiderLoggedIn } = useRider();
  if (!isRiderLoggedIn) {
    return <Navigate to="/rider/login" replace />;
  }
  return <>{children}</>;
};

// Common & Layout
import { Navbar } from './components/Navbar';
import { Footer } from './components/Footer';
import { CartDrawer } from './components/cart/CartDrawer';
import { MobileCartBar } from './components/cart/MobileCartBar';
import { MobileBottomNav } from './components/common/MobileBottomNav';
import { CartConflictModal } from './components/cart/CartConflictModal';
import { ScrollToTop } from './components/common/ScrollToTop';

// Modals
import { PartnerModal } from './components/modals/PartnerModal';
import { RiderModal } from './components/modals/RiderModal';
import { DownloadAppModal } from './components/modals/DownloadAppModal';

// Phase 1 & 2 Pages
import { HomePage } from './pages/HomePage';
import { RestaurantsPage } from './pages/RestaurantsPage';
import { RestaurantDetailPage } from './pages/RestaurantDetailPage';
import { CategoryPage } from './pages/CategoryPage';
import { SearchPage } from './pages/SearchPage';
import { OffersPage } from './pages/OffersPage';
import { PrivacyPolicyPage } from './pages/legal/PrivacyPolicyPage';
import { TermsPage } from './pages/legal/TermsPage';
import { CookiePolicyPage } from './pages/legal/CookiePolicyPage';
import { CheckoutPage } from './pages/CheckoutPage';
import { RequireLogin } from './components/auth/RequireLogin';

// Phase 3 Authentication Pages
import { LoginPage } from './pages/auth/LoginPage';
import { RegisterPage } from './pages/auth/RegisterPage';
import { ForgotPasswordPage } from './pages/auth/ForgotPasswordPage';
import { VerifyPage } from './pages/auth/VerifyPage';
import { ResetPasswordPage } from './pages/auth/ResetPasswordPage';

// Phase 3 Customer Account Pages
import { AccountOverviewPage } from './pages/account/AccountOverviewPage';
import { ProfilePage } from './pages/account/ProfilePage';
import { OrdersPage } from './pages/account/OrdersPage';
import { OrderDetailsPage } from './pages/account/OrderDetailsPage';
import { OrderTrackingPage } from './pages/account/OrderTrackingPage';
import { AddressesPage } from './pages/account/AddressesPage';
import { FavoritesPage } from './pages/account/FavoritesPage';
import { SettingsPage } from './pages/account/SettingsPage';
import { NotificationsPage } from './pages/account/NotificationsPage';

// Phase 4 Restaurant Partner Public Pages
import { PartnerLandingPage } from './pages/partner/PartnerLandingPage';
import { PartnerApplyPage } from './pages/partner/PartnerApplyPage';
import { PartnerLoginPage } from './pages/partner/PartnerLoginPage';
import { PartnerRegisterPage } from './pages/partner/PartnerRegisterPage';
import { PartnerVerifyPage } from './pages/partner/PartnerVerifyPage';
import { PartnerForgotPasswordPage } from './pages/partner/PartnerForgotPasswordPage';

// Phase 4 Restaurant Partner Management & Dashboard Pages
import { PartnerDashboardPage } from './pages/partner/PartnerDashboardPage';
import { PartnerOrdersPage } from './pages/partner/PartnerOrdersPage';
import { PartnerOrderDetailsPage } from './pages/partner/PartnerOrderDetailsPage';
import { PartnerMenuPage } from './pages/partner/PartnerMenuPage';
import { PartnerAddMenuItemPage } from './pages/partner/PartnerAddMenuItemPage';
import { PartnerEditMenuItemPage } from './pages/partner/PartnerEditMenuItemPage';
import { PartnerCategoriesPage } from './pages/partner/PartnerCategoriesPage';
import { PartnerRestaurantPage } from './pages/partner/PartnerRestaurantPage';
import { PartnerEditRestaurantPage } from './pages/partner/PartnerEditRestaurantPage';
import { PartnerHoursPage } from './pages/partner/PartnerHoursPage';
import { PartnerDeliveryPage } from './pages/partner/PartnerDeliveryPage';
import { PartnerEarningsPage } from './pages/partner/PartnerEarningsPage';
import { PartnerReviewsPage } from './pages/partner/PartnerReviewsPage';
import { PartnerNotificationsPage } from './pages/partner/PartnerNotificationsPage';
import { PartnerSettingsPage } from './pages/partner/PartnerSettingsPage';

// Phase 5 Rider Public Pages
import { RiderLandingPage } from './pages/rider/RiderLandingPage';
import { RiderApplyPage } from './pages/rider/RiderApplyPage';
import { RiderLoginPage } from './pages/rider/RiderLoginPage';
import { RiderRegisterPage } from './pages/rider/RiderRegisterPage';
import { RiderVerifyPage } from './pages/rider/RiderVerifyPage';
import { RiderForgotPasswordPage } from './pages/rider/RiderForgotPasswordPage';

// Phase 5 Rider Portal & Execution Pages
import { RiderDashboardPage } from './pages/rider/RiderDashboardPage';
import { RiderDeliveriesPage } from './pages/rider/RiderDeliveriesPage';
import { RiderDeliveryDetailPage } from './pages/rider/RiderDeliveryDetailPage';
import { RiderActiveDeliveryPage } from './pages/rider/RiderActiveDeliveryPage';
import { RiderHistoryPage } from './pages/rider/RiderHistoryPage';
import { RiderEarningsPage } from './pages/rider/RiderEarningsPage';
import { RiderProfilePage } from './pages/rider/RiderProfilePage';
import { RiderNotificationsPage } from './pages/rider/RiderNotificationsPage';
import { RiderSettingsPage } from './pages/rider/RiderSettingsPage';

// Phase 6 Admin Operations Pages
import { AdminLoginPage } from './pages/admin/AdminLoginPage';
import { AdminDashboardPage } from './pages/admin/AdminDashboardPage';
import { AdminOrdersPage } from './pages/admin/AdminOrdersPage';
import { AdminOrderDetailPage } from './pages/admin/AdminOrderDetailPage';
import { AdminRestaurantsPage } from './pages/admin/AdminRestaurantsPage';
import { AdminRestaurantDetailPage } from './pages/admin/AdminRestaurantDetailPage';
import { AdminRestaurantApplicationsPage } from './pages/admin/AdminRestaurantApplicationsPage';
import { AdminRidersPage } from './pages/admin/AdminRidersPage';
import { AdminRiderDetailPage } from './pages/admin/AdminRiderDetailPage';
import { AdminRiderApplicationsPage } from './pages/admin/AdminRiderApplicationsPage';
import { AdminCustomersPage } from './pages/admin/AdminCustomersPage';
import { AdminCustomerDetailPage } from './pages/admin/AdminCustomerDetailPage';
import { AdminDeliveriesPage } from './pages/admin/AdminDeliveriesPage';
import { AdminDeliveryDetailPage } from './pages/admin/AdminDeliveryDetailPage';
import { AdminPaymentsPage } from './pages/admin/AdminPaymentsPage';
import { AdminSettlementsPage } from './pages/admin/AdminSettlementsPage';
import { AdminPayoutRequestsPage } from './pages/admin/AdminPayoutRequestsPage';
import { AdminReviewsPage } from './pages/admin/AdminReviewsPage';
import { AdminOffersPage } from './pages/admin/AdminOffersPage';
import { AdminCategoriesPage } from './pages/admin/AdminCategoriesPage';
import { AdminRestaurantLocationsPage } from './pages/admin/AdminRestaurantLocationsPage';
import { AdminAreasPage } from './pages/admin/AdminAreasPage';
import { AdminNotificationsPage } from './pages/admin/AdminNotificationsPage';
import { AdminReportsPage } from './pages/admin/AdminReportsPage';
import { AdminPlatformRevenuePage } from './pages/admin/AdminPlatformRevenuePage';
import { AdminSettingsPage } from './pages/admin/AdminSettingsPage';
import { AdminActivityLogPage } from './pages/admin/AdminActivityLogPage';
import { AdminStaffPage } from './pages/admin/AdminStaffPage';
import { AdminIntegrationsPage } from './pages/admin/AdminIntegrationsPage';

function AppShell() {
  const [isDownloadOpen, setIsDownloadOpen] = useState(false);
  const [isPartnerOpen, setIsPartnerOpen] = useState(false);
  const [isRiderOpen, setIsRiderOpen] = useState(false);

  const location = useLocation();

  // Determine if current route is part of the private partner dashboard portal
  const isPartnerPortal =
    location.pathname.startsWith('/partner/') &&
    location.pathname !== '/partner/login' &&
    location.pathname !== '/partner/register' &&
    location.pathname !== '/partner/verify' &&
    location.pathname !== '/partner/forgot-password' &&
    location.pathname !== '/partner/apply';

  // Determine if current route is part of the private rider dashboard portal
  const isRiderPortal =
    location.pathname.startsWith('/rider/') &&
    location.pathname !== '/rider/login' &&
    location.pathname !== '/rider/register' &&
    location.pathname !== '/rider/verify' &&
    location.pathname !== '/rider/forgot-password' &&
    location.pathname !== '/rider/apply';

  // Determine if current route is part of Admin Operations
  const isAdminRoute = location.pathname.startsWith('/admin');

  // Android apps never show the website navbar / footer
  const hideCustomerChrome = isPartnerPortal || isRiderPortal || isAdminRoute;
  const hideWebChrome = hideCustomerChrome || IS_APP;
  const isCustomerApp = APP_MODE === 'customer';

  return (
    <div className="min-h-screen flex flex-col bg-white text-neutral-900 selection:bg-[#FF3B14] selection:text-white">
      {/* Customer Navbar only when not in private Partner/Rider Dashboard */}
      {!hideWebChrome && (
        <Navbar
          onOpenDownload={() => setIsDownloadOpen(true)}
          onOpenPartner={() => setIsPartnerOpen(true)}
          onOpenRider={() => setIsRiderOpen(true)}
        />
      )}

      {/* Customer app: compact app-style top bar with a back button */}
      {isCustomerApp && !hideCustomerChrome && <AppTopBar />}

      {/* Main Routing Flow */}
      <main className={`flex-1 ${isCustomerApp ? 'app-customer-main' : ''}`} style={isCustomerApp && !hideCustomerChrome ? { paddingBottom: 'calc(5.5rem + var(--sab))' } : undefined}>
        <Routes>
          {/* ================= PHASE 1 & 2 ROUTES ================= */}
          <Route
            path="/"
            element={
              APP_MODE === 'restaurant' ? (
                <Navigate to="/partner/dashboard" replace />
              ) : APP_MODE === 'rider' ? (
                <Navigate to="/rider/dashboard" replace />
              ) : APP_MODE === 'customer' ? (
                <AppHomePage />
              ) : (
                <HomePage
                  onOpenDownload={() => setIsDownloadOpen(true)}
                  onOpenPartner={() => setIsPartnerOpen(true)}
                  onOpenRider={() => setIsRiderOpen(true)}
                />
              )
            }
          />
          <Route path="/restaurants" element={isCustomerApp ? <AppExplorePage /> : <RestaurantsPage />} />
          <Route path="/restaurants/:id" element={<RestaurantDetailPage />} />
          <Route path="/categories/:category" element={<CategoryPage />} />
          <Route path="/search" element={isCustomerApp ? <AppSearchPage /> : <SearchPage />} />
          <Route path="/debug-restaurants" element={<DebugRestaurantsPage />} />
          <Route path="/offers" element={isCustomerApp ? <AppOffersPage /> : <OffersPage />} />
          <Route path="/privacy" element={<PrivacyPolicyPage />} />
          <Route path="/terms" element={<TermsPage />} />
          <Route path="/cookies" element={<CookiePolicyPage />} />
          <Route path="/checkout" element={<RequireLogin><CheckoutPage /></RequireLogin>} />

          {/* ================= PHASE 3 CUSTOMER AUTH ROUTES ================= */}
          <Route path="/login" element={<LoginPage />} />
          <Route path="/register" element={<RegisterPage />} />
          <Route path="/forgot-password" element={<ForgotPasswordPage />} />
          <Route path="/verify" element={<Navigate to="/login" replace />} />
          <Route path="/reset-password" element={<Navigate to="/login" replace />} />

          {/* ================= PHASE 3 CUSTOMER ACCOUNT ROUTES ================= */}
          <Route path="/account" element={<AccountOverviewPage />} />
          <Route path="/account/profile" element={<ProfilePage />} />
          <Route path="/account/orders" element={<OrdersPage />} />
          <Route path="/account/orders/:id" element={<OrderDetailsPage />} />
          <Route path="/account/orders/:id/track" element={<OrderTrackingPage />} />
          <Route path="/orders/:id" element={<OrderDetailsPage />} />
          <Route path="/orders/:id/track" element={<OrderTrackingPage />} />
          <Route path="/account/addresses" element={<AddressesPage />} />
          <Route path="/account/favorites" element={<FavoritesPage />} />
          <Route path="/account/settings" element={<SettingsPage />} />
          <Route path="/account/notifications" element={<NotificationsPage />} />

          {/* ================= PHASE 4 RESTAURANT PARTNER PUBLIC ROUTES ================= */}
          <Route path="/partner" element={<PartnerLandingPage />} />
          <Route path="/partner/apply" element={<PartnerApplyPage />} />
          <Route path="/partner/login" element={<PartnerLoginPage />} />
          <Route path="/partner/register" element={<PartnerRegisterPage />} />
          <Route path="/partner/verify" element={<PartnerVerifyPage />} />
          <Route path="/partner/forgot-password" element={<PartnerForgotPasswordPage />} />

          {/* ================= PHASE 4 RESTAURANT PARTNER PORTAL ROUTES ================= */}
          <Route path="/partner/dashboard" element={<PartnerGuard><PartnerDashboardPage /></PartnerGuard>} />
          <Route path="/partner/orders" element={<PartnerGuard><PartnerOrdersPage /></PartnerGuard>} />
          <Route path="/partner/orders/:id" element={<PartnerGuard><PartnerOrderDetailsPage /></PartnerGuard>} />
          <Route path="/partner/menu" element={<PartnerGuard><PartnerMenuPage /></PartnerGuard>} />
          <Route path="/partner/menu/add" element={<PartnerGuard><PartnerAddMenuItemPage /></PartnerGuard>} />
          <Route path="/partner/menu/:id/edit" element={<PartnerGuard><PartnerEditMenuItemPage /></PartnerGuard>} />
          <Route path="/partner/menu/categories" element={<PartnerGuard><PartnerCategoriesPage /></PartnerGuard>} />
          <Route path="/partner/restaurant" element={<PartnerGuard><PartnerRestaurantPage /></PartnerGuard>} />
          <Route path="/partner/restaurant/edit" element={<PartnerGuard><PartnerEditRestaurantPage /></PartnerGuard>} />
          <Route path="/partner/restaurant/hours" element={<PartnerGuard><PartnerHoursPage /></PartnerGuard>} />
          <Route path="/partner/restaurant/delivery" element={<PartnerGuard><PartnerDeliveryPage /></PartnerGuard>} />
          <Route path="/partner/earnings" element={<PartnerGuard><PartnerEarningsPage /></PartnerGuard>} />
          <Route path="/partner/reviews" element={<PartnerGuard><PartnerReviewsPage /></PartnerGuard>} />
          <Route path="/partner/notifications" element={<PartnerGuard><PartnerNotificationsPage /></PartnerGuard>} />
          <Route path="/partner/settings" element={<PartnerGuard><PartnerSettingsPage /></PartnerGuard>} />

          {/* ================= PHASE 5 RIDER PUBLIC & ONBOARDING ROUTES ================= */}
          <Route path="/rider" element={<RiderLandingPage />} />
          <Route path="/rider/apply" element={<RiderApplyPage />} />
          <Route path="/rider/login" element={<RiderLoginPage />} />
          <Route path="/rider/register" element={<RiderRegisterPage />} />
          <Route path="/rider/verify" element={<RiderVerifyPage />} />
          <Route path="/rider/forgot-password" element={<RiderForgotPasswordPage />} />

          {/* ================= PHASE 5 RIDER PORTAL & EXECUTION ROUTES ================= */}
          <Route path="/rider/dashboard" element={<RiderGuard><RiderDashboardPage /></RiderGuard>} />
          <Route path="/rider/deliveries" element={<RiderGuard><RiderDeliveriesPage /></RiderGuard>} />
          <Route path="/rider/deliveries/:id" element={<RiderGuard><RiderDeliveryDetailPage /></RiderGuard>} />
          <Route path="/rider/active-delivery" element={<RiderGuard><RiderActiveDeliveryPage /></RiderGuard>} />
          <Route path="/rider/history" element={<RiderGuard><RiderHistoryPage /></RiderGuard>} />
          <Route path="/rider/earnings" element={<RiderGuard><RiderEarningsPage /></RiderGuard>} />
          <Route path="/rider/profile" element={<RiderGuard><RiderProfilePage /></RiderGuard>} />
          <Route path="/rider/notifications" element={<RiderGuard><RiderNotificationsPage /></RiderGuard>} />
          <Route path="/rider/settings" element={<RiderGuard><RiderSettingsPage /></RiderGuard>} />

          {/* ================= PHASE 6 ADMIN OPERATIONS ROUTES ================= */}
          <Route path="/admin" element={<Navigate to="/admin/login" replace />} />
          <Route path="/admin/login" element={<AdminLoginPage />} />
          <Route path="/admin/verify" element={<Navigate to="/admin/login" replace />} />
          <Route path="/admin/dashboard" element={<AdminGuard><AdminDashboardPage /></AdminGuard>} />
          <Route path="/admin/orders" element={<AdminGuard><AdminOrdersPage /></AdminGuard>} />
          <Route path="/admin/orders/:id" element={<AdminGuard><AdminOrderDetailPage /></AdminGuard>} />
          <Route path="/admin/restaurants" element={<AdminGuard><AdminRestaurantsPage /></AdminGuard>} />
          <Route path="/admin/restaurants/:id" element={<AdminGuard><AdminRestaurantDetailPage /></AdminGuard>} />
          <Route path="/admin/restaurants/applications" element={<AdminGuard><AdminRestaurantApplicationsPage /></AdminGuard>} />
          <Route path="/admin/riders" element={<AdminGuard><AdminRidersPage /></AdminGuard>} />
          <Route path="/admin/riders/:id" element={<AdminGuard><AdminRiderDetailPage /></AdminGuard>} />
          <Route path="/admin/riders/applications" element={<AdminGuard><AdminRiderApplicationsPage /></AdminGuard>} />
          <Route path="/admin/customers" element={<AdminGuard><AdminCustomersPage /></AdminGuard>} />
          <Route path="/admin/customers/:id" element={<AdminGuard><AdminCustomerDetailPage /></AdminGuard>} />
          <Route path="/admin/deliveries" element={<AdminGuard><AdminDeliveriesPage /></AdminGuard>} />
          <Route path="/admin/deliveries/:id" element={<AdminGuard><AdminDeliveryDetailPage /></AdminGuard>} />
          <Route path="/admin/payments" element={<FinanceGuard><AdminPaymentsPage /></FinanceGuard>} />
          <Route path="/admin/settlements" element={<FinanceGuard><AdminSettlementsPage /></FinanceGuard>} />
          <Route path="/admin/payouts" element={<FinanceGuard><AdminPayoutRequestsPage /></FinanceGuard>} />
          <Route path="/admin/reviews" element={<AdminGuard><AdminReviewsPage /></AdminGuard>} />
          <Route path="/admin/offers" element={<AdminGuard><AdminOffersPage /></AdminGuard>} />
          <Route path="/admin/categories" element={<AdminGuard><AdminCategoriesPage /></AdminGuard>} />
          <Route path="/admin/restaurant-locations" element={<AdminGuard><AdminRestaurantLocationsPage /></AdminGuard>} />
          <Route path="/admin/areas" element={<AdminGuard><AdminAreasPage /></AdminGuard>} />
          <Route path="/admin/notifications" element={<AdminGuard><AdminNotificationsPage /></AdminGuard>} />
          <Route path="/admin/reports" element={<AdminGuard><AdminReportsPage /></AdminGuard>} />
          <Route path="/admin/platform-revenue" element={<FinanceGuard><AdminPlatformRevenuePage /></FinanceGuard>} />
          <Route path="/admin/settings" element={<SuperAdminGuard><AdminSettingsPage /></SuperAdminGuard>} />
          <Route path="/admin/activity-log" element={<AdminGuard><AdminActivityLogPage /></AdminGuard>} />
          <Route path="/admin/staff" element={<SuperAdminGuard><AdminStaffPage /></SuperAdminGuard>} />
          <Route path="/admin/integrations" element={<SuperAdminGuard><AdminIntegrationsPage /></SuperAdminGuard>} />

          {/* Fallback route */}
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </main>

      {/* Footer only when not in private Partner/Rider/Admin Dashboard */}
      {!hideWebChrome && (
        <Footer
          onOpenDownload={() => setIsDownloadOpen(true)}
          onOpenPartner={() => setIsPartnerOpen(true)}
          onOpenRider={() => setIsRiderOpen(true)}
        />
      )}

      {/* Customer Cart & Mobile Bottom Navigation UI only on customer-facing routes */}
      {!hideCustomerChrome && (APP_MODE === 'web' || APP_MODE === 'customer') && (
        <>
          <CartDrawer />
          <MobileCartBar />
          <MobileBottomNav />
          <CartConflictModal />
        </>
      )}

      {/* Modals & Dialogs */}
      <PartnerModal
        isOpen={isPartnerOpen}
        onClose={() => setIsPartnerOpen(false)}
      />

      <RiderModal
        isOpen={isRiderOpen}
        onClose={() => setIsRiderOpen(false)}
      />

      <DownloadAppModal
        isOpen={isDownloadOpen}
        onClose={() => setIsDownloadOpen(false)}
      />
    </div>
  );
}

function AppContent() {
  const { pathname } = useLocation();
  const { maintenanceMode } = useSiteContact();
  const staffArea = pathname.startsWith('/admin') || pathname.startsWith('/partner') || pathname.startsWith('/rider');
  // Customers see a maintenance page; admin, restaurant and rider portals stay available
  if (maintenanceMode && !staffArea) return <MaintenanceScreen />;
  return <AppShell />;
}

export default function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <AdminProvider>
          <PartnerProvider>
            <RiderProvider>
              <LocationProvider>
                <FavoritesProvider>
                  <CartProvider>
                    <ScrollToTop />
                    <ReadyGate />
                    {IS_APP && <OfflineBanner />}
                    {IS_APP && <BackButtonHandler />}
                    {IS_APP && <PushRegistrar />}
                    <AppContent />
                    <DashGamePopup />
                    <IntroSplash />
                  </CartProvider>
                </FavoritesProvider>
              </LocationProvider>
            </RiderProvider>
          </PartnerProvider>
        </AdminProvider>
      </AuthProvider>
    </BrowserRouter>
  );
}
