'use client';

import React, { Suspense, useEffect, useState } from 'react';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { BrandLogo } from '@/components/brand-logo';
import { BrandWordmark } from '@/components/brand-wordmark';
import { ThemeToggle } from '@/components/theme-toggle';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import {
  Download,
  Share2,
  FileText,
  Image as ImageIcon,
  ExternalLink,
  ShieldCheck,
  ArrowLeft,
  Check,
  ZoomIn,
  Loader2,
} from 'lucide-react';
import { decodeBrandedViewerToken, resolveShortUrlToStorage } from '@/lib/supabase-qr';
import { downloadFile, openInExternalBrowser } from '@/lib/download-manager';

function ViewerContent() {
  const searchParams = useSearchParams();
  const docParam = searchParams.get('doc');
  const directSrc = searchParams.get('src');
  const directName = searchParams.get('name');
  const directType = searchParams.get('type');

  const [fileData, setFileData] = useState<{
    url: string;
    fallbackUrl?: string;
    fileName: string;
    mimeType: string;
  } | null>(null);
  const [displayUrl, setDisplayUrl] = useState<string>('');
  const [isLoading, setIsLoading] = useState(true);
  const [loadFailed, setLoadFailed] = useState(false);
  const [copied, setCopied] = useState(false);
  const [isZoomed, setIsZoomed] = useState(false);

  useEffect(() => {
    let cancelled = false;
    let resolvedData: { url: string; fallbackUrl?: string; fileName: string; mimeType: string } | null = null;

    // 1. Clean short URL path: /<code>/<filename> (e.g. /c1mhe296/photo.webp)
    const pathname = typeof window !== 'undefined' ? window.location.pathname : '';
    const shortMatch = /^\/([A-Za-z0-9]{7,24})\/([^/?#]+)\/?$/.exec(pathname);

    if (shortMatch) {
      const shortCode = shortMatch[1];
      const rawFileName = decodeURIComponent(shortMatch[2]);
      resolvedData = resolveShortUrlToStorage(shortCode, rawFileName);
    } else if (docParam) {
      resolvedData = decodeBrandedViewerToken(docParam);
    } else if (directSrc) {
      resolvedData = {
        url: directSrc,
        fileName: directName || 'document',
        mimeType: directType || 'image/jpeg',
      };
    }

    if (!resolvedData) {
      setIsLoading(false);
      return;
    }

    setFileData(resolvedData);
    setLoadFailed(false);

    // Clean legacy query strings from address bar while keeping short /<code>/<filename> paths intact
    if (!shortMatch && typeof window !== 'undefined' && window.location.search) {
      try {
        window.history.replaceState({}, document.title, window.location.pathname);
      } catch {
        // Safe fallback
      }
    }

    const loadBlob = async () => {
      const candidates = [resolvedData!.url, resolvedData!.fallbackUrl].filter(Boolean) as string[];
      for (const candidate of candidates) {
        try {
          const res = await fetch(candidate);
          if (!res.ok) continue;
          const blob = await res.blob();
          if (blob.size === 0 || blob.type.includes('text/html') || blob.type.includes('application/json')) {
            continue;
          }
          if (!cancelled) {
            setDisplayUrl(URL.createObjectURL(blob));
            setIsLoading(false);
          }
          return;
        } catch {
          // Try next candidate
        }
      }
      if (!cancelled) {
        setDisplayUrl(resolvedData!.fallbackUrl || resolvedData!.url);
        setIsLoading(false);
      }
    };

    loadBlob();
    return () => {
      cancelled = true;
    };
  }, [docParam, directSrc, directName, directType]);

  const handleDownload = async () => {
    if (!fileData) return;
    await downloadFile(displayUrl || fileData.url, fileData.fileName);
  };

  const handleShare = async () => {
    if (typeof navigator !== 'undefined' && navigator.share) {
      try {
        await navigator.share({
          title: fileData?.fileName || 'SmoothConvert Document',
          url: window.location.href,
        });
        return;
      } catch {
        // Fallback to copy link
      }
    }
    if (typeof navigator !== 'undefined' && navigator.clipboard) {
      await navigator.clipboard.writeText(window.location.href);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    }
  };

  const isImage = fileData?.mimeType.startsWith('image/') || /\.(webp|jpg|jpeg|png|gif|svg)$/i.test(fileData?.fileName || '');
  const isPdf = fileData?.mimeType.includes('pdf') || /\.pdf$/i.test(fileData?.fileName || '');

  return (
    <div className="min-h-screen bg-background text-foreground flex flex-col justify-between">
      {/* Top Header */}
      <header className="sticky top-0 z-40 border-b border-border/80 bg-background/95 backdrop-blur-md px-4 py-3">
        <div className="container max-w-4xl mx-auto flex items-center justify-between">
          <Link href="/" className="flex items-center gap-2 group">
            <BrandLogo size={32} className="w-8 h-8 group-hover:scale-105 transition-transform shadow-xs" />
            <BrandWordmark className="text-lg" />
          </Link>

          <div className="flex items-center gap-2">
            <Button
              variant="outline"
              size="sm"
              onClick={handleShare}
              className="h-8 text-xs rounded-xl gap-1.5"
            >
              {copied ? <Check className="w-3.5 h-3.5 text-emerald-500" /> : <Share2 className="w-3.5 h-3.5" />}
              <span>{copied ? 'Copied' : 'Share'}</span>
            </Button>
            <ThemeToggle />
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="container max-w-3xl mx-auto px-4 py-6 sm:py-8 flex-1 flex flex-col items-center justify-center">
        {isLoading ? (
          <div className="flex flex-col items-center gap-3 py-20 text-muted-foreground">
            <Loader2 className="w-8 h-8 animate-spin text-primary" />
            <p className="text-sm font-medium">Loading document securely...</p>
          </div>
        ) : !fileData ? (
          <Card className="w-full max-w-md p-6 text-center space-y-4 border-border/80">
            <div className="w-12 h-12 rounded-2xl bg-destructive/10 text-destructive flex items-center justify-center mx-auto">
              <FileText className="w-6 h-6" />
            </div>
            <h2 className="text-lg font-bold">Document Link Expired or Invalid</h2>
            <p className="text-xs text-muted-foreground leading-relaxed">
              The QR link parameters could not be resolved. Please generate a new QR code using SmoothConvert.
            </p>
            <Button asChild className="w-full rounded-xl">
              <Link href="/qr-generator">Create New QR Code</Link>
            </Button>
          </Card>
        ) : (
          <div className="w-full space-y-4 animate-in fade-in zoom-in-95 duration-200">
            {/* File Info Header Bar */}
            <div className="flex items-center justify-between gap-3 p-3 sm:p-4 rounded-2xl bg-card border border-border/80 shadow-xs">
              <div className="flex items-center gap-3 min-w-0">
                <div className="w-10 h-10 rounded-xl bg-primary/10 text-primary flex items-center justify-center shrink-0">
                  {isImage ? <ImageIcon className="w-5 h-5" /> : <FileText className="w-5 h-5" />}
                </div>
                <div className="min-w-0">
                  <h1 className="text-sm sm:text-base font-bold truncate text-foreground">
                    {fileData.fileName}
                  </h1>
                  <div className="flex items-center gap-1.5 mt-0.5">
                    <Badge variant="secondary" className="text-[10px] px-1.5 py-0 uppercase font-semibold">
                      {isImage ? 'HD Image' : isPdf ? 'PDF Document' : 'File'}
                    </Badge>
                    <span className="text-[11px] text-muted-foreground flex items-center gap-1">
                      <ShieldCheck className="w-3 h-3 text-emerald-500" /> Secure Cloud Delivery
                    </span>
                  </div>
                </div>
              </div>

              <Button
                onClick={handleDownload}
                size="sm"
                className="rounded-xl gap-1.5 font-semibold shrink-0 shadow-sm"
              >
                <Download className="w-4 h-4" />
                <span className="hidden sm:inline">Download</span>
              </Button>
            </div>

            {/* Preview Box */}
            <Card className="overflow-hidden border-border/80 shadow-md bg-card/60 backdrop-blur-xs">
              <CardContent className="p-3 sm:p-6 flex flex-col items-center justify-center min-h-[340px]">
                {loadFailed ? (
                  <div className="text-center py-10 space-y-3">
                    <div className="w-12 h-12 rounded-2xl bg-destructive/10 text-destructive flex items-center justify-center mx-auto">
                      <FileText className="w-6 h-6" />
                    </div>
                    <p className="text-sm font-bold">Could not load hosted image</p>
                    <p className="text-xs text-muted-foreground max-w-sm mx-auto">
                      This short link may have expired or is temporarily unreachable. Try uploading again in SmoothConvert.
                    </p>
                    <Button asChild size="sm" className="rounded-xl">
                      <Link href="/host-image-to-url">Upload New File</Link>
                    </Button>
                  </div>
                ) : isImage ? (
                  <div className="relative w-full flex flex-col items-center">
                    <div
                      onClick={() => setIsZoomed(!isZoomed)}
                      className={`relative cursor-zoom-in transition-transform duration-200 rounded-xl overflow-hidden border border-border/60 bg-muted/20 ${
                        isZoomed ? 'scale-105 shadow-2xl' : 'hover:scale-[1.01]'
                      }`}
                    >
                      <img
                        src={displayUrl || fileData.url}
                        alt={fileData.fileName}
                        draggable={false}
                        onContextMenu={e => e.preventDefault()}
                        onError={() => {
                          if (fileData.fallbackUrl && displayUrl !== fileData.fallbackUrl) {
                            setDisplayUrl(fileData.fallbackUrl);
                          } else {
                            setLoadFailed(true);
                          }
                        }}
                        className="max-h-[65vh] w-auto max-w-full object-contain mx-auto rounded-lg select-none"
                      />
                    </div>
                    <p className="text-[11px] text-muted-foreground mt-3 flex items-center gap-1">
                      <ZoomIn className="w-3 h-3" /> Tap image to toggle zoom
                    </p>
                  </div>
                ) : isPdf ? (
                  <div className="w-full space-y-3">
                    <iframe
                      src={displayUrl || fileData.url}
                      className="w-full h-[65vh] rounded-xl border border-border/80 bg-background"
                      title={fileData.fileName}
                    />
                    <div className="text-center">
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => {
                          const target = displayUrl || fileData.url;
                          if (target) {
                            openInExternalBrowser(target);
                          }
                        }}
                        className="rounded-xl text-xs gap-1.5"
                      >
                        <ExternalLink className="w-3.5 h-3.5" /> Open in Chrome Tab
                      </Button>
                    </div>
                  </div>
                ) : (
                  <div className="text-center py-12 space-y-3">
                    <FileText className="w-14 h-14 text-muted-foreground mx-auto" />
                    <p className="text-sm font-semibold">{fileData.fileName}</p>
                    <Button onClick={handleDownload} className="rounded-xl gap-2">
                      <Download className="w-4 h-4" /> Download to View
                    </Button>
                  </div>
                )}
              </CardContent>
            </Card>

            {/* Bottom Actions Card */}
            <div className="p-4 rounded-2xl border border-primary/20 bg-primary/5 flex flex-col sm:flex-row items-center justify-between gap-3 text-center sm:text-left">
              <div>
                <p className="text-xs font-bold text-foreground">
                  Want to convert, compress, or edit this file?
                </p>
                <p className="text-[11px] text-muted-foreground">
                  SmoothConvert provides 35+ free, private, in-browser PDF & image tools.
                </p>
              </div>
              <Button asChild size="sm" variant="default" className="rounded-xl font-semibold shrink-0">
                <Link href="/" className="gap-1.5">
                  <ArrowLeft className="w-3.5 h-3.5" /> Explore All Tools
                </Link>
              </Button>
            </div>
          </div>
        )}
      </main>

      {/* Footer */}
      <footer className="border-t border-border/80 py-4 text-center text-xs text-muted-foreground bg-background">
        <p>
          Powered by{' '}
          <a
            href="https://www.raghabportfolio.in/"
            target="_blank"
            rel="noopener noreferrer"
            className="font-semibold text-foreground hover:text-primary underline underline-offset-4 transition-colors"
          >
            Raghab
          </a>{' '}
          • 100% Private Cloud Delivery
        </p>
      </footer>
    </div>
  );
}

export default function DocumentViewerPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen flex items-center justify-center bg-background text-foreground">
          <Loader2 className="w-8 h-8 animate-spin text-primary" />
        </div>
      }
    >
      <ViewerContent />
    </Suspense>
  );
}
