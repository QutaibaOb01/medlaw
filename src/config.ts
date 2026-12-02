const env = import.meta.env;

export const firebaseConfig = {
  apiKey: env.VITE_FIREBASE_API_KEY ?? '',
  authDomain: env.VITE_FIREBASE_AUTH_DOMAIN ?? '',
  projectId: env.VITE_FIREBASE_PROJECT_ID ?? '',
  storageBucket: env.VITE_FIREBASE_STORAGE_BUCKET ?? '',
  messagingSenderId: env.VITE_FIREBASE_MESSAGING_SENDER_ID ?? '',
  appId: env.VITE_FIREBASE_APP_ID ?? '',
};

/** True when real Firebase credentials are present; otherwise the app runs on local demo data. */
export const isFirebaseMode =
  env.VITE_FORCE_DEMO !== 'true' &&
  Boolean(firebaseConfig.apiKey && firebaseConfig.projectId && firebaseConfig.appId);

export const isDemoMode = !isFirebaseMode;

export const features = {
  /** Cloud Storage needs the Firebase Blaze plan. Simulated in demo mode. */
  uploads: isFirebaseMode ? env.VITE_ENABLE_UPLOADS === 'true' : true,
  /** SMS verification needs the Firebase Blaze plan. Simulated in demo mode (code 123456). */
  phoneOtp: isFirebaseMode ? env.VITE_ENABLE_PHONE_OTP === 'true' : true,
};

export const paypalConfig = {
  clientId: env.VITE_PAYPAL_CLIENT_ID ?? '',
  payeeEmail: env.VITE_PAYPAL_PAYEE_EMAIL || 'info@pioneersint.com',
};

export const routerMode: 'hash' | 'browser' = env.VITE_ROUTER_MODE === 'hash' ? 'hash' : 'browser';

export const DEMO_OTP_CODE = '123456';
