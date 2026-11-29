import type { CapacitorConfig } from '@capacitor/cli';

// One codebase -> three Android apps. The GitHub Action sets VITE_APP_MODE per build.
const APPS: Record<string, { appId: string; appName: string }> = {
  customer: { appId: 'com.mabc.foodio', appName: 'Foodio' },
  restaurant: { appId: 'com.mabc.foodio.restaurant', appName: 'Foodio Restaurant' },
  rider: { appId: 'com.mabc.foodio.rider', appName: 'Foodio Rider' },
};

const mode = process.env.VITE_APP_MODE || 'customer';
const app = APPS[mode] || APPS.customer;

const config: CapacitorConfig = {
  appId: app.appId,
  appName: app.appName,
  webDir: 'dist',
  server: { androidScheme: 'https' },
  plugins: {
    // Native Google sign-in (customer app). skipNativeAuth: we sign in with the Firebase JS SDK using the Google ID token.
    FirebaseAuthentication: {
      skipNativeAuth: true,
      providers: ['google.com'],
    },
  },
};

export default config;
