import React from 'react';
import type { Metadata } from 'next';
import Link from 'next/link';
import { getQrFile } from '@/lib/qr-file-store';
import { QrFileViewerClient } from './client-view';
import { Button } from '@/components/ui/button';
import { BrandLogo } from '@/components/brand-logo';
import { AlertCircle, ArrowLeft } from 'lucide-react';

interface QrViewPageProps {
  params: Promise<{
    id: string;
  }>;
}

export async function generateMetadata({ params }: QrViewPageProps): Promise<Metadata> {
  const { id } = await params;
  const file = await getQrFile(id);

  if (!file) {
    return {
      title: 'File Not Found | SmoothConvert QR Viewer',
      robots: { index: false, follow: false },
    };
  }

  return {
    title: `${file.name} | SmoothConvert Scanned File Viewer`,
    description: `View and download ${file.name} scanned via QR Code on SmoothConvert.`,
    robots: { index: false, follow: true },
  };
}

export default async function QrViewPage({ params }: QrViewPageProps) {
  const { id } = await params;
  const file = await getQrFile(id);

  if (!file) {
    return (
      <div className="min-h-screen bg-muted/20 flex flex-col">
        <header className="border-b bg-card/80 backdrop-blur-md h-16 flex items-center px-4">
          <div className="container mx-auto max-w-4xl flex items-center">
            <Link href="/" className="flex items-center gap-2">
              <BrandLogo size={28} />
              <span className="font-extrabold text-lg tracking-tight">
                <span>Smooth</span>
                <span className="text-primary bg-clip-text text-transparent bg-gradient-to-r from-primary to-indigo-500">
                  Convert
                </span>
              </span>
            </Link>
          </div>
        </header>

        <main className="flex-1 flex items-center justify-center p-4">
          <div className="max-w-md w-full bg-card border rounded-3xl p-8 text-center space-y-4 shadow-xl">
            <div className="w-16 h-16 rounded-full bg-destructive/10 text-destructive flex items-center justify-center mx-auto">
              <AlertCircle className="w-8 h-8" />
            </div>
            <h1 className="text-xl font-bold tracking-tight">File Not Found</h1>
            <p className="text-xs text-muted-foreground leading-relaxed">
              This shared QR file link is either invalid or has expired. Please ask the sender to generate a new QR code.
            </p>
            <div className="pt-2">
              <Button asChild className="w-full gap-2 rounded-xl">
                <Link href="/">
                  <ArrowLeft className="w-4 h-4" />
                  Go to SmoothConvert Home
                </Link>
              </Button>
            </div>
          </div>
        </main>
      </div>
    );
  }

  return <QrFileViewerClient file={file} />;
}
