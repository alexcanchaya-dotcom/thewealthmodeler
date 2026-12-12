// Tests for the consent-gated GA4 setup. Run with npm test.
// Checks the id validation, that GA4 is off by default, that the banner/loader are wired
// consent-first, and that no personal name appears anywhere in the tracked source.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, writeFileSync, mkdtempSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { execSync } from 'node:child_process';
import ts from 'typescript';

const src = readFileSync('src/lib/ga4-consent.ts', 'utf8');
const out = ts.transpileModule(src, { compilerOptions: { module: ts.ModuleKind.ESNext, target: ts.ScriptTarget.ES2020 } }).outputText;
const file = join(mkdtempSync(join(tmpdir(), 'ga4-')), 'ga4-consent.mjs');
writeFileSync(file, out);
const m = await import(file);

const read = (p) => readFileSync(p, 'utf8');
const tracked = (dir) => execSync('git ls-files ' + dir, { encoding: 'utf8' }).trim().split('\n');

test('normalizeGaId accepts only G- ids and rejects everything else', () => {
  assert.equal(m.normalizeGaId('G-ABC123XYZ'), 'G-ABC123XYZ');
  assert.equal(m.normalizeGaId('  g-abc123  '), 'G-ABC123');
  for (const bad of [undefined, null, '', '   ', 'UA-12345-1', 'GTM-ABC', 'G-', 'G-AB C', 'XG-ABC', 'G-ABC;alert(1)', 'pub-123']) {
    assert.equal(m.normalizeGaId(bad), '', String(bad));
  }
});

test('GA4 is OFF by default: no id configured in the repo and the constant is empty', () => {
  assert.equal(process.env.NEXT_PUBLIC_GA_MEASUREMENT_ID ?? '', '', 'test env must not set a GA id');
  assert.equal(m.GA_MEASUREMENT_ID, '');
  for (const f of tracked('src')) {
    assert.ok(!/G-[A-Z0-9]{6,}/.test(read(f).replace(/G-XXXX/g, '')), 'hard-coded GA id in ' + f);
  }
});

test('stored choice parsing only accepts granted/denied', () => {
  assert.equal(m.parseStoredChoice('granted'), 'granted');
  assert.equal(m.parseStoredChoice('denied'), 'denied');
  for (const v of [null, undefined, '', 'yes', 'GRANTED']) assert.equal(m.parseStoredChoice(v), null);
});

test('Consent Mode v2 defaults deny analytics and ads', () => {
  const s = m.CONSENT_DEFAULT_SCRIPT;
  assert.match(s, /'consent','default'/);
  for (const k of ['analytics_storage', 'ad_storage', 'ad_user_data', 'ad_personalization']) {
    assert.ok(s.includes(k + ":'denied'"), k + ' not denied by default');
  }
  assert.ok(!/'granted'/.test(s));
});

test('loader renders nothing and loads nothing unless an id is configured', () => {
  const c = read('src/components/Ga4Consent.tsx');
  assert.match(c, /if \(!id \|\| !ready\) return null;/);
  assert.match(c, /choice === 'granted'\) loadGa4/);
  assert.ok(!/<script/i.test(c), 'no script tag in the component markup');
  assert.ok(!/googletagmanager/.test(read('src/app/layout.tsx')), 'layout must not load Google tags directly');
  assert.match(read('src/lib/ga4-consent.ts'), /googletagmanager\.com\/gtag\/js/);
});

test('banner has equal-prominence Accept and Reject, and the footer can reopen it', () => {
  const c = read('src/components/Ga4Consent.tsx');
  assert.match(c, /Reject analytics/);
  assert.match(c, /Accept analytics/);
  assert.equal((c.match(/className=\{button\}/g) || []).length, 2);
  assert.match(c, /decide\('denied'\)/);
  assert.match(c, /decide\('granted'\)/);
  const b = read('src/components/CookieSettingsButton.tsx');
  assert.match(b, /Cookie settings/);
  assert.match(b, /OPEN_CONSENT_EVENT/);
  assert.match(b, /if \(!GA_MEASUREMENT_ID\) return null;/);
  assert.match(read('src/components/Footer.tsx'), /<CookieSettingsButton \/>/);
  assert.match(read('src/app/layout.tsx'), /<Ga4Consent \/>/);
});

test('privacy page describes GA4 consent under the site brand', () => {
  const p = read('src/app/privacy/page.tsx');
  assert.match(p, /Google Analytics/);
  assert.match(p, /Cookie settings/);
  assert.match(p, /The Wealth Modeler/);
});

test('no personal name anywhere in tracked files', () => {
  const bad = new RegExp(['alek' + 'sander', 'can' + 'chaya', 'mca' + 'llen', 'al' + 'eks'].join('|'), 'i');
  const hits = [];
  for (const f of tracked('.')) {
    let text;
    try { text = read(f); } catch { continue; }
    if (bad.test(text)) hits.push(f);
  }
  assert.deepEqual(hits, []);
});
