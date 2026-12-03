// Fails if the default Open Graph image is missing, the wrong size, or not
// wired into pageMetadata / calcMetadata / the root layout. Runs as `npm test`.
import { readFileSync, existsSync } from 'node:fs';
import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { join } from 'node:path';

const OG_PATH = 'public/og-image.png';
const OG_URL = '/og-image.png';
const WIDTH = 1200;
const HEIGHT = 630;

function pngSize(buf) {
  if (buf.length < 24 || buf.subarray(0, 8).toString('binary') !== '\x89PNG\r\n\x1a\n') {
    throw new Error('not a PNG');
  }
  return { width: buf.readUInt32BE(16), height: buf.readUInt32BE(20) };
}

describe('Open Graph share image', () => {
  it('ships a 1200×630 PNG at public/og-image.png', () => {
    assert.ok(existsSync(OG_PATH), `${OG_PATH} is missing`);
    const size = pngSize(readFileSync(OG_PATH));
    assert.equal(size.width, WIDTH);
    assert.equal(size.height, HEIGHT);
  });

  it('defines OG_IMAGE_PATH and includes the image in pageMetadata / socialMetadata', () => {
    const src = readFileSync('src/lib/site.ts', 'utf8');
    assert.match(src, /export const OG_IMAGE_PATH = '\/og-image\.png'/);
    assert.match(src, /export const OG_IMAGE =/);
    assert.match(src, /width:\s*1200/);
    assert.match(src, /height:\s*630/);
    assert.match(src, /images:\s*\[OG_IMAGE\]/);
    assert.match(src, /card:\s*'summary_large_image'/);
    assert.match(src, /images:\s*\[OG_IMAGE_PATH\]/);
    assert.match(src, /\.\.\.socialMetadata\(title, description, path\)/);
  });

  it('includes the image in calcMetadata so every calculator page inherits it', () => {
    const src = readFileSync('src/lib/calculator-registry.ts', 'utf8');
    assert.match(src, /images:\s*\[OG_IMAGE\]/);
    assert.match(src, /card:\s*'summary_large_image'/);
    assert.match(src, /images:\s*\[OG_IMAGE_PATH\]/);
    assert.match(src, /import \{ OG_IMAGE, OG_IMAGE_PATH, SITE_NAME, SITE_URL \} from '@\/lib\/site'/);
  });

  it('sets a default image on the root layout metadata', () => {
    const src = readFileSync('src/app/layout.tsx', 'utf8');
    assert.match(src, /images:\s*\[OG_IMAGE\]/);
    assert.match(src, /card:\s*'summary_large_image'/);
    assert.match(src, /images:\s*\[OG_IMAGE_PATH\]/);
  });
});
