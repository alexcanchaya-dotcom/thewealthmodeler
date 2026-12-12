'use client';

import { GA_MEASUREMENT_ID, OPEN_CONSENT_EVENT } from '@/lib/ga4-consent';

// Footer "Cookie settings" link. Only shown when GA4 is configured, because otherwise
// the site sets no analytics cookies and there is nothing to change.
export default function CookieSettingsButton() {
  if (!GA_MEASUREMENT_ID) return null;
  return (
    <button
      type="button"
      className="tap-target hover:text-primary"
      onClick={() => window.dispatchEvent(new Event(OPEN_CONSENT_EVENT))}
    >
      Cookie settings
    </button>
  );
}
