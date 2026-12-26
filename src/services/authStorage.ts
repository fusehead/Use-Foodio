/**
 * Launch Authentication & Multi-Portal Account Storage
 * 
 * Manages credentials, roles, and password management for:
 * 1. Super Admin & Staff / Employees (with ID, Role, Password Change)
 * 2. Restaurant Owners / Merchants (individual login per restaurant)
 * 3. Delivery Riders (individual Rider ID & password)
 * 4. Customers (self sign-up and authentication)
 * 5. Third-party External APIs (BariKoi Maps, SMS OTP Gateways, Payment)
 */

export interface StaffEmployee {
  id: string; // e.g. EMP-101
  name: string;
  email: string;
  phone: string;
  role: 'Super Admin' | 'Operations Manager' | 'Dispatcher' | 'Customer Support' | 'Finance Manager';
  password: string;
  status: 'Active' | 'Suspended';
  createdAt: string;
  lastLogin?: string;
}

export interface MerchantAccount {
  id: string; // e.g. REST-101
  restaurantId: string;
  restaurantName: string;
  loginId: string; // Custom login ID, email, or phone
  ownerName: string;
  phone: string;
  email: string;
  password: string;
  status: 'Active' | 'Suspended';
  createdAt: string;
}

export interface RiderAccount {
  id: string; // e.g. RIDER-101
  riderId: string;
  name: string;
  phone: string;
  password: string;
  vehicleType: 'motorcycle' | 'bicycle' | 'scooter';
  vehicleNumber: string;
  area: string;
  status: 'Active' | 'Suspended';
  createdAt: string;
}

export interface CustomerAccount {
  id: string;
  name: string;
  phone: string;
  email: string;
  password: string;
  createdAt: string;
}

// Storage Keys
const KEY_MASTER_ADMIN_PASS = 'foodio_master_admin_password';
const KEY_STAFF = 'foodio_staff_employees_v1';
const KEY_MERCHANTS = 'foodio_merchants_accounts_v1';
const KEY_RIDERS = 'foodio_riders_accounts_v1';
const KEY_CUSTOMERS = 'foodio_customers_accounts_v1';
import { getCloudMapKeys, saveCloudMapKey, getSecret, saveSecret } from './platformStore';

const KEY_BARIKOI = 'foodio_barikoi_api_key';
const KEY_SMS_CONFIG = 'foodio_sms_otp_gateway_config';
const KEY_PAYMENT_CONFIG = 'foodio_payment_gateway_config';
const KEY_LAUNCH_CLEAN_SLATE = 'foodio_launch_clean_slate_v3';

// Default Master Admin fallback
export const DEFAULT_MASTER_ADMIN = {
  id: 'admin-master',
  name: 'Foodio',
  email: 'ahnaf.mahir@usefoodio.com',
  role: 'Super Admin' as const,
  phone: '+880 1711-697608',
};

/**
 * Flush all legacy sample data from previous sessions
 */
export function purgeLegacySampleData(): void {
  if (typeof window === 'undefined') return;
  const isPurged = localStorage.getItem(KEY_LAUNCH_CLEAN_SLATE);
  if (!isPurged) {
    // Purge fake admin tables
    localStorage.removeItem('foodio_admin_orders');
    localStorage.removeItem('foodio_admin_customers');
    localStorage.removeItem('foodio_admin_riders');
    localStorage.removeItem('foodio_admin_deliveries');
    localStorage.removeItem('foodio_admin_settlements');
    localStorage.removeItem('foodio_admin_reviews');
    localStorage.removeItem('foodio_admin_rest_apps');
    localStorage.removeItem('foodio_admin_rider_apps');
    localStorage.removeItem('foodio_admin_offers');

    // Purge fake customer session
    localStorage.removeItem('foodio_user');
    localStorage.removeItem('foodio_addresses');
    localStorage.removeItem('foodio_orders');
    localStorage.removeItem('foodio_notifications');

    // Purge fake partner session
    localStorage.removeItem('foodio_partner_orders');
    localStorage.removeItem('foodio_partner_menu');
    localStorage.removeItem('foodio_partner_reviews');
    localStorage.removeItem('foodio_partner_notifications');

    // Purge fake rider session
    localStorage.removeItem('foodio_rider_active');
    localStorage.removeItem('foodio_rider_requests');
    localStorage.removeItem('foodio_rider_history');
    localStorage.removeItem('foodio_rider_earnings');

    // Reset auth flags so passwords are required
    localStorage.setItem('foodio_admin_auth', 'false');
    localStorage.setItem('foodio_partner_auth', 'false');
    localStorage.setItem('foodio_rider_auth', 'false');

    localStorage.setItem(KEY_LAUNCH_CLEAN_SLATE, 'true');
  }
}

