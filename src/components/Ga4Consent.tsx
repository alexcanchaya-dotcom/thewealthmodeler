'use client';

import { useEffect, useState, useSyncExternalStore } from 'react';
import Link from 'next/link';
import {
  CONSENT_DEFAULT_SCRIPT,
  CONSENT_STORAGE_KEY,
  ConsentChoice,
  GA_MEASUREMENT_ID,
  OPEN_CONSENT_EVENT,
  gaScriptSrc,
  parseStoredChoice,
} from '@/lib/ga4-consent';

declare global {
  interface Window {
    dataLayer?: unknown[];
    gtag?: (...args: unknown[]) => void;
  }
}

// The stored choice lives in localStorage. Components read it through useSyncExternalStore,
// so the server render and the first client render agree (both see "not ready").
const listeners = new Set<() => void>();
// Used when localStorage is unavailable: the choice lasts for this page view only.
let memoryChoice: ConsentChoice | null = null;

function readChoice(): ConsentChoice | null {
  if (memoryChoice) return memoryChoice;
  try {
    return parseStoredChoice(window.localStorage.getItem(CONSENT_STORAGE_KEY));
  } catch {
    return null;
  }
}

function storeChoice(choice: ConsentChoice) {
  memoryChoice = choice;
  try {
    window.localStorage.setItem(CONSENT_STORAGE_KEY, choice);
  } catch {
    /* storage blocked */
  }
  listeners.forEach((l) => l());
}

function subscribe(cb: () => void) {
  listeners.add(cb);
  window.addEventListener('storage', cb);
  return () => {
    listeners.delete(cb);
    window.removeEventListener('storage', cb);
  };
}

const clientSnapshot = (): string => readChoice() ?? 'none';
const serverSnapshot = (): string => 'ssr';

// Loads gtag.js once, after consent. Consent Mode defaults are set to denied first.
function loadGa4(id: string) {
  if (document.getElementById('wm-ga4-loader')) {
    window.gtag?.('consent', 'update', { analytics_storage: 'granted' });
    return;
  }
  const defaults = document.createElement('script');
  defaults.id = 'wm-ga4-consent-default';
  defaults.text = CONSENT_DEFAULT_SCRIPT;
  document.head.appendChild(defaults);
  window.gtag?.('consent', 'update', { analytics_storage: 'granted' });

  const loader = document.createElement('script');
  loader.id = 'wm-ga4-loader';
  loader.async = true;
  loader.src = gaScriptSrc(id);
  document.head.appendChild(loader);

  window.gtag?.('js', new Date());
  window.gtag?.('config', id);
}

// Removes GA cookies and stops collection when consent is withdrawn.
function disableGa4(id: string) {
  (window as unknown as Record<string, unknown>)['ga-disable-' + id] = true;
  window.gtag?.('consent', 'update', { analytics_storage: 'denied' });
  const host = window.location.hostname;
  for (const c of document.cookie.split(';')) {
    const name = c.split('=')[0].trim();
    if (name === '_ga' || name.startsWith('_ga_')) {
      for (const domain of ['', host, '.' + host]) {
        document.cookie = name + '=; Max-Age=0; path=/' + (domain ? '; domain=' + domain : '');
      }
    }
  }
}

/**
 * Consent banner + GA4 loader. Renders nothing at all unless a valid GA4 id is configured.
 * GA4 stays off until the visitor presses "Accept analytics".
 */
export default function Ga4Consent() {
  const id = GA_MEASUREMENT_ID;
  const stored = useSyncExternalStore(subscribe, clientSnapshot, serverSnapshot);
  // null = banner follows the stored choice; true/false = opened or closed by the visitor.
  const [override, setOverride] = useState<boolean | null>(null);

  const ready = stored !== 'ssr';
  const choice = parseStoredChoice(stored);

  useEffect(() => {
    if (id && choice === 'granted') loadGa4(id);
  }, [id, choice]);

  useEffect(() => {
    if (!id) return;
    const reopen = () => setOverride(true);
    window.addEventListener(OPEN_CONSENT_EVENT, reopen);
    return () => window.removeEventListener(OPEN_CONSENT_EVENT, reopen);
  }, [id]);

  if (!id || !ready) return null;

  const open = override ?? choice === null;
  if (!open) return null;

  const decide = (next: ConsentChoice) => {
    storeChoice(next);
    setOverride(false);
    if (next === 'granted') loadGa4(id);
    else disableGa4(id);
  };

  const button =
    'min-h-[44px] flex-1 rounded-lg border border-glass-line px-4 py-2 text-sm font-semibold text-white transition hover:bg-white/10 focus-visible:outline focus-visible:outline-2 focus-visible:outline-white';

  return (
    <div
      role="dialog"
      aria-modal="false"
      aria-labelledby="wm-consent-title"
      className="fixed inset-x-3 bottom-3 z-50 mx-auto max-w-2xl rounded-card border border-glass-line bg-night-deep/95 p-5 text-ink-body shadow-card backdrop-blur-md"
    >
      <h2 id="wm-consent-title" className="mb-2 text-base font-semibold text-white">
        Cookies for analytics
      </h2>
      <p className="mb-4 text-sm">
        We would like to use Google Analytics to count visits and see which calculators are useful. It sets cookies only
        if you accept. If you reject, no analytics cookies are set. You can change your choice at any time with
        &quot;Cookie settings&quot; at the bottom of every page.{' '}
        <Link href="/privacy" className="underline hover:text-primary">
          Privacy policy
        </Link>
        {choice ? ' Your current choice: ' + (choice === 'granted' ? 'accepted.' : 'rejected.') : ''}
      </p>
      <div className="flex flex-col gap-3 sm:flex-row">
        <button type="button" className={button} onClick={() => decide('denied')}>
          Reject analytics
        </button>
        <button type="button" className={button} onClick={() => decide('granted')}>
          Accept analytics
        </button>
      </div>
    </div>
  );
}
