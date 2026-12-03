import type { Metadata } from 'next';

// Canonical site origin. The apex (thewealthmodeler.com) redirects to www.
export const SITE_URL = 'https://www.thewealthmodeler.com';
export const SITE_NAME = 'The Wealth Modeler';

/** Default share image (1200×630), served from /public. */
export const OG_IMAGE_PATH = '/og-image.png';
export const OG_IMAGE = {
  url: OG_IMAGE_PATH,
  width: 1200,
  height: 630,
  alt: `${SITE_NAME} — free financial calculators for Ireland and the US`,
};

/** Open Graph + Twitter fields, including the default share image. */
export function socialMetadata(title: string, description: string, path: string): Pick<Metadata, 'openGraph' | 'twitter'> {
  return {
    openGraph: {
      title,
      description,
      url: path,
      siteName: SITE_NAME,
      type: 'website',
      images: [OG_IMAGE],
    },
    twitter: {
      card: 'summary_large_image',
      title,
      description,
      images: [OG_IMAGE_PATH],
    },
  };
}

/** Metadata for a non-calculator page: title, description, canonical, Open Graph, Twitter. */
export function pageMetadata({ title, description, path }: { title: string; description: string; path: string }): Metadata {
  return {
    title,
    description,
    alternates: { canonical: path },
    ...socialMetadata(title, description, path),
  };
}

/** Non-calculator public pages, listed in the sitemap. */
export const STATIC_PAGES: Array<{ path: string; priority: number }> = [
  { path: '/', priority: 1 },
  { path: '/about', priority: 0.5 },
  { path: '/privacy', priority: 0.3 },
];