// Run cleanup immediately upon import
purgeLegacySampleData();

// ================= ADMIN & STAFF CREDENTIALS =================

/** @deprecated Admin sign-in now uses Firebase Authentication; no password is kept in the browser. */
export function getMasterAdminPassword(): string {
  return '';
}

/** @deprecated No-op. Use adminChangePassword() from adminAuth.ts */
export function setMasterAdminPassword(_newPassword: string): boolean {
  return false;
}

export function getStaffEmployees(): StaffEmployee[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw = localStorage.getItem(KEY_STAFF);
    return raw ? JSON.parse(raw) : [];
  } catch {
    return [];
  }
}

export function saveStaffEmployees(list: StaffEmployee[]): void {
  if (typeof window === 'undefined') return;
  localStorage.setItem(KEY_STAFF, JSON.stringify(list));
}

export function addStaffEmployee(data: Omit<StaffEmployee, 'createdAt'>): StaffEmployee {
  const staff = getStaffEmployees();
  const newStaff: StaffEmployee = {
    ...data,
    createdAt: new Date().toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' }),
  };
  saveStaffEmployees([newStaff, ...staff.filter(s => s.id !== newStaff.id)]);
  return newStaff;
}

export function updateStaffEmployee(id: string, updates: Partial<StaffEmployee>): boolean {
  const staff = getStaffEmployees();
  const idx = staff.findIndex(s => s.id === id);
  if (idx === -1) return false;
  staff[idx] = { ...staff[idx], ...updates };
  saveStaffEmployees(staff);
  return true;
}

export function changeStaffPassword(id: string, newPass: string): boolean {
  const staff = getStaffEmployees();
  const idx = staff.findIndex(s => s.id === id);
  if (idx === -1) return false;
  staff[idx].password = newPass.trim();
  saveStaffEmployees(staff);
  return true;
}

export function deleteStaffEmployee(id: string): boolean {
  const staff = getStaffEmployees();
  const filtered = staff.filter(s => s.id !== id);
  saveStaffEmployees(filtered);
  return true;
}

/**
 * Verify admin credentials (matches Master Super Admin or any Staff Member)
 */
export function verifyAdminCredentials(identifier: string, passwordAttempt: string): {
  success: boolean;
  user?: { id: string; name: string; email: string; role: string; phone: string };
  error?: string;
} {
  // Disabled for security: browser-stored credentials can be read/forged by anyone.
  // Admin sign-in is handled by Firebase Authentication (see services/adminAuth.ts).
  void identifier;
  void passwordAttempt;
  return { success: false, error: 'Browser-based admin login is disabled.' };
}

// ================= LEGACY PARTNER / RIDER ACCOUNTS (read-only) =================
//
// Partner (restaurant) and Rider logins now live in Firebase Authentication + Firestore
// (see services/portalAuth.ts). The two readers below only exist so the admin's browser can
// migrate any accounts created by the OLD browser-stored system, once. Nothing writes to these
// keys any more, and nothing verifies passwords from the browser.

/** @deprecated Legacy browser-stored partner accounts; used only by migrateLegacyPortalAccounts(). */
export function getMerchantAccounts(): MerchantAccount[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw = localStorage.getItem(KEY_MERCHANTS);
    return raw ? JSON.parse(raw) : [];
  } catch {
    return [];
  }
}

/** @deprecated Legacy browser-stored rider accounts; used only by migrateLegacyPortalAccounts(). */
export function getRiderAccounts(): RiderAccount[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw = localStorage.getItem(KEY_RIDERS);
    return raw ? JSON.parse(raw) : [];
  } catch {
    return [];
  }
}

/** Erase the old plain-text partner/rider passwords from this browser (after a successful migration). */
export function clearLegacyPortalAccounts(): void {
  if (typeof window === 'undefined') return;
  localStorage.removeItem(KEY_MERCHANTS);
  localStorage.removeItem(KEY_RIDERS);
}

// ================= CUSTOMER CREDENTIALS =================

