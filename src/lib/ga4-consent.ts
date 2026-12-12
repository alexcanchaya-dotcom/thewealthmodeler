// GA4 + cookie consent logic for The Wealth Modeler.
//
// OFF by default: GA4 only exists when NEXT_PUBLIC_GA_MEASUREMENT_ID is set to a valid
// "G-XXXX" id at build time. With no (or an invalid) id, nothing below renders and no
// request to Google is ever made.

/** Event the footer "Cookie settings" button fires to reopen the banner. */
export const OPEN_CONSENT_EVENT = 'wm:open-cookie-settings';

/** localStorage key holding the visitor's choice. */
export const CONSENT_STORAGE_KEY = 'wm-analytics-consent';

export type ConsentChoice = 'granted' | 'denied';

/** Returns the trimmed id if it looks like a GA4 id (G-XXXX), otherwise ''. */
export function normalizeGaId(raw: string | undefined | null): string {
  const id = (raw ?? '').trim();
  return /^G-[A-Z0-9]+$/i.test(id) ? id.toUpperCase() : '';
}

/** The configured GA4 id, or '' when GA4 is switched off. Inlined at build time. */
export const GA_MEASUREMENT_ID = normalizeGaId(process.env.NEXT_PUBLIC_GA_MEASUREMENT_ID);

export function parseStoredChoice(value: string | null | undefined): ConsentChoice | null {
  return value === 'granted' || value === 'denied' ? value : null;
}

/** Google Consent Mode v2 defaults: everything denied until the visitor accepts. */
export const CONSENT_DEFAULT_SCRIPT =
  "window.dataLayer=window.dataLayer||[];function gtag(){dataLayer.push(arguments);}" +
  "gtag('consent','default',{ad_storage:'denied',ad_user_data:'denied',ad_personalization:'denied',analytics_storage:'denied'});";

export function gaScriptSrc(id: string): string {
  return 'https://www.googletagmanager.com/gtag/js?id=' + encodeURIComponent(id);
}
