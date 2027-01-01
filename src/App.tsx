import React, { useState, Suspense } from 'react';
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
import { UpdateGate } from './components/app/UpdateGate';
import { PopupBanner } from './components/PopupBanner';
const AppExplorePage = lazyPage(() => import('./pages/AppExplorePage'), 'AppExplorePage');
const AppOffersPage = lazyPage(() => import('./pages/AppOffersPage'), 'AppOffersPage');
const AppSearchPage = lazyPage(() => import('./pages/AppSearchPage'), 'AppSearchPage');
const DebugRestaurantsPage = lazyPage(() => import('./pages/DebugRestaurantsPage'), 'DebugRestaurantsPage');
import { AppTopBar } from './components/app/AppTopBar';
import { ReadyGate } from './components/app/ReadyGate';
import { OfflineBanner } from './components/app/OfflineBanner';
import { BackButtonHandler } from './components/app/BackButtonHandler';
import { lazyPage, RouteFallback } from './utils/lazyPage';
import { PushRegistrar } from './components/app/PushRegistrar';
import { AnalyticsTracker } from './components/app/AnalyticsTracker';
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
  const { isPartnerLoggedIn, mustChangePassword } = usePartner();
  if (!isPartnerLoggedIn) {
    return <Navigate to="/partner/login" replace />;
  }
  // Signed in with the one-time password: the restaurant must choose its own password before anything else.
  if (mustChangePassword) {
    return <Navigate to="/partner/set-password" replace />;
  }
  return <>{children}</>;
};

// The "choose your new password" page: only for a signed-in restaurant that still uses the one-time password.
const PartnerSetPasswordGuard: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { isPartnerLoggedIn, mustChangePassword } = usePartner();
  if (!isPartnerLoggedIn) {
    return <Navigate to="/partner/login" replace />;
  }
  if (!mustChangePassword) {
    return <Navigate to="/partner/dashboard" replace />;
  }
  return <>{children}</>;
};

const RiderGuard: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { isRiderLoggedIn, mustChangePassword } = useRider();
  if (!isRiderLoggedIn) {
    return <Navigate to="/rider/login" replace />;
  }
  // Signed in with the one-time password: the rider must choose their own password before anything else.
  if (mustChangePassword) {
    return <Navigate to="/rider/set-password" replace />;
  }
  return <>{children}</>;
};

