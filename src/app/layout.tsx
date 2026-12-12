import './globals.css';
import type { Metadata } from 'next';
import { Inter } from 'next/font/google';
import { Analytics } from '@vercel/analytics/next';
import Navbar from '@/components/Navbar';
import Footer from '@/components/Footer';
import Ga4Consent from '@/components/Ga4Consent';
import { SITE_NAME, SITE_URL } from '@/lib/site';

const inter = Inter({ subsets: ['latin'] });

// Defaults only. Every page sets its own title, description and canonical.
export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: 'The Wealth Modeler - Investment & FIRE Calculator',
  description:
    'Free investment calculators for retirement planning and FIRE strategies. Calculate compound interest, FIRE numbers, and retirement savings.',
  keywords: ['retirement calculator', 'FIRE calculator', 'investment calculator', 'compound interest', 'financial independence'],
  openGraph: {
    title: SITE_NAME,
    description: 'Model your financial future with free calculators',
    siteName: SITE_NAME,
    type: 'website',
  },
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en">
      <body className={`${inter.className} text-ink-body antialiased`}>
        <Navbar />
        <main className="fade-in mx-auto max-w-6xl px-4 pb-12 pt-10 md:pt-14">{children}</main>
        <Footer />
        <Analytics />
        {/* GA4 + consent banner. Renders nothing unless NEXT_PUBLIC_GA_MEASUREMENT_ID is set. */}
        <Ga4Consent />
      </body>
    </html>
  );
}
