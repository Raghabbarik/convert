import type { Metadata } from 'next';
import { cn } from '@/lib/utils';
import { Footer } from '@/components/footer';
import { Toaster } from '@/components/ui/toaster';
import { FirebaseClientProvider } from '@/firebase';
import './globals.css';

const siteUrl = 'https://swiftconvert-five.vercel.app';

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl),
  title: {
    default: 'SmoothConvert — Free Online PDF & Image File Studio',
    template: '%s | SmoothConvert',
  },
  description:
    'Free, fast, and 100% private in-browser file studio. Merge, split, compress, edit, convert, watermark, and OCR PDFs and images with zero server uploads.',
  applicationName: 'SmoothConvert',
  keywords: [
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
    canonical: '/',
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
    url: siteUrl,
    siteName: 'SmoothConvert',
    title: 'SmoothConvert — Free Online PDF & Image File Studio',
    description:
      'Fast, free, and 100% private in-browser file studio. Merge, split, compress, edit, convert, and scan PDFs and images without server uploads.',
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
    title: 'SmoothConvert — Free Online PDF & Image File Studio',
    description:
      'Fast, free, and 100% private in-browser file studio. Zero server uploads, no file size limits, 100% free.',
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
  sameAs: [
    'https://twitter.com',
    'https://github.com',
  ],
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
                if (theme === 'dark' || (!theme && window.matchMedia('(prefers-color-scheme: dark)').matches)) {
                  document.documentElement.classList.add('dark');
                } else {
                  document.documentElement.classList.remove('dark');
                }
              } catch (e) {}
            `,
          }}
        />
        <meta name="google-adsense-account" content="ca-pub-9257577871235579" />
        <meta name="google-site-verification" content="dEpx0RjYdnIy8LOYYh55puh4VXF03qoQX5GzUcY2wSA" />
        <script
          async
          src="https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=ca-pub-9257577871235579"
          crossOrigin="anonymous"
        ></script>
      </head>
      <body className={cn('min-h-dvh bg-background font-body antialiased')}>
        <FirebaseClientProvider>
          <div className="relative flex min-h-dvh flex-col">
            <main className="flex-1">{children}</main>
            <Footer />
          </div>
          <Toaster />
        </FirebaseClientProvider>
      </body>
    </html>
  );
}
