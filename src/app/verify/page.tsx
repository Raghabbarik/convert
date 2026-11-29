import React, { Suspense } from 'react';
import type { Metadata } from 'next';
import { Header } from '@/components/header';
import { VerifyClient } from './verify-client';

export const metadata: Metadata = {
  title: 'Official Document Verification | SmoothConvert',
  description: 'Instant verification of official certificates and documents with complete privacy.',
  robots: {
    index: false,
    follow: true,
  },
};

export default function VerifyPage() {
  return (
    <>
      <Header />
      <main className="min-h-screen bg-muted/20 pt-6 pb-28 px-4 sm:px-6 sm:py-14">
        <Suspense fallback={<div className="text-center py-12 text-sm text-muted-foreground">Loading verification...</div>}>
          <VerifyClient />
        </Suspense>
      </main>
    </>
  );
}
