import type { Metadata } from 'next';
import { cn } from '@/lib/utils';
import { Footer } from '@/components/footer';
import { MobileNav } from '@/components/mobile-nav';
import { Toaster } from '@/components/ui/toaster';
import { AdmobProvider } from '@/components/admob-provider';
import { BrandSplash } from '@/components/brand-splash';
import './globals.css';

const siteUrl = 'https://smoothconvert.vercel.app';

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl),
  title: {
    default: 'Free Online File Converter – PDF & Image Tools | SmoothConvert',
    template: '%s | SmoothConvert',
  },
  description:
    'Convert PDF, JPG, PNG, Word, Excel and PowerPoint files online for free. Merge, split, compress and convert files easily with SmoothConvert.',
  applicationName: 'SmoothConvert',
  keywords: [
    'Free Online File Converter',
    'pdf converter',
    'merge pdf online',
    'split pdf online',
    'compress pdf',
    'compress image',
    'resize image',
    'pdf to jpg',
    'jpg to pdf',
    'pdf to word',
    'word to pdf',
    'excel to pdf',
    'powerpoint to pdf',
    'ocr pdf',
    'edit pdf online',
    'add watermark to pdf',
    'free pdf tools',
    'online file studio',
    'private pdf editor',
  ],
  authors: [{ name: 'SmoothConvert Team' }],
  creator: 'SmoothConvert',
  publisher: 'SmoothConvert',
  alternates: {
    canonical: 'https://smoothconvert.vercel.app/',
  },
  robots: {
    index: true,
    follow: true,
    googleBot: {
      index: true,
      follow: true,
      'max-video-preview': -1,
      'max-image-preview': 'large',
      'max-snippet': -1,
    },
  },
  openGraph: {
    type: 'website',
    locale: 'en_US',
    url: 'https://smoothconvert.vercel.app/',
    siteName: 'SmoothConvert',
    title: 'Free Online File Converter | SmoothConvert',
    description: 'Convert images, PDFs and documents online with free SmoothConvert tools.',
    images: [
      {
        url: '/icon.svg',
        width: 512,
        height: 512,
        alt: 'SmoothConvert - Online File Studio Logo',
      },
    ],
  },
  twitter: {
    card: 'summary_large_image',
    title: 'Free Online File Converter | SmoothConvert',
    description: 'Convert images, PDFs and documents online with free SmoothConvert tools.',
    images: ['/icon.svg'],
  },
  icons: {
    icon: '/icon.svg',
    shortcut: '/icon.svg',
    apple: '/icon.svg',
  },
  verification: {
    google: process.env.NEXT_PUBLIC_GOOGLE_SITE_VERIFICATION || 'dEpx0RjYdnIy8LOYYh55puh4VXF03qoQX5GzUcY2wSA',
  },
};

const organizationJsonLd = {
  '@context': 'https://schema.org',
  '@type': 'Organization',
  name: 'SmoothConvert',
  url: siteUrl,
  logo: `${siteUrl}/icon.svg`,
  description: '100% private in-browser PDF and image processing tools. Free online converter without server uploads.',
};

const websiteJsonLd = {
  '@context': 'https://schema.org',
  '@type': 'WebSite',
  name: 'SmoothConvert',
  url: siteUrl,
  description: 'Free online PDF and image file studio. Merge, split, compress, and convert documents in your browser.',
  potentialAction: {
    '@type': 'SearchAction',
    target: {
      '@type': 'EntryPoint',
      urlTemplate: `${siteUrl}/?q={search_term_string}`,
    },
    'query-input': 'required name=search_term_string',
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" suppressHydrationWarning>
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        <link
          href="https://fonts.googleapis.com/css2?family=Roboto:wght@400;500;700&display=swap"
          rel="stylesheet"
        />
        <link
          href="https://fonts.googleapis.com/css2?family=Roboto+Slab:wght@700&display=swap"
          rel="stylesheet"
        />
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(organizationJsonLd) }}
        />
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(websiteJsonLd) }}
        />
        <script
          dangerouslySetInnerHTML={{
            __html: `
              try {
                const theme = localStorage.getItem('smoothconvert-theme') || localStorage.getItem('swiftconvert-theme');
                const isDark = theme === 'dark';
                if (isDark) {
                  document.documentElement.classList.add('dark');
                } else {
                  document.documentElement.classList.remove('dark');
                }
                const tcMeta = document.getElementById('theme-color-meta');
                if (tcMeta) tcMeta.content = isDark ? '#18181b' : '#f0f0f4';
                if (window.AndroidSystemBars) {
                  if (window.AndroidSystemBars.setSystemBars) {
                    window.AndroidSystemBars.setSystemBars(isDark);
                  }
                  if (window.AndroidSystemBars.getTopInset) {
                    const top = window.AndroidSystemBars.getTopInset();
                    const bottom = window.AndroidSystemBars.getBottomInset();
                    if (top > 0) document.documentElement.style.setProperty('--safe-area-inset-top', top + 'px');
                    if (bottom > 0) document.documentElement.style.setProperty('--safe-area-inset-bottom', bottom + 'px');
                  }
                }
              } catch (e) {}
            `,
          }}
        />
        <meta name="viewport" content="width=device-width, initial-scale=1, maximum-scale=5, viewport-fit=cover" />
        <meta name="mobile-web-app-capable" content="yes" />
        <meta name="apple-mobile-web-app-capable" content="yes" />
        <meta name="apple-mobile-web-app-status-bar-style" content="default" />
        <meta name="apple-mobile-web-app-title" content="SmoothConvert" />
        <meta name="theme-color" content="#f0f0f4" id="theme-color-meta" />
        <link rel="icon" type="image/svg+xml" href="/icon.svg" />
        <link rel="alternate icon" href="/favicon.ico" />
        <link rel="apple-touch-icon" href="/icon.svg" />
        <link rel="manifest" href="/manifest.json" />
        <meta name="google-adsense-account" content="ca-pub-9257577871235579" />
        <meta name="google-site-verification" content="dEpx0RjYdnIy8LOYYh55puh4VXF03qoQX5GzUcY2wSA" />
      </head>
      <body className={cn('min-h-dvh bg-background font-body antialiased')}>
        <BrandSplash />
        {/* Persistent frosted-glass status bar backdrop so page text blurs cleanly underneath system icons */}
        <div
          aria-hidden="true"
          style={{
            height: 'max(var(--safe-area-inset-top, 0px), env(safe-area-inset-top, 0px))',
            backdropFilter: 'blur(20px) saturate(160%)',
            WebkitBackdropFilter: 'blur(20px) saturate(160%)',
          }}
          className="fixed top-0 left-0 right-0 z-[45] pointer-events-none bg-background/75 supports-[backdrop-filter]:bg-background/65"
        />
        <div className="relative flex min-h-dvh flex-col pb-32 lg:pb-0">
          <main className="flex-1">{children}</main>
          <Footer />
        </div>
        <MobileNav />
        <Toaster />
        <AdmobProvider />
      </body>
    </html>
  );
}
