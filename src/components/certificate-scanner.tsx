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
  SwitchCamera,
  QrCode,
  Link as LinkIcon,
  X,
  ShieldCheck,
  CameraOff,
  Lock,
  Download,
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
  const [hasPermission, setHasPermission] = useState(false);
  const [isBlocked, setIsBlocked] = useState(false);
  const [cameraError, setCameraError] = useState<string | null>(null);
  const [scannedResult, setScannedResult] = useState<string | null>(null);
  const [isDownloading, setIsDownloading] = useState(false);
  const [isProcessingFile, setIsProcessingFile] = useState(false);
  const [facingMode, setFacingMode] = useState<'environment' | 'user'>('environment');
  const [showUnblockGuide, setShowUnblockGuide] = useState(false);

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

      // Stop camera once scanned to freeze view, save battery, and protect privacy
      if (scannerRef.current) {
        try {
          if (scannerRef.current.isScanning) {
            scannerRef.current.stop().catch(() => {});
          }
          scannerRef.current.clear();
        } catch {}
        scannerRef.current = null;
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

  // Internal start scanner using Html5Qrcode
  const startScanner = useCallback(
    async (mode: 'environment' | 'user' = facingMode) => {
      if (isStartingRef.current) return;
      isStartingRef.current = true;
      setIsStarting(true);
      setCameraError(null);

      try {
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

        const config: any = {
          fps: 20,
          experimentalFeatures: {
            useBarCodeDetectorIfSupported: true,
          },
        };

        let started = false;

        // Attempt 1: Start with selected facing mode
        try {
          await html5QrCode.start(
            { facingMode: mode },
            config,
            (decodedText: string) => handleDecodedText(decodedText),
            () => {}
          );
          started = true;
          setIsBlocked(false);
          setHasPermission(true);
        } catch (envErr: any) {
          console.warn('FacingMode camera start failed:', envErr);
          if (
            envErr?.name === 'NotAllowedError' ||
            String(envErr).includes('Permission') ||
            String(envErr).includes('permission')
          ) {
            throw envErr;
          }

          // Attempt 2: Select rear camera from enumeration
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
              setIsBlocked(false);
              setHasPermission(true);
            } else {
              throw envErr;
            }
          } catch (deviceErr: any) {
            if (
              deviceErr?.name === 'NotAllowedError' ||
              String(deviceErr).includes('Permission') ||
              String(deviceErr).includes('permission')
            ) {
              throw deviceErr;
            }
            // Attempt 3: Any available camera
            await html5QrCode.start(
              { facingMode: 'user' },
              config,
              (decodedText: string) => handleDecodedText(decodedText),
              () => {}
            );
            started = true;
            setIsBlocked(false);
            setHasPermission(true);
          }
        }

        if (started) {
          setIsScanning(true);
          setIsBlocked(false);
          setHasPermission(true);
        }
      } catch (err: any) {
        console.error('Html5Qrcode camera error:', err);
        setIsScanning(false);
        const errMsg = String(err?.message || err);
        const isPermDenied =
          err?.name === 'NotAllowedError' ||
          err?.name === 'PermissionDeniedError' ||
          errMsg.toLowerCase().includes('permission') ||
          errMsg.toLowerCase().includes('notallowed');

        if (isPermDenied) {
          setIsBlocked(true);
          setShowUnblockGuide(true);
          setCameraError(
            'Camera permission is blocked in your browser. Tap the 🔒 lock icon in Chrome address bar to Allow Camera, or tap "Snap with Phone Camera" below.'
          );
        } else {
          setCameraError(
            'Live video camera is unavailable. You can tap "Snap with Phone Camera" below to scan with your phone camera.'
          );
        }
      } finally {
        isStartingRef.current = false;
        setIsStarting(false);
      }
    },
    [facingMode, handleDecodedText]
  );

  // USER ACTION: Request camera permission directly via browser prompt and start scanning
  const requestCameraPermissionAndStart = async () => {
    setIsStarting(true);
    setCameraError(null);
    setIsBlocked(false);

    try {
      if (typeof navigator !== 'undefined' && navigator.mediaDevices && navigator.mediaDevices.getUserMedia) {
        const tempStream = await navigator.mediaDevices.getUserMedia({
          video: { facingMode: { ideal: 'environment' } },
          audio: false,
        });
        tempStream.getTracks().forEach((track) => track.stop());
      }

      setHasPermission(true);
      setIsBlocked(false);
      await startScanner('environment');
    } catch (err: any) {
      console.error('Permission request failed:', err);
      setIsStarting(false);
      const errMsg = String(err?.message || err);
      const isPermDenied =
        err?.name === 'NotAllowedError' ||
        err?.name === 'PermissionDeniedError' ||
        errMsg.toLowerCase().includes('permission') ||
        errMsg.toLowerCase().includes('notallowed');

      if (isPermDenied) {
        setIsBlocked(true);
        setShowUnblockGuide(true);
        setCameraError(
          'Camera permission was dismissed or blocked. Tap the 🔒 lock icon in your address bar to Allow Camera, or tap "Snap with Phone Camera" below.'
        );
      } else {
        setCameraError('Unable to open camera: ' + (err?.message || 'Camera unavailable'));
      }
    }
  };

  // Switch between rear and front cameras
  const toggleFacingMode = async () => {
    const nextMode = facingMode === 'environment' ? 'user' : 'environment';
    setFacingMode(nextMode);
    await stopScanner();
    await startScanner(nextMode);
  };

  // Query permissions on load: if ALREADY granted, auto-start camera
  useEffect(() => {
    let isMounted = true;

    if (typeof navigator !== 'undefined' && navigator.permissions) {
      try {
        navigator.permissions
          .query({ name: 'camera' as any })
          .then((status) => {
            if (!isMounted) return;
            if (status.state === 'granted') {
              setHasPermission(true);
              setIsBlocked(false);
              if (autoStart) {
                startScanner('environment');
              }
            } else if (status.state === 'denied') {
              setIsBlocked(true);
              setHasPermission(false);
            } else {
              setHasPermission(false);
              setIsBlocked(false);
            }

            status.onchange = () => {
              if (!isMounted) return;
              if (status.state === 'granted') {
                setIsBlocked(false);
                setHasPermission(true);
                startScanner('environment');
              } else if (status.state === 'denied') {
                setIsBlocked(true);
              }
            };
          })
          .catch(() => {});
      } catch {}
    }

    return () => {
      isMounted = false;
    };
  }, [autoStart, startScanner]);

  // Clean up scanner on unmount or tab backgrounding for 100% privacy
  useEffect(() => {
    const handleVisibility = () => {
      if (document.hidden) {
        stopScanner();
      }
    };
    document.addEventListener('visibilitychange', handleVisibility);
    window.addEventListener('pagehide', stopScanner);
    window.addEventListener('beforeunload', stopScanner);

    return () => {
      stopScanner();
      document.removeEventListener('visibilitychange', handleVisibility);
      window.removeEventListener('pagehide', stopScanner);
      window.removeEventListener('beforeunload', stopScanner);
    };
  }, [stopScanner]);

  // Handle native camera capture or image upload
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
      (scannedResult.includes('data=') && scannedResult.includes('sig=')));

  // Direct Download File / Link Handler
  const handleDownload = async () => {
    if (!scannedResult) return;
    setIsDownloading(true);

    try {
      // If it is plain text, download as a text file
      if (!isUrl) {
        const blob = new Blob([scannedResult], { type: 'text/plain;charset=utf-8' });
        const blobUrl = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = blobUrl;
        a.download = `qr-result-${Date.now()}.txt`;
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        URL.revokeObjectURL(blobUrl);
        toast({ title: 'Downloaded text file successfully!' });
        setIsDownloading(false);
        return;
      }

      // If it's a URL: attempt fetching blob for clean browser download into Downloads folder
      let suggestedFilename = fullUrl.split('/').pop()?.split('?')[0] || 'scanned-download';
      if (!suggestedFilename.includes('.')) {
        suggestedFilename = `${suggestedFilename}.html`;
      }

      try {
        const res = await fetch(fullUrl, { mode: 'cors' });
        if (res.ok) {
          const blob = await res.blob();
          const blobUrl = URL.createObjectURL(blob);
          const a = document.createElement('a');
          a.href = blobUrl;
          a.download = suggestedFilename;
          document.body.appendChild(a);
          a.click();
          document.body.removeChild(a);
          URL.revokeObjectURL(blobUrl);
          toast({ title: 'Download completed in Chrome!' });
          setIsDownloading(false);
          return;
        }
      } catch (e) {
        // Fallback for CORS restricted origins: trigger browser direct download
      }

      // Universal browser download trigger
      const a = document.createElement('a');
      a.href = fullUrl;
      a.download = suggestedFilename;
      a.target = '_blank';
      a.rel = 'noopener noreferrer';
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      toast({ title: 'Opening download link in Chrome...' });
    } catch (err: any) {
      console.error('Download error:', err);
      // Fallback: window.open
      window.open(fullUrl, '_blank');
    } finally {
      setIsDownloading(false);
    }
  };

  return (
    <div className={className}>
      {/* Hidden file inputs: OS-native camera capture (100% permission-free) */}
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
            Scans automatically in real time and displays the decoded link immediately in front of your screen.
          </p>
        </div>

        {/* Live Video Viewfinder Container */}
        <div className="relative max-w-sm mx-auto rounded-2xl overflow-hidden bg-black shadow-xl border border-border aspect-square flex items-center justify-center">
          {/* Html5Qrcode Reader mounts here */}
          <div
            id={containerId}
            className="w-full h-full [&_video]:!w-full [&_video]:!h-full [&_video]:!object-cover [&_video]:!rounded-2xl"
          />

          {/* STATE 1: Starting Indicator */}
          {isStarting && (
            <div className="absolute inset-0 bg-background/90 backdrop-blur-sm flex flex-col items-center justify-center p-6 text-center space-y-3 z-10 animate-in fade-in">
              <div className="w-12 h-12 rounded-2xl bg-primary/10 text-primary flex items-center justify-center animate-pulse">
                <Camera className="w-6 h-6" />
              </div>
              <p className="text-xs font-semibold text-foreground">Opening camera scanner...</p>
              <p className="text-[11px] text-muted-foreground">Please allow camera access when prompted</p>
            </div>
          )}

          {/* STATE 2: CAMERA ACCESS BLOCKED VIEW */}
          {isBlocked && !isScanning && !isStarting && (
            <div className="absolute inset-0 bg-card/98 backdrop-blur-md flex flex-col items-center justify-center p-5 text-center space-y-3.5 z-10 animate-in fade-in">
              <div className="w-14 h-14 rounded-2xl bg-amber-500/10 text-amber-500 flex items-center justify-center shadow-inner">
                <CameraOff className="w-7 h-7" />
              </div>

              <div className="space-y-1">
                <p className="text-sm font-bold text-foreground">Camera Access Blocked</p>
                <p className="text-[11px] text-muted-foreground max-w-[260px] leading-relaxed">
                  Your browser blocked live camera stream. You can still scan immediately using your phone camera!
                </p>
              </div>

              {/* Instant 1-Tap Solution: Native Phone Camera */}
              <Button
                onClick={() => nativeCameraInputRef.current?.click()}
                className="w-full max-w-[240px] gap-2 font-semibold text-xs py-5 bg-primary hover:bg-primary/90 text-primary-foreground shadow-md"
              >
                <Camera className="w-4 h-4" /> Snap with Phone Camera
              </Button>

              <div className="flex items-center gap-2 pt-0.5">
                <Button
                  variant="outline"
                  size="sm"
                  onClick={requestCameraPermissionAndStart}
                  className="text-[11px] h-8 px-3 border-border/80"
                >
                  <RefreshCw className="w-3 h-3 mr-1" /> Try Live Again
                </Button>
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => setShowUnblockGuide(!showUnblockGuide)}
                  className="text-[11px] h-8 px-2 text-primary"
                >
                  <Lock className="w-3 h-3 mr-1" /> How to Unblock
                </Button>
              </div>
            </div>
          )}

          {/* STATE 3: READY TO START (Initial Prompt with user gesture) */}
          {!isScanning && !isStarting && !isBlocked && (
            <div className="absolute inset-0 bg-card/98 backdrop-blur-md flex flex-col items-center justify-center p-6 text-center space-y-4 z-10 animate-in fade-in">
              <div className="w-16 h-16 rounded-2xl bg-primary/10 text-primary flex items-center justify-center shadow-sm">
                <Camera className="w-8 h-8" />
              </div>
              <div className="space-y-1">
                <p className="text-base font-bold text-foreground">Scan Any QR Code</p>
                <p className="text-xs text-muted-foreground max-w-[250px] mx-auto leading-relaxed">
                  Tap below to allow camera access and scan immediately in real time.
                </p>
              </div>
              <Button
                size="default"
                onClick={requestCameraPermissionAndStart}
                className="gap-2 px-6 py-5 font-semibold shadow-md bg-primary hover:bg-primary/90 text-primary-foreground text-sm rounded-xl"
              >
                <Camera className="w-4 h-4" /> Open Camera to Scan QR
              </Button>
            </div>
          )}

          {/* STATE 4: ACTIVELY SCANNING (With live targeting overlay) */}
          {isScanning && (
            <>
              {/* Corner targeting reticles */}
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

        {/* STEP-BY-STEP UNBLOCK GUIDE CARD */}
        {showUnblockGuide && (
          <div className="p-4 rounded-2xl bg-amber-500/10 border border-amber-500/30 text-left max-w-md mx-auto space-y-3 text-xs animate-in fade-in">
            <div className="flex items-center justify-between text-amber-600 dark:text-amber-400 font-bold">
              <span className="flex items-center gap-1.5">
                <Lock className="w-4 h-4" /> How to Unblock Camera in Chrome / Safari
              </span>
              <button
                onClick={() => setShowUnblockGuide(false)}
                className="text-muted-foreground hover:text-foreground p-0.5"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </div>

            <ol className="space-y-2 text-muted-foreground list-decimal list-inside text-[11px] leading-relaxed">
              <li>
                <strong className="text-foreground">In Chrome:</strong> Look at the top address bar and tap the{' '}
                <strong className="text-foreground">🔒 lock or 🎛️ tune icon</strong> next to the website address.
              </li>
              <li>
                Tap <strong className="text-foreground">Permissions</strong> (or <strong className="text-foreground">Site Settings</strong>).
              </li>
              <li>
                Find <strong className="text-foreground">Camera</strong> and switch it from <em>Block</em> to <strong className="text-emerald-600 dark:text-emerald-400 font-bold">Allow</strong>.
              </li>
              <li>
                Tap the <strong className="text-foreground">Try Live Again</strong> button below or refresh the page.
              </li>
            </ol>

            <div className="pt-1 flex gap-2">
              <Button
                size="sm"
                variant="outline"
                onClick={requestCameraPermissionAndStart}
                className="text-xs h-8 gap-1.5 border-border/80"
              >
                <RefreshCw className="w-3.5 h-3.5" /> Try Live Again
              </Button>
              <Button
                size="sm"
                onClick={() => nativeCameraInputRef.current?.click()}
                className="text-xs h-8 gap-1.5 bg-primary text-primary-foreground"
              >
                <Camera className="w-3.5 h-3.5" /> Use Phone Camera Instead
              </Button>
            </div>
          </div>
        )}

        {/* ERROR / NOTICE MESSAGE */}
        {cameraError && !showUnblockGuide && (
          <div className="p-3.5 text-destructive bg-destructive/10 rounded-2xl text-xs max-w-md mx-auto text-left flex items-start gap-2.5 border border-destructive/20 animate-in fade-in">
            <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
            <div className="space-y-1">
              <p className="font-semibold text-foreground">Camera Notice:</p>
              <p>{cameraError}</p>
            </div>
          </div>
        )}

        {/* PRIMARY CAPTURE OPTIONS */}
        <div className="flex flex-col sm:flex-row items-center justify-center gap-3 pt-1 max-w-md mx-auto">
          {/* Native Phone Camera (100% Works even when browser live camera is blocked) */}
          <Button
            variant="default"
            size="sm"
            disabled={isProcessingFile}
            onClick={() => nativeCameraInputRef.current?.click()}
            className="w-full sm:w-auto flex-1 gap-1.5 text-xs py-5 bg-primary text-primary-foreground shadow-sm font-semibold"
          >
            <Camera className="w-4 h-4" />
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

      {/* ========================================================================= */}
      {/* 🌟 FRONT-OF-THE-SCREEN MODAL OVERLAY (Shows directly in front of the screen!) 🌟 */}
      {/* ========================================================================= */}
      {scannedResult && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 sm:p-6 bg-black/80 backdrop-blur-md animate-in fade-in duration-200">
          <div className="relative w-full max-w-md bg-card border-2 border-emerald-500/50 rounded-3xl p-6 shadow-2xl space-y-4 animate-in zoom-in-95 duration-200 text-left">
            {/* Header: Badge & Close Button */}
            <div className="flex items-center justify-between">
              <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 font-bold text-xs">
                <CheckCircle2 className="w-4 h-4 text-emerald-500 shrink-0" />
                <span>QR Code Scanned Successfully!</span>
              </div>
              <button
                onClick={() => {
                  setScannedResult(null);
                  requestCameraPermissionAndStart();
                }}
                className="w-8 h-8 rounded-full bg-muted hover:bg-muted/80 text-muted-foreground hover:text-foreground flex items-center justify-center transition-colors"
                title="Close"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Scanned Link / Content Card */}
            <div className="space-y-1.5">
              <span className="text-xs font-semibold text-muted-foreground flex items-center gap-1.5 uppercase tracking-wider">
                <LinkIcon className="w-3.5 h-3.5 text-primary" /> Scanned Link / Content:
              </span>
              <div className="p-3.5 rounded-2xl bg-muted/60 border border-border/80 font-mono text-xs break-all text-foreground select-all max-h-36 overflow-y-auto leading-relaxed font-semibold shadow-inner">
                {scannedResult}
              </div>
            </div>

            {/* Direct Action Buttons: Download, Open, Copy */}
            <div className="space-y-2.5 pt-1">
              {/* BUTTON 1: Click Link & Download directly */}
              <Button
                onClick={handleDownload}
                disabled={isDownloading}
                className="w-full gap-2 h-12 bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-sm shadow-md rounded-2xl"
              >
                <Download className="w-4 h-4" />
                {isDownloading ? 'Downloading...' : 'Click to Download File / Link 📥'}
              </Button>

              {/* BUTTON 2: Open Link Directly in Chrome */}
              {isUrl && (
                <Button
                  asChild
                  variant="default"
                  className="w-full gap-2 h-11 font-bold text-sm rounded-2xl bg-primary hover:bg-primary/90 text-primary-foreground"
                >
                  <a href={fullUrl} target="_blank" rel="noopener noreferrer">
                    Open Link in Chrome <ExternalLink className="w-4 h-4" />
                  </a>
                </Button>
              )}

              {/* BUTTON 3: If official certificate, view verification details */}
              {isCertificateUrl && (
                <Button
                  variant="secondary"
                  onClick={() => {
                    let navUrl = scannedResult;
                    if (navUrl.startsWith('http://') || navUrl.startsWith('https://')) {
                      const u = new URL(navUrl);
                      navUrl = `/verify${u.search}`;
                    }
                    router.push(navUrl);
                  }}
                  className="w-full gap-2 h-11 font-bold text-sm rounded-2xl"
                >
                  <ShieldCheck className="w-4 h-4 text-emerald-500" /> Verify Official Certificate
                </Button>
              )}

              {/* BUTTONS: Copy Link & Scan Another in 2-column grid */}
              <div className="grid grid-cols-2 gap-2 pt-1">
                <Button
                  variant="outline"
                  onClick={() => {
                    navigator.clipboard.writeText(scannedResult);
                    toast({ title: 'Link copied to clipboard!' });
                  }}
                  className="gap-1.5 text-xs h-10 border-border/80 rounded-xl"
                >
                  <Copy className="w-3.5 h-3.5" /> Copy Link
                </Button>

                <Button
                  variant="outline"
                  onClick={() => {
                    setScannedResult(null);
                    requestCameraPermissionAndStart();
                  }}
                  className="gap-1.5 text-xs h-10 border-border/80 rounded-xl"
                >
                  <RefreshCw className="w-3.5 h-3.5" /> Scan Another
                </Button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
