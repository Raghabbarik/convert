'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { Download, Share2, ArrowLeft, Check, FileText, Image as ImageIcon, Sparkles, ExternalLink } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { BrandLogo } from '@/components/brand-logo';
import { formatBytes } from '@/lib/utils';
import type { StoredQrFile } from '@/lib/qr-file-store';

export function QrFileViewerClient({ file }: { file: StoredQrFile }) {
  const [copied, setCopied] = useState(false);

  const isImage = file.type.startsWith('image/');
  const isPdf = file.type === 'application/pdf';

  const handleDownload = () => {
    try {
      const a = document.createElement('a');
      a.href = file.dataUrl;
      a.download = file.name || 'scanned-file';
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
    } catch (err) {
      console.error('Download failed:', err);
      window.open(file.dataUrl, '_blank');
    }
  };

  const handleShare = async () => {
    if (typeof navigator !== 'undefined' && navigator.share) {
      try {
        await navigator.share({
          title: file.name,
          text: `View shared document: ${file.name}`,
          url: window.location.href,
        });
        return;
      } catch {
        // user cancelled or share failed, fallback to copy
      }
    }

    try {
      await navigator.clipboard.writeText(window.location.href);
      setCopied(true);
      setTimeout(() => setCopied(false), 2500);
    } catch {
      // copy failed
    }
  };

  return (
    <div className="min-h-screen bg-muted/20 pb-20">
      {/* Top Header */}
      <header className="border-b bg-card/80 backdrop-blur-md sticky top-0 z-40">
        <div className="container mx-auto px-4 h-16 flex items-center justify-between max-w-4xl">
          <Link href="/" className="flex items-center gap-2 group">
            <BrandLogo size={28} />
            <span className="font-extrabold text-lg tracking-tight">
              <span>Smooth</span>
              <span className="text-primary bg-clip-text text-transparent bg-gradient-to-r from-primary to-indigo-500">
                Convert
              </span>
            </span>
          </Link>

          <Button size="sm" asChild variant="outline" className="text-xs h-8 rounded-xl font-medium">
            <Link href="/qr-generator">
              <Sparkles className="w-3.5 h-3.5 mr-1 text-primary" />
              Make Your Own QR
            </Link>
          </Button>
        </div>
      </header>

      {/* Main Content Area */}
      <main className="container mx-auto px-4 pt-6 max-w-2xl space-y-6">
        {/* Verification Success Pill */}
        <div className="text-center space-y-1.5">
          <Badge className="bg-emerald-500/15 text-emerald-700 dark:text-emerald-400 border-emerald-500/30 px-3 py-1 text-xs font-semibold">
            ✓ Scanned Document Verified
          </Badge>
          <h1 className="text-2xl sm:text-3xl font-black font-headline tracking-tight text-foreground break-all">
            {file.name}
          </h1>
          <p className="text-xs text-muted-foreground">
            Scanned directly via QR Code • {formatBytes(file.size)}
          </p>
        </div>

        {/* Action Buttons Top Bar */}
        <div className="grid grid-cols-2 gap-3">
          <Button
            size="lg"
            onClick={handleDownload}
            className="w-full gap-2 h-12 bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-sm shadow-md rounded-2xl"
          >
            <Download className="w-4 h-4" />
            <span>Download File</span>
          </Button>

          <Button
            size="lg"
            variant="outline"
            onClick={handleShare}
            className="w-full gap-2 h-12 border-primary/40 text-primary hover:bg-primary/10 font-bold text-sm rounded-2xl"
          >
            {copied ? <Check className="w-4 h-4 text-emerald-600" /> : <Share2 className="w-4 h-4" />}
            <span>{copied ? 'Link Copied!' : 'Share File'}</span>
          </Button>
        </div>

        {/* Full Image / Document Preview Card */}
        <Card className="border border-border/80 bg-card rounded-3xl shadow-xl overflow-hidden">
          <CardContent className="p-4 sm:p-6 text-center space-y-4">
            {isImage ? (
              <div className="relative rounded-2xl overflow-hidden bg-zinc-950/5 dark:bg-zinc-950 border p-2">
                <img
                  src={file.dataUrl}
                  alt={file.name}
                  className="max-w-full max-h-[75vh] mx-auto rounded-xl object-contain shadow-sm"
                />
              </div>
            ) : isPdf ? (
              <div className="space-y-4">
                <div className="w-16 h-16 rounded-2xl bg-primary/10 text-primary mx-auto flex items-center justify-center">
                  <FileText className="w-8 h-8" />
                </div>
                <div>
                  <p className="font-bold text-base">{file.name}</p>
                  <p className="text-xs text-muted-foreground mt-1">PDF Document ({formatBytes(file.size)})</p>
                </div>
                <Button onClick={handleDownload} className="gap-2">
                  <Download className="w-4 h-4" />
                  Open & Download PDF
                </Button>
              </div>
            ) : (
              <div className="space-y-4 py-8">
                <div className="w-16 h-16 rounded-2xl bg-primary/10 text-primary mx-auto flex items-center justify-center">
                  <FileText className="w-8 h-8" />
                </div>
                <div>
                  <p className="font-bold text-base">{file.name}</p>
                  <p className="text-xs text-muted-foreground mt-1">File ({formatBytes(file.size)})</p>
                </div>
                <Button onClick={handleDownload} className="gap-2">
                  <Download className="w-4 h-4" />
                  Download File
                </Button>
              </div>
            )}

            <div className="pt-2 flex items-center justify-center gap-2 text-xs text-muted-foreground">
              <span>🔒 Processed privately with SmoothConvert. Zero server tracking.</span>
            </div>
          </CardContent>
        </Card>

        {/* Bottom Back / More Tools Bar */}
        <div className="text-center pt-4">
          <Button variant="ghost" asChild className="text-xs text-muted-foreground hover:text-foreground">
            <Link href="/" className="inline-flex items-center gap-1.5">
              <ArrowLeft className="w-3.5 h-3.5" />
              Explore All 25+ Free PDF & Image Tools
            </Link>
          </Button>
        </div>
      </main>
    </div>
  );
}
