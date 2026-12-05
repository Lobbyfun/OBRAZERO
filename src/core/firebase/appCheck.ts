import { initializeAppCheck, ReCaptchaV3Provider } from 'firebase/app-check';
import { getAppCheckSiteKey, getFirebaseApp } from './config';

let initialized = false;

export function initFirebaseAppCheck(): boolean {
  if (initialized) return true;
  const app = getFirebaseApp();
  const siteKey = getAppCheckSiteKey();
  if (!app || !siteKey) return false;

  try {
    initializeAppCheck(app, {
      provider: new ReCaptchaV3Provider(siteKey),
      isTokenAutoRefreshEnabled: true,
    });
    initialized = true;
    return true;
  } catch (err) {
    console.warn('[OBRA ZERO App Check] No se pudo inicializar App Check:', err);
    return false;
  }
}
