'use client';

import React, { useEffect, useRef, useState, useCallback } from 'react';
import { Html5Qrcode, Html5QrcodeSupportedFormats } from 'html5-qrcode';
import { Button } from '@/components/ui/button';
import {
  Camera,
  Upload,
  AlertCircle,
  ExternalLink,
  Copy,
  RefreshCw,
  CheckCircle2,
  Sparkles,
  SwitchCamera,
  QrCode,
  Link as LinkIcon,
  X,
  ShieldCheck,
  Zap,
} from 'lucide-react';
import { useRouter } from 'next/navigation';
import { useToast } from '@/hooks/use-toast';

interface CertificateScannerProps {
  onScanResult?: (data: string, sig: string) => void;
  className?: string;
  autoStart?: boolean;
}

export function CertificateScanner({
  onScanResult,
  className,
  autoStart = true,
}: CertificateScannerProps) {
  const router = useRouter();
  const { toast } = useToast();

  const scannerRef = useRef<Html5Qrcode | null>(null);
  const containerId = 'smoothconvert-qr-reader-container';
  const fileInputRef = useRef<HTMLInputElement>(null);
  const nativeCameraInputRef = useRef<HTMLInputElement>(null);
  const isStartingRef = useRef(false);

  const [isStarting, setIsStarting] = useState(false);
  const [isScanning, setIsScanning] = useState(false);
  const [cameraError, setCameraError] = useState<string | null>(null);
  const [scannedResult, setScannedResult] = useState<string | null>(null);
  const [isProcessingFile, setIsProcessingFile] = useState(false);
  const [facingMode, setFacingMode] = useState<'environment' | 'user'>('environment');

  // Synthetic audio beep notification on successful scan
  const playBeep = () => {
    try {
      const AudioCtx = window.AudioContext || (window as any).webkitAudioContext;
      if (!AudioCtx) return;
      const ctx = new AudioCtx();
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(880, ctx.currentTime);
      gain.gain.setValueAtTime(0.2, ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.01, ctx.currentTime + 0.18);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start();
      osc.stop(ctx.currentTime + 0.18);
    } catch {}
  };

  // Process decoded QR text
  const handleDecodedText = useCallback(
    (decodedText: string) => {
      playBeep();
      if (typeof navigator !== 'undefined' && navigator.vibrate) {
        try {
          navigator.vibrate([100, 50, 100]);
        } catch {}
      }

      setScannedResult(decodedText);

      // Stop camera once scanned to save battery and freeze view
      if (scannerRef.current) {
        try {
          if (scannerRef.current.isScanning) {
            scannerRef.current.stop().catch(() => {});
          }
        } catch {}
        setIsScanning(false);
      }

      // Check if it is a certificate verification URL
      let urlObj: URL | null = null;
      try {
        urlObj = new URL(decodedText);
      } catch {
        if (decodedText.includes('verify?') || decodedText.startsWith('/verify')) {
          urlObj = new URL(decodedText, 'https://smoothconvert.vercel.app');
        }
      }

      if (urlObj && urlObj.searchParams.has('data') && urlObj.searchParams.has('sig')) {
        const data = urlObj.searchParams.get('data')!;
        const sig = urlObj.searchParams.get('sig')!;
        if (onScanResult) {
          onScanResult(data, sig);
        }
      }
    },
    [onScanResult]
  );

  // Stop scanner safely
  const stopScanner = useCallback(async () => {
    try {
      if (scannerRef.current) {
        if (scannerRef.current.isScanning) {
          await scannerRef.current.stop();
        }
        await scannerRef.current.clear();
      }
    } catch (e) {
      console.warn('Stop scanner warn:', e);
    }
    setIsScanning(false);
    setIsStarting(false);
  }, []);

  // Start live camera QR scanner
  const startScanner = useCallback(
    async (mode: 'environment' | 'user' = facingMode) => {
      if (isStartingRef.current) return;
      isStartingRef.current = true;
      setIsStarting(true);
      setCameraError(null);
      setScannedResult(null);

      try {
        // Stop any running instance
        if (scannerRef.current) {
          try {
            if (scannerRef.current.isScanning) {
              await scannerRef.current.stop();
            }
            await scannerRef.current.clear();
          } catch {}
        }

        const element = document.getElementById(containerId);
        if (!element) {
          isStartingRef.current = false;
          setIsStarting(false);
          return;
        }

        const html5QrCode = new Html5Qrcode(containerId, {
          formatsToSupport: [Html5QrcodeSupportedFormats.QR_CODE],
          verbose: false,
        });
        scannerRef.current = html5QrCode;

        // Configuration for ultra-fast instant scanning
        const config: any = {
          fps: 20, // 20 scans per second
          experimentalFeatures: {
            useBarCodeDetectorIfSupported: true, // Hardware accelerated scanning on Android Chrome/Safari
          },
        };

        let started = false;

        // Attempt 1: Start with chosen facing mode
        try {
          await html5QrCode.start(
            { facingMode: mode },
            config,
            (decodedText: string) => handleDecodedText(decodedText),
            () => {} // Frame miss noop
          );
          started = true;
        } catch (envErr) {
          console.warn('FacingMode camera start failed, querying device list...', envErr);
          // Attempt 2: Select rear camera from device enumeration
          try {
            const devices = await Html5Qrcode.getCameras();
            if (devices && devices.length > 0) {
              const backCam =
                devices.find((d) => /back|rear|environment/i.test(d.label)) ||
                devices[devices.length - 1];
              await html5QrCode.start(
                backCam.id,
                config,
                (decodedText: string) => handleDecodedText(decodedText),
                () => {}
              );
              started = true;
            } else {
              throw envErr;
            }
          } catch (deviceErr) {
            console.warn('Device fallback failed, trying default user camera...', deviceErr);
            // Attempt 3: Any available camera
            await html5QrCode.start(
              { facingMode: 'user' },
              config,
              (decodedText: string) => handleDecodedText(decodedText),
              () => {}
            );
            started = true;
          }
        }

        if (started) {
          setIsScanning(true);
        }
      } catch (err: any) {
        console.error('Html5Qrcode start error:', err);
        setIsScanning(false);
        const errMsg = String(err?.message || err);
        if (
          err?.name === 'NotAllowedError' ||
          errMsg.includes('Permission') ||
          errMsg.includes('permission')
        ) {
          setCameraError(
            'Camera access is blocked in your browser. Tap the 🔒 lock icon in Chrome address bar > Site Settings > Allow Camera, or tap "Snap with Phone Camera" below.'
          );
        } else {
          setCameraError(
            'Live video feed is unavailable. You can tap "Snap with Phone Camera" below to scan instantly with your phone camera.'
          );
        }
      } finally {
        isStartingRef.current = false;
        setIsStarting(false);
      }
    },
    [facingMode, handleDecodedText]
  );

  // Switch between rear and front cameras
  const toggleFacingMode = async () => {
    const nextMode = facingMode === 'environment' ? 'user' : 'environment';
    setFacingMode(nextMode);
    await stopScanner();
    await startScanner(nextMode);
  };

  // Auto-start camera when component mounts
  useEffect(() => {
    let isMounted = true;

    if (autoStart) {
      const timer = setTimeout(() => {
        if (isMounted) {
          startScanner();
        }
      }, 200);

      return () => {
        isMounted = false;
        clearTimeout(timer);
      };
    }

    return () => {
      isMounted = false;
    };
  }, [autoStart, startScanner]);

  // Clean up scanner on unmount
  useEffect(() => {
    return () => {
      if (scannerRef.current) {
        try {
          if (scannerRef.current.isScanning) {
            scannerRef.current.stop().catch(() => {});
          }
        } catch {}
      }
    };
  }, []);

  // Handle image upload or native camera snapshot
  const handleFileScan = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setIsProcessingFile(true);
    setCameraError(null);

    try {
      const html5QrCode = scannerRef.current || new Html5Qrcode(containerId);
      scannerRef.current = html5QrCode;

      const decodedText = await html5QrCode.scanFile(file, true);
      setIsProcessingFile(false);
      handleDecodedText(decodedText);
    } catch (err: any) {
      console.error('File scan error:', err);
      setIsProcessingFile(false);
      setCameraError(
        'Could not detect a QR code in this photo. Please make sure the QR code is clearly visible and well-lit.'
      );
    }

    e.target.value = '';
  };

  const isUrl =
    scannedResult &&
    (scannedResult.startsWith('http://') ||
      scannedResult.startsWith('https://') ||
      scannedResult.startsWith('www.'));

  const fullUrl =
    isUrl && !scannedResult?.startsWith('http://') && !scannedResult?.startsWith('https://')
      ? `https://${scannedResult}`
      : scannedResult || '';

  const isCertificateUrl =
    scannedResult &&
    (scannedResult.includes('/verify?') ||
      scannedResult.includes('data=') && scannedResult.includes('sig='));

  return (
    <div className={className}>
      {/* Hidden file inputs for permission-free native camera capture */}
      <input
        ref={nativeCameraInputRef}
        type="file"
        accept="image/*"
        capture="environment"
        className="hidden"
        onChange={handleFileScan}
      />
      <input
        ref={fileInputRef}
        type="file"
        accept="image/*"
        className="hidden"
        onChange={handleFileScan}
      />

      <div className="p-4 sm:p-7 border-2 border-dashed rounded-3xl bg-card border-border/80 text-center space-y-4 shadow-sm">
        {/* Header */}
        <div className="space-y-1">
          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-primary/10 text-primary text-xs font-semibold mb-1">
            <QrCode className="w-3.5 h-3.5" />
            <span>Instant Camera Scanner</span>
          </div>
          <h3 className="text-lg sm:text-xl font-bold font-headline text-foreground">
            Point Camera at Any QR Code
          </h3>
          <p className="text-xs text-muted-foreground max-w-sm mx-auto">
            Scans automatically in real time and displays the decoded link immediately.
          </p>
        </div>

        {/* Live Video Viewfinder Container */}
        <div className="relative max-w-sm mx-auto rounded-2xl overflow-hidden bg-black shadow-xl border border-border aspect-square flex items-center justify-center">
          {/* Html5Qrcode Reader mounts here */}
          <div
            id={containerId}
            className="w-full h-full [&_video]:!w-full [&_video]:!h-full [&_video]:!object-cover [&_video]:!rounded-2xl"
          />

          {/* Loading / Starting Indicator */}
          {isStarting && (
            <div className="absolute inset-0 bg-background/90 backdrop-blur-sm flex flex-col items-center justify-center p-6 text-center space-y-3 z-10">
              <div className="w-12 h-12 rounded-2xl bg-primary/10 text-primary flex items-center justify-center animate-pulse">
                <Camera className="w-6 h-6" />
              </div>
              <p className="text-xs font-semibold text-foreground">Starting camera scanner...</p>
              <p className="text-[11px] text-muted-foreground">Preparing instant QR detection</p>
            </div>
          )}

          {/* Inactive / Paused View */}
          {!isScanning && !isStarting && (
            <div className="absolute inset-0 bg-background/95 flex flex-col items-center justify-center p-6 text-center space-y-3 z-10">
              <div className="w-14 h-14 rounded-2xl bg-primary/10 text-primary flex items-center justify-center shadow-sm">
                <Camera className="w-7 h-7" />
              </div>
              <p className="text-xs text-muted-foreground max-w-xs">
                Camera is currently stopped. Tap below to resume live scanning.
              </p>
              <Button size="sm" onClick={() => startScanner()} className="gap-2">
                <Camera className="w-4 h-4" /> Start Camera Scanner
              </Button>
            </div>
          )}

          {/* Animated Laser Reticle when Camera is Actively Scanning */}
          {isScanning && (
            <>
              {/* Corner brackets */}
              <div className="pointer-events-none absolute inset-0 flex items-center justify-center p-8 z-10">
                <div className="relative w-48 h-48 sm:w-56 sm:h-56 rounded-2xl border-2 border-primary/50 shadow-[0_0_20px_rgba(98,70,234,0.25)]">
                  <div className="absolute -top-1 -left-1 w-5 h-5 border-t-4 border-l-4 border-primary rounded-tl-lg" />
                  <div className="absolute -top-1 -right-1 w-5 h-5 border-t-4 border-r-4 border-primary rounded-tr-lg" />
                  <div className="absolute -bottom-1 -left-1 w-5 h-5 border-b-4 border-l-4 border-primary rounded-bl-lg" />
                  <div className="absolute -bottom-1 -right-1 w-5 h-5 border-b-4 border-r-4 border-primary rounded-br-lg" />
                </div>
              </div>

              {/* Viewfinder Controls (Flip camera, Pause) */}
              <div className="absolute top-3 right-3 flex items-center gap-2 z-20">
                <Button
                  variant="secondary"
                  size="icon"
                  onClick={toggleFacingMode}
                  className="h-8 w-8 rounded-full bg-black/60 text-white hover:bg-black/80 backdrop-blur-sm"
                  title="Switch Camera (Front/Back)"
                >
                  <SwitchCamera className="w-4 h-4" />
                </Button>
                <Button
                  variant="secondary"
                  size="icon"
                  onClick={stopScanner}
                  className="h-8 w-8 rounded-full bg-black/60 text-white hover:bg-black/80 backdrop-blur-sm"
                  title="Pause Scanner"
                >
                  <X className="w-4 h-4" />
                </Button>
              </div>
            </>
          )}
        </div>

        {/* ERROR / NOTICE MESSAGE */}
        {cameraError && (
          <div className="p-3.5 text-destructive bg-destructive/10 rounded-2xl text-xs max-w-md mx-auto text-left flex items-start gap-2.5 border border-destructive/20 animate-in fade-in">
            <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
            <div className="space-y-1">
              <p className="font-semibold text-foreground">Camera Notice:</p>
              <p>{cameraError}</p>
            </div>
          </div>
        )}

        {/* INSTANT SCANNED RESULT CARD (Directly displays the link on screen!) */}
        {scannedResult && (
          <div className="p-5 rounded-2xl bg-emerald-500/10 border-2 border-emerald-500/40 text-left max-w-md mx-auto space-y-3 shadow-md animate-in fade-in zoom-in-95">
            <div className="flex items-center gap-2 text-emerald-600 dark:text-emerald-400 font-bold text-sm">
              <CheckCircle2 className="w-5 h-5 shrink-0" />
              <span>QR Code Scanned Successfully!</span>
            </div>

            <div className="space-y-1">
              <span className="text-[11px] font-semibold text-muted-foreground uppercase tracking-wider flex items-center gap-1">
                <LinkIcon className="w-3.5 h-3.5 text-primary" /> Decoded Link / Result:
              </span>
              <div className="p-3 rounded-xl bg-background border border-border/80 font-mono text-xs break-all text-foreground select-all max-h-32 overflow-y-auto font-medium">
                {scannedResult}
              </div>
            </div>

            {/* Quick Action Buttons */}
            <div className="flex flex-col sm:flex-row items-center gap-2 pt-1">
              {/* If it's a URL: Open Link Directly */}
              {isUrl && (
                <Button
                  size="sm"
                  asChild
                  className="w-full sm:w-auto flex-1 gap-1.5 bg-emerald-600 hover:bg-emerald-700 text-white font-semibold text-xs h-9"
                >
                  <a href={fullUrl} target="_blank" rel="noopener noreferrer">
                    Open Link Directly <ExternalLink className="w-3.5 h-3.5" />
                  </a>
                </Button>
              )}

              {/* If it is a certificate verification link */}
              {isCertificateUrl && (
                <Button
                  size="sm"
                  variant="default"
                  onClick={() => {
                    let navUrl = scannedResult;
                    if (navUrl.startsWith('http://') || navUrl.startsWith('https://')) {
                      const u = new URL(navUrl);
                      navUrl = `/verify${u.search}`;
                    }
                    router.push(navUrl);
                  }}
                  className="w-full sm:w-auto flex-1 gap-1.5 text-xs h-9 bg-primary text-primary-foreground font-semibold"
                >
                  <ShieldCheck className="w-3.5 h-3.5" /> Verify Certificate
                </Button>
              )}

              {/* Copy Link Button */}
              <Button
                variant="outline"
                size="sm"
                onClick={() => {
                  navigator.clipboard.writeText(scannedResult);
                  toast({ title: 'Link copied to clipboard!' });
                }}
                className="w-full sm:w-auto flex-1 gap-1.5 text-xs h-9 border-border/80"
              >
                <Copy className="w-3.5 h-3.5" /> Copy Link
              </Button>

              {/* Scan Another Button */}
              <Button
                variant="ghost"
                size="sm"
                onClick={() => {
                  setScannedResult(null);
                  startScanner();
                }}
                className="text-xs h-9 text-muted-foreground hover:text-foreground"
              >
                <RefreshCw className="w-3.5 h-3.5 mr-1" /> Scan Another
              </Button>
            </div>
          </div>
        )}

        {/* ALTERNATIVE CAPTURE OPTIONS */}
        <div className="flex flex-col sm:flex-row items-center justify-center gap-3 pt-1 max-w-md mx-auto">
          {/* Native Phone Camera (Bypasses browser permission limits) */}
          <Button
            variant="outline"
            size="sm"
            disabled={isProcessingFile}
            onClick={() => nativeCameraInputRef.current?.click()}
            className="w-full sm:w-auto flex-1 gap-1.5 text-xs border-border/80 py-5"
          >
            <Camera className="w-4 h-4 text-primary" />
            {isProcessingFile ? 'Scanning...' : 'Snap with Phone Camera'}
          </Button>

          {/* Upload QR Image from Gallery */}
          <Button
            variant="outline"
            size="sm"
            disabled={isProcessingFile}
            onClick={() => fileInputRef.current?.click()}
            className="w-full sm:w-auto flex-1 gap-1.5 text-xs border-border/80 py-5"
          >
            <Upload className="w-4 h-4" />
            Upload QR Image
          </Button>
        </div>
      </div>
    </div>
  );
}