// The "choose your new password" page: only for a signed-in rider who still uses the one-time password.
const RiderSetPasswordGuard: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { isRiderLoggedIn, mustChangePassword } = useRider();
  if (!isRiderLoggedIn) {
    return <Navigate to="/rider/login" replace />;
  }
  if (!mustChangePassword) {
    return <Navigate to="/rider/dashboard" replace />;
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
const RestaurantsPage = lazyPage(() => import('./pages/RestaurantsPage'), 'RestaurantsPage');
const RestaurantDetailPage = lazyPage(() => import('./pages/RestaurantDetailPage'), 'RestaurantDetailPage');
const CategoryPage = lazyPage(() => import('./pages/CategoryPage'), 'CategoryPage');
const SearchPage = lazyPage(() => import('./pages/SearchPage'), 'SearchPage');
const OffersPage = lazyPage(() => import('./pages/OffersPage'), 'OffersPage');
const PrivacyPolicyPage = lazyPage(() => import('./pages/legal/PrivacyPolicyPage'), 'PrivacyPolicyPage');
const TermsPage = lazyPage(() => import('./pages/legal/TermsPage'), 'TermsPage');
const CookiePolicyPage = lazyPage(() => import('./pages/legal/CookiePolicyPage'), 'CookiePolicyPage');
const CheckoutPage = lazyPage(() => import('./pages/CheckoutPage'), 'CheckoutPage');
const PaymentResultPage = lazyPage(() => import('./pages/PaymentResultPage'), 'PaymentResultPage');
import { RequireLogin } from './components/auth/RequireLogin';

// Phase 3 Authentication Pages
const LoginPage = lazyPage(() => import('./pages/auth/LoginPage'), 'LoginPage');
const RegisterPage = lazyPage(() => import('./pages/auth/RegisterPage'), 'RegisterPage');
const ForgotPasswordPage = lazyPage(() => import('./pages/auth/ForgotPasswordPage'), 'ForgotPasswordPage');
const VerifyPage = lazyPage(() => import('./pages/auth/VerifyPage'), 'VerifyPage');
const ResetPasswordPage = lazyPage(() => import('./pages/auth/ResetPasswordPage'), 'ResetPasswordPage');

// Phase 3 Customer Account Pages
const AccountOverviewPage = lazyPage(() => import('./pages/account/AccountOverviewPage'), 'AccountOverviewPage');
const ProfilePage = lazyPage(() => import('./pages/account/ProfilePage'), 'ProfilePage');
const OrdersPage = lazyPage(() => import('./pages/account/OrdersPage'), 'OrdersPage');
const OrderDetailsPage = lazyPage(() => import('./pages/account/OrderDetailsPage'), 'OrderDetailsPage');
const OrderTrackingPage = lazyPage(() => import('./pages/account/OrderTrackingPage'), 'OrderTrackingPage');
const AddressesPage = lazyPage(() => import('./pages/account/AddressesPage'), 'AddressesPage');
const FavoritesPage = lazyPage(() => import('./pages/account/FavoritesPage'), 'FavoritesPage');
const SettingsPage = lazyPage(() => import('./pages/account/SettingsPage'), 'SettingsPage');
const NotificationsPage = lazyPage(() => import('./pages/account/NotificationsPage'), 'NotificationsPage');

// Phase 4 Restaurant Partner Public Pages
const PartnerLandingPage = lazyPage(() => import('./pages/partner/PartnerLandingPage'), 'PartnerLandingPage');
const PartnerApplyPage = lazyPage(() => import('./pages/partner/PartnerApplyPage'), 'PartnerApplyPage');
const PartnerLoginPage = lazyPage(() => import('./pages/partner/PartnerLoginPage'), 'PartnerLoginPage');
const PartnerRegisterPage = lazyPage(() => import('./pages/partner/PartnerRegisterPage'), 'PartnerRegisterPage');
const PartnerVerifyPage = lazyPage(() => import('./pages/partner/PartnerVerifyPage'), 'PartnerVerifyPage');
const PartnerForgotPasswordPage = lazyPage(() => import('./pages/partner/PartnerForgotPasswordPage'), 'PartnerForgotPasswordPage');

// Phase 4 Restaurant Partner Management & Dashboard Pages
const PartnerDashboardPage = lazyPage(() => import('./pages/partner/PartnerDashboardPage'), 'PartnerDashboardPage');
const PartnerOrdersPage = lazyPage(() => import('./pages/partner/PartnerOrdersPage'), 'PartnerOrdersPage');
const PartnerOrderDetailsPage = lazyPage(() => import('./pages/partner/PartnerOrderDetailsPage'), 'PartnerOrderDetailsPage');
const PartnerMenuPage = lazyPage(() => import('./pages/partner/PartnerMenuPage'), 'PartnerMenuPage');
const PartnerAddMenuItemPage = lazyPage(() => import('./pages/partner/PartnerAddMenuItemPage'), 'PartnerAddMenuItemPage');
const PartnerEditMenuItemPage = lazyPage(() => import('./pages/partner/PartnerEditMenuItemPage'), 'PartnerEditMenuItemPage');
const PartnerCategoriesPage = lazyPage(() => import('./pages/partner/PartnerCategoriesPage'), 'PartnerCategoriesPage');
const PartnerRestaurantPage = lazyPage(() => import('./pages/partner/PartnerRestaurantPage'), 'PartnerRestaurantPage');
const PartnerEditRestaurantPage = lazyPage(() => import('./pages/partner/PartnerEditRestaurantPage'), 'PartnerEditRestaurantPage');
const PartnerHoursPage = lazyPage(() => import('./pages/partner/PartnerHoursPage'), 'PartnerHoursPage');
const PartnerDeliveryPage = lazyPage(() => import('./pages/partner/PartnerDeliveryPage'), 'PartnerDeliveryPage');
const PartnerEarningsPage = lazyPage(() => import('./pages/partner/PartnerEarningsPage'), 'PartnerEarningsPage');
const PartnerReviewsPage = lazyPage(() => import('./pages/partner/PartnerReviewsPage'), 'PartnerReviewsPage');
const PartnerNotificationsPage = lazyPage(() => import('./pages/partner/PartnerNotificationsPage'), 'PartnerNotificationsPage');
const PartnerSettingsPage = lazyPage(() => import('./pages/partner/PartnerSettingsPage'), 'PartnerSettingsPage');

// Phase 5 Rider Public Pages
const RiderLandingPage = lazyPage(() => import('./pages/rider/RiderLandingPage'), 'RiderLandingPage');
const RiderApplyPage = lazyPage(() => import('./pages/rider/RiderApplyPage'), 'RiderApplyPage');
const RiderLoginPage = lazyPage(() => import('./pages/rider/RiderLoginPage'), 'RiderLoginPage');
const RiderRegisterPage = lazyPage(() => import('./pages/rider/RiderRegisterPage'), 'RiderRegisterPage');
const RiderVerifyPage = lazyPage(() => import('./pages/rider/RiderVerifyPage'), 'RiderVerifyPage');
const RiderForgotPasswordPage = lazyPage(() => import('./pages/rider/RiderForgotPasswordPage'), 'RiderForgotPasswordPage');
const RiderSetPasswordPage = lazyPage(() => import('./pages/rider/RiderSetPasswordPage'), 'RiderSetPasswordPage');
const PartnerSetPasswordPage = lazyPage(() => import('./pages/partner/PartnerSetPasswordPage'), 'PartnerSetPasswordPage');

// Phase 5 Rider Portal & Execution Pages
const RiderDashboardPage = lazyPage(() => import('./pages/rider/RiderDashboardPage'), 'RiderDashboardPage');
const RiderDeliveriesPage = lazyPage(() => import('./pages/rider/RiderDeliveriesPage'), 'RiderDeliveriesPage');
const RiderDeliveryDetailPage = lazyPage(() => import('./pages/rider/RiderDeliveryDetailPage'), 'RiderDeliveryDetailPage');
const RiderActiveDeliveryPage = lazyPage(() => import('./pages/rider/RiderActiveDeliveryPage'), 'RiderActiveDeliveryPage');
const RiderHistoryPage = lazyPage(() => import('./pages/rider/RiderHistoryPage'), 'RiderHistoryPage');
const RiderEarningsPage = lazyPage(() => import('./pages/rider/RiderEarningsPage'), 'RiderEarningsPage');
const RiderProfilePage = lazyPage(() => import('./pages/rider/RiderProfilePage'), 'RiderProfilePage');
const RiderNotificationsPage = lazyPage(() => import('./pages/rider/RiderNotificationsPage'), 'RiderNotificationsPage');
const RiderSettingsPage = lazyPage(() => import('./pages/rider/RiderSettingsPage'), 'RiderSettingsPage');

// Phase 6 Admin Operations Pages
const AdminLoginPage = lazyPage(() => import('./pages/admin/AdminLoginPage'), 'AdminLoginPage');
const AdminDashboardPage = lazyPage(() => import('./pages/admin/AdminDashboardPage'), 'AdminDashboardPage');
const AdminOrdersPage = lazyPage(() => import('./pages/admin/AdminOrdersPage'), 'AdminOrdersPage');
const AdminOrderDetailPage = lazyPage(() => import('./pages/admin/AdminOrderDetailPage'), 'AdminOrderDetailPage');
const AdminRestaurantsPage = lazyPage(() => import('./pages/admin/AdminRestaurantsPage'), 'AdminRestaurantsPage');
const AdminRestaurantDetailPage = lazyPage(() => import('./pages/admin/AdminRestaurantDetailPage'), 'AdminRestaurantDetailPage');
const AdminRestaurantApplicationsPage = lazyPage(() => import('./pages/admin/AdminRestaurantApplicationsPage'), 'AdminRestaurantApplicationsPage');
const AdminRidersPage = lazyPage(() => import('./pages/admin/AdminRidersPage'), 'AdminRidersPage');
const AdminRiderDetailPage = lazyPage(() => import('./pages/admin/AdminRiderDetailPage'), 'AdminRiderDetailPage');
const AdminRiderApplicationsPage = lazyPage(() => import('./pages/admin/AdminRiderApplicationsPage'), 'AdminRiderApplicationsPage');
const AdminCustomersPage = lazyPage(() => import('./pages/admin/AdminCustomersPage'), 'AdminCustomersPage');
const AdminCustomerDetailPage = lazyPage(() => import('./pages/admin/AdminCustomerDetailPage'), 'AdminCustomerDetailPage');
const AdminDeliveriesPage = lazyPage(() => import('./pages/admin/AdminDeliveriesPage'), 'AdminDeliveriesPage');
const AdminDeliveryDetailPage = lazyPage(() => import('./pages/admin/AdminDeliveryDetailPage'), 'AdminDeliveryDetailPage');
const AdminPaymentsPage = lazyPage(() => import('./pages/admin/AdminPaymentsPage'), 'AdminPaymentsPage');
const AdminSettlementsPage = lazyPage(() => import('./pages/admin/AdminSettlementsPage'), 'AdminSettlementsPage');
const AdminPayoutRequestsPage = lazyPage(() => import('./pages/admin/AdminPayoutRequestsPage'), 'AdminPayoutRequestsPage');
const AdminReviewsPage = lazyPage(() => import('./pages/admin/AdminReviewsPage'), 'AdminReviewsPage');
const AdminOffersPage = lazyPage(() => import('./pages/admin/AdminOffersPage'), 'AdminOffersPage');
const AdminCategoriesPage = lazyPage(() => import('./pages/admin/AdminCategoriesPage'), 'AdminCategoriesPage');
const AdminRestaurantLocationsPage = lazyPage(() => import('./pages/admin/AdminRestaurantLocationsPage'), 'AdminRestaurantLocationsPage');
const AdminAreasPage = lazyPage(() => import('./pages/admin/AdminAreasPage'), 'AdminAreasPage');
const AdminNotificationsPage = lazyPage(() => import('./pages/admin/AdminNotificationsPage'), 'AdminNotificationsPage');
const AdminReportsPage = lazyPage(() => import('./pages/admin/AdminReportsPage'), 'AdminReportsPage');
const AdminPlatformRevenuePage = lazyPage(() => import('./pages/admin/AdminPlatformRevenuePage'), 'AdminPlatformRevenuePage');
const AdminSettingsPage = lazyPage(() => import('./pages/admin/AdminSettingsPage'), 'AdminSettingsPage');
const AdminActivityLogPage = lazyPage(() => import('./pages/admin/AdminActivityLogPage'), 'AdminActivityLogPage');
const AdminStaffPage = lazyPage(() => import('./pages/admin/AdminStaffPage'), 'AdminStaffPage');
const AdminIntegrationsPage = lazyPage(() => import('./pages/admin/AdminIntegrationsPage'), 'AdminIntegrationsPage');
const AdminRiderCashPage = lazyPage(() => import('./pages/admin/AdminRiderCashPage'), 'AdminRiderCashPage');
const AdminDataCleanupPage = lazyPage(() => import('./pages/admin/AdminDataCleanupPage'), 'AdminDataCleanupPage');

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
        <Suspense fallback={<RouteFallback />}>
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
          <Route path="/payment/result" element={<RequireLogin><PaymentResultPage /></RequireLogin>} />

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
          <Route path="/partner/verify" element={<Navigate to="/partner/login" replace />} />
          <Route path="/partner/forgot-password" element={<PartnerForgotPasswordPage />} />

          {/* ================= PHASE 4 RESTAURANT PARTNER PORTAL ROUTES ================= */}
          <Route path="/partner/set-password" element={<PartnerSetPasswordGuard><PartnerSetPasswordPage /></PartnerSetPasswordGuard>} />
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
          <Route path="/rider/verify" element={<Navigate to="/rider/login" replace />} />
          <Route path="/rider/forgot-password" element={<RiderForgotPasswordPage />} />
          <Route path="/rider/set-password" element={<RiderSetPasswordGuard><RiderSetPasswordPage /></RiderSetPasswordGuard>} />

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
          <Route path="/admin/rider-cash" element={<FinanceGuard><AdminRiderCashPage /></FinanceGuard>} />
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
          <Route path="/admin/data-cleanup" element={<SuperAdminGuard><AdminDataCleanupPage /></SuperAdminGuard>} />

          {/* Fallback route */}
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
        </Suspense>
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
          <PopupBanner />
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
                    <AnalyticsTracker />
                    {IS_APP && <OfflineBanner />}
                    {IS_APP && <UpdateGate />}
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