export function getCustomerAccounts(): CustomerAccount[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw = localStorage.getItem(KEY_CUSTOMERS);
    return raw ? JSON.parse(raw) : [];
  } catch {
    return [];
  }
}

export function registerCustomerAccount(account: Omit<CustomerAccount, 'id' | 'createdAt'>): CustomerAccount {
  const accounts = getCustomerAccounts();
  const newAccount: CustomerAccount = {
    ...account,
    id: `CUST-${Date.now().toString().slice(-4)}`,
    createdAt: new Date().toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' }),
  };
  localStorage.setItem(KEY_CUSTOMERS, JSON.stringify([newAccount, ...accounts]));
  return newAccount;
}

// ================= EXTERNAL APIS CONFIGURATION STORAGE =================

export interface SmsGatewayConfig {
  provider: 'preveia';
  apiKey: string;
  senderId: string;
  endpointUrl: string;
  isActive: boolean;
}

export interface PaymentGatewayConfig {
  bkash: {
    appKey: string;
    appSecret: string;
    username: string;
    password: string;
    isSandbox: boolean;
    isActive: boolean;
  };
  nagad: {
    merchantId: string;
    publicKey: string;
    privateKey: string;
    isActive: boolean;
  };
  sslcommerz: {
    storeId: string;
    storePassword: string;
    isSandbox: boolean;
    isActive: boolean;
  };
}

export function getSmsConfig(): SmsGatewayConfig {
  if (typeof window === 'undefined') {
    return { provider: 'preveia', apiKey: '', senderId: '', endpointUrl: '', isActive: false };
  }
  try {
    const cloud = getSecret<SmsGatewayConfig>('sms');
    if (cloud) {
      // A key saved for the OLD gateway (Greenweb, BulkSMSBD, ...) does not work with Preveia Air: start clean so the new key is pasted.
      if ((cloud as any).provider !== 'preveia') return { provider: 'preveia', apiKey: '', senderId: '', endpointUrl: '', isActive: false };
      return { ...{ provider: 'preveia', apiKey: '', senderId: '', endpointUrl: '', isActive: false }, ...cloud } as SmsGatewayConfig;
    }
    const raw = localStorage.getItem(KEY_SMS_CONFIG);
    return raw ? JSON.parse(raw) : { provider: 'preveia', apiKey: '', senderId: '', endpointUrl: '', isActive: false };
  } catch {
    return { provider: 'preveia', apiKey: '', senderId: '', endpointUrl: '', isActive: false };
  }
}

/** Saved to Firestore (adminConfig/sms, admin only). The token is never kept in the browser. Throws if refused. */
export async function saveSmsConfig(config: SmsGatewayConfig): Promise<void> {
  await saveSecret('sms', config);
  try { localStorage.removeItem(KEY_SMS_CONFIG); } catch { /* ignore */ }
}

export function getPaymentConfig(): PaymentGatewayConfig {
  const fallback: PaymentGatewayConfig = {
    bkash: { appKey: '', appSecret: '', username: '', password: '', isSandbox: true, isActive: true },
    nagad: { merchantId: '', publicKey: '', privateKey: '', isActive: false },
    sslcommerz: { storeId: '', storePassword: '', isSandbox: true, isActive: false },
  };
  if (typeof window === 'undefined') return fallback;
  try {
    const cloud = getSecret<PaymentGatewayConfig>('payments');
    if (cloud) return { ...fallback, ...cloud };
    const raw = localStorage.getItem(KEY_PAYMENT_CONFIG);
    return raw ? JSON.parse(raw) : fallback;
  } catch {
    return fallback;
  }
}

/** Saved to Firestore (adminConfig/payments, admin only). Secrets are never kept in the browser. Throws if refused. */
export async function savePaymentConfig(config: PaymentGatewayConfig): Promise<void> {
  await saveSecret('payments', config);
  try { localStorage.removeItem(KEY_PAYMENT_CONFIG); } catch { /* ignore */ }
}

export function getBarikoiApiKey(): string {
  if (typeof window === 'undefined') return '';
  return getCloudMapKeys().barikoiApiKey || localStorage.getItem(KEY_BARIKOI) || (import.meta.env.VITE_BARIKOI_API_KEY as string) || '';
}

export async function saveBarikoiApiKey(key: string): Promise<void> {
  await saveCloudMapKey('barikoiApiKey', key);
  try { localStorage.setItem(KEY_BARIKOI, key.trim()); } catch { /* ignore */ }
}
