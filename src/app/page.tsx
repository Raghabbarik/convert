import type { Metadata } from 'next';
import { HomeClient } from './home-client';

export const metadata: Metadata = {
  title: {
    absolute: 'Free Online File Converter – PDF & Image Tools | SmoothConvert',
  },
  description:
    'Convert PDF, JPG, PNG, Word, Excel and PowerPoint files online for free. Merge, split, compress and convert files easily with SmoothConvert.',
  keywords: [
    'Free Online File Converter',
    'PDF & Image Tools',
    'merge pdf',
    'compress pdf',
    'word to pdf',
    'excel to pdf',
    'pdf to jpg',
    'convert files online free',
    'smoothconvert',
  ],
  alternates: {
    canonical: 'https://smoothconvert.vercel.app/',
  },
  openGraph: {
    title: 'Free Online File Converter | SmoothConvert',
    description: 'Convert images, PDFs and documents online with free SmoothConvert tools.',
    url: 'https://smoothconvert.vercel.app/',
    type: 'website',
    siteName: 'SmoothConvert',
    images: [
      {
        url: '/icon.svg',
        width: 512,
        height: 512,
        alt: 'SmoothConvert - Free Online File Converter',
      },
    ],
  },
  twitter: {
    card: 'summary_large_image',
    title: 'Free Online File Converter | SmoothConvert',
    description: 'Convert images, PDFs and documents online with free SmoothConvert tools.',
    images: ['/icon.svg'],
  },
  robots: {
    index: true,
    follow: true,
  },
};

export default function Home() {
  return <HomeClient />;
}
