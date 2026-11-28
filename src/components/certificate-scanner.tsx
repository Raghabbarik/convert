'use client';

import React, { useRef, useState, useEffect } from 'react';
import jsQR from 'jsqr';
import { Button } from '@/components/ui/button';
import {
  Camera,
  Upload,
  AlertCircle,
  Video,
  X,
  Sparkles,
  Info,
  Lock,
  ArrowRight,
  ShieldCheck,
} from 'lucide-react';
import { useRouter } from 'next/navigation';

interface CertificateScannerProps {
  onScanResult?: (data: string, sig: string) => void;
  className?: string;
}

export function CertificateScanner({ onScanResult, className }: CertificateScannerProps) {
  const router = useRouter();
  const videoRef = useRef<HTMLVideoElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const nativeCameraInputRef = useRef<HTMLInputElement>(null);
  const galleryInputRef = useRef<HTMLInputElement>(null);

  const [stream, setStream] = useState<MediaStream | null>(null);
  const [isLiveScanning, setIsLiveScanning] = useState(false);
  const [permissionBlocked, setPermissionBlocked] = useState(false);
  const [scanError, setScanError] = useState<string | null>(null);
  const [isProcessing, setIsProcessing] = useState(false);

  // Check if WebRTC getUserMedia is available
  const isWebRtcSupported = () => {
    return (
      typeof window !== 'undefined' &&
      typeof navigator !== 'undefined' &&
      Boolean(navigator.mediaDevices && navigator.mediaDevices.getUserMedia)
    );
  };

  // Launch live WebRTC camera stream with progressive fallbacks
  const startLiveCamera = async () => {
    try {
      setScanError(null);
      setPermissionBlocked(false);

      if (stream) {
        stream.getTracks().forEach(t => t.stop());
      }

      if (!isWebRtcSupported()) {
        const isHttp = typeof window !== 'undefined' && window.location.protocol === 'http:' && window.location.hostname !== 'localhost';
        if (isHttp) {
          setScanError('Live camera requires HTTPS or localhost. Please tap "Snap QR with Phone Camera" below, which works immediately without HTTPS restrictions!');
        } else {
          setScanError('Your browser does not support live streaming. Please use "Snap QR with Phone Camera" below.');
        }
        return;
      }

      let mediaStream: MediaStream | null = null;
      try {
        // Attempt 1: back camera
        mediaStream = await navigator.mediaDevices.getUserMedia({
          video: {
            facingMode: { ideal: 'environment' },
            width: { ideal: 1280 },
            height: { ideal: 720 },
          },
          audio: false,
        });
      } catch (err1) {
        try {
          // Attempt 2: generic environment facing mode
          mediaStream = await navigator.mediaDevices.getUserMedia({
            video: { facingMode: 'environment' },
            audio: false,
          });
        } catch (err2) {
          // Attempt 3: any available video input
          mediaStream = await navigator.mediaDevices.getUserMedia({
            video: true,
            audio: false,
          });
        }
      }

      if (mediaStream) {
        setStream(mediaStream);
        setIsLiveScanning(true);
        if (videoRef.current) {
          videoRef.current.srcObject = mediaStream;
          videoRef.current.play().catch(() => {});
        }
      }
    } catch (err: any) {
      console.error('Camera access error:', err);
      if (err.name === 'NotAllowedError' || err.name === 'PermissionDeniedError') {
        setPermissionBlocked(true);
        setScanError('Browser camera permission is blocked.');
      } else {
        setScanError(`Unable to start camera stream: ${err.message || 'Device error'}`);
      }
      setIsLiveScanning(false);
    }
  };

  const stopLiveCamera = () => {
    if (stream) {
      stream.getTracks().forEach(t => t.stop());
      setStream(null);
    }
    setIsLiveScanning(false);
  };

  // Process decoded QR URL or text
  const handleDecodedString = (text: string) => {
    try {
      let urlObj: URL | null = null;
      try {
        urlObj = new URL(text);
      } catch {
        if (text.includes('verify?')) {
          urlObj = new URL(text, 'https://dummy.com');
        }
      }

      if (urlObj && urlObj.searchParams.has('data') && urlObj.searchParams.has('sig')) {
        const data = urlObj.searchParams.get('data')!;
        const sig = urlObj.searchParams.get('sig')!;
        stopLiveCamera();
        if (onScanResult) {
          onScanResult(data, sig);
        } else {
          router.push(`/verify?data=${encodeURIComponent(data)}&sig=${encodeURIComponent(sig)}`);
        }
        return true;
      }

      // Check if it's a raw json string
      try {
        const parsed = JSON.parse(text);
        if (parsed.data && parsed.sig) {
          stopLiveCamera();
          if (onScanResult) {
            onScanResult(parsed.data, parsed.sig);
          } else {
            router.push(`/verify?data=${encodeURIComponent(parsed.data)}&sig=${encodeURIComponent(parsed.sig)}`);
          }
          return true;
        }
      } catch {}

      setScanError('The scanned QR code is not a valid SmoothConvert certificate verification code.');
      return false;
    } catch (e: any) {
      setScanError(`QR Parse error: ${e.message}`);
      return false;
    }
  };

  // Continuous frame scanning for live video feed
  useEffect(() => {
    if (!isLiveScanning) return;

    let animationFrameId: number;
    const scanFrame = () => {
      const video = videoRef.current;
      const canvas = canvasRef.current;

      if (video && video.readyState === video.HAVE_ENOUGH_DATA && canvas) {
        const ctx = canvas.getContext('2d');
        if (ctx) {
          canvas.width = video.videoWidth;
          canvas.height = video.videoHeight;
          ctx.drawImage(video, 0, 0, canvas.width, canvas.height);

          const imageData = ctx.getImageData(0, 0, canvas.width, canvas.height);
          const code = jsQR(imageData.data, imageData.width, imageData.height, {
            inversionAttempts: 'dontInvert',
          });

          if (code && code.data) {
            const found = handleDecodedString(code.data);
            if (found) return; // Terminate loop upon successful detection
          }
        }
      }

      animationFrameId = requestAnimationFrame(scanFrame);
    };

    animationFrameId = requestAnimationFrame(scanFrame);

    return () => {
      cancelAnimationFrame(animationFrameId);
    };
  }, [isLiveScanning]);

  // Clean up camera on unmount
  useEffect(() => {
    return () => {
      if (stream) {
        stream.getTracks().forEach(t => t.stop());
      }
    };
  }, [stream]);

  // Handle image capture from native camera or gallery file upload
  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setIsProcessing(true);
    setScanError(null);
    setPermissionBlocked(false);

    try {
      const img = new Image();
      const objectUrl = URL.createObjectURL(file);
      img.src = objectUrl;

      await new Promise<void>((resolve, reject) => {
        img.onload = () => resolve();
        img.onerror = () => reject(new Error('Failed to load image'));
      });

      URL.revokeObjectURL(objectUrl);

      const canvas = document.createElement('canvas');
      const maxDimension = 1280;
      let targetWidth = img.width;
      let targetHeight = img.height;

      // Scale down high-megapixel mobile camera photos for instant decoding
      if (targetWidth > maxDimension || targetHeight > maxDimension) {
        if (targetWidth > targetHeight) {
          targetHeight = Math.round((targetHeight * maxDimension) / targetWidth);
          targetWidth = maxDimension;
        } else {
          targetWidth = Math.round((targetWidth * maxDimension) / targetHeight);
          targetHeight = maxDimension;
        }
      }

      canvas.width = targetWidth;
      canvas.height = targetHeight;
      const ctx = canvas.getContext('2d');
      if (!ctx) {
        throw new Error('Canvas context unavailable');
      }

      ctx.drawImage(img, 0, 0, targetWidth, targetHeight);
      const imageData = ctx.getImageData(0, 0, targetWidth, targetHeight);

      // Attempt 1: Regular scan
      let code = jsQR(imageData.data, imageData.width, imageData.height, {
        inversionAttempts: 'attemptBoth',
      });

      // Attempt 2: If not found, try original resolution if scaled
      if (!code && (img.width !== targetWidth || img.height !== targetHeight)) {
        canvas.width = img.width;
        canvas.height = img.height;
        ctx.drawImage(img, 0, 0);
        const rawImageData = ctx.getImageData(0, 0, img.width, img.height);
        code = jsQR(rawImageData.data, rawImageData.width, rawImageData.height, {
          inversionAttempts: 'attemptBoth',
        });
      }

      setIsProcessing(false);

      if (code && code.data) {
        handleDecodedString(code.data);
      } else {
        setScanError('No QR code could be found in this image. Please ensure the QR code is clearly focused and well-lit, then try again.');
      }
    } catch (err: any) {
      console.error(err);
      setIsProcessing(false);
      setScanError(`Failed to process image: ${err.message}`);
    }

    e.target.value = '';
  };

  return (
    <div className={className}>
      <canvas ref={canvasRef} className="hidden" />

      {/* Native Phone Camera Input: 100% reliable on Android & iOS, bypasses WebRTC permissions */}
      <input
        ref={nativeCameraInputRef}
        type="file"
        accept="image/*"
        capture="environment"
        className="hidden"
        onChange={handleFileUpload}
      />

      {/* Gallery Photo Input */}
      <input
        ref={galleryInputRef}
        type="file"
        accept="image/*"
        className="hidden"
        onChange={handleFileUpload}
      />

      {!isLiveScanning ? (
        <div className="p-6 sm:p-8 border-2 border-dashed rounded-2xl bg-card border-border/80 text-center space-y-5">
          <div className="w-14 h-14 rounded-2xl bg-primary/10 text-primary flex items-center justify-center mx-auto shadow-sm">
            <Camera className="w-7 h-7" />
          </div>

          <div className="space-y-1.5 max-w-md mx-auto">
            <h4 className="font-bold text-lg text-foreground">Scan Certificate QR Code</h4>
            <p className="text-xs sm:text-sm text-muted-foreground leading-relaxed">
              Scan the QR code printed on any certificate to instantly verify its cryptographic HMAC-SHA256 signature.
            </p>
          </div>

          {/* PERMISSION BLOCKED NOTICE & STEP-BY-STEP INSTRUCTIONS */}
          {permissionBlocked && (
            <div className="p-4 rounded-2xl bg-destructive/10 border border-destructive/20 text-left space-y-3 max-w-lg mx-auto">
              <div className="flex items-start gap-2.5 text-destructive">
                <AlertCircle className="w-5 h-5 shrink-0 mt-0.5" />
                <div>
                  <h5 className="font-bold text-sm">Browser Camera Permission Blocked</h5>
                  <p className="text-xs text-muted-foreground mt-0.5">
                    Your web browser has blocked access to the live webcam.
                  </p>
                </div>
              </div>

              <div className="p-3 rounded-xl bg-background/80 border border-border/60 text-xs space-y-2 text-foreground">
                <p className="font-semibold text-xs text-primary">How to unblock in 5 seconds:</p>
                <ul className="list-disc list-inside space-y-1 text-muted-foreground text-[11px] leading-relaxed">
                  <li><strong>On Android (Chrome):</strong> Tap the <strong>Tune / Lock icon 🔒</strong> in your address bar &rarr; <strong>Permissions</strong> &rarr; Set <strong>Camera</strong> to <strong>Allow</strong> &rarr; Refresh page.</li>
                  <li><strong>On iPhone (Safari):</strong> Tap <strong>aA</strong> in the search bar &rarr; <strong>Website Settings</strong> &rarr; Set <strong>Camera</strong> to <strong>Allow</strong>.</li>
                  <li><strong>On Desktop:</strong> Click the camera icon with red cross ❌ on the right side of the address bar and select &quot;Always allow&quot;.</li>
                </ul>
              </div>

              {/* Instant 1-click fallback button that never needs permissions */}
              <Button
                size="sm"
                onClick={() => nativeCameraInputRef.current?.click()}
                className="w-full gap-2 bg-primary hover:bg-primary/90 text-white font-semibold text-xs py-5"
              >
                <Camera className="w-4 h-4" />
                Tap Here to Snap Photo Directly (No Permission Needed!)
              </Button>
            </div>
          )}

          {scanError && !permissionBlocked && (
            <div className="p-3.5 text-destructive bg-destructive/10 rounded-xl text-xs sm:text-sm max-w-md mx-auto text-left flex items-start gap-2.5 border border-destructive/20">
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
              <span>{scanError}</span>
            </div>
          )}

          {/* Primary Action Buttons */}
          <div className="flex flex-col sm:flex-row items-center justify-center gap-3 max-w-md mx-auto pt-1">
            {/* Native Phone Camera: Opens device camera app without WebRTC prompt */}
            <Button
              size="lg"
              disabled={isProcessing}
              onClick={() => nativeCameraInputRef.current?.click()}
              className="w-full sm:w-auto flex-1 gap-2 bg-primary hover:bg-primary/90 text-white shadow-md font-semibold text-sm py-6"
            >
              <Camera className="w-5 h-5" />
              {isProcessing ? 'Analyzing Image...' : 'Snap QR with Phone Camera'}
            </Button>

            {/* Live WebRTC Stream */}
            <Button
              variant="outline"
              size="lg"
              onClick={startLiveCamera}
              className="w-full sm:w-auto flex-1 gap-2 text-sm py-6 border-border/80 hover:border-primary/50"
            >
              <Video className="w-5 h-5 text-muted-foreground" />
              Live Camera Stream
            </Button>
          </div>

          {/* Secondary Action: Photo Gallery */}
          <div className="pt-1 flex items-center justify-center gap-4 text-xs text-muted-foreground">
            <button
              type="button"
              disabled={isProcessing}
              onClick={() => galleryInputRef.current?.click()}
              className="inline-flex items-center gap-1.5 hover:text-primary transition-colors underline-offset-4 hover:underline"
            >
              <Upload className="w-3.5 h-3.5" />
              {isProcessing ? 'Processing image...' : 'Upload QR Image from Gallery'}
            </button>
          </div>

          {/* Helpful Tip */}
          <div className="p-3 rounded-xl bg-muted/40 border border-border/50 max-w-md mx-auto text-left flex items-start gap-2.5">
            <Info className="w-4 h-4 text-primary shrink-0 mt-0.5" />
            <p className="text-[11px] text-muted-foreground leading-relaxed">
              <strong className="text-foreground">Tip:</strong> Tapping <strong>&quot;Snap QR with Phone Camera&quot;</strong> uses your phone&apos;s native camera app and will never be blocked by browser permission errors.
            </p>
          </div>
        </div>
      ) : (
        /* Live WebRTC Viewfinder */
        <div className="space-y-3">
          <div className="relative aspect-[4/3] max-w-md mx-auto rounded-2xl overflow-hidden bg-black shadow-xl border border-border">
            <video
              ref={videoRef}
              autoPlay
              playsInline
              muted
              className="w-full h-full object-cover"
            />

            {/* Target Reticle Overlay */}
            <div className="absolute inset-10 border-2 border-emerald-400/80 rounded-2xl pointer-events-none flex flex-col items-center justify-center animate-pulse">
              <div className="w-12 h-12 border-t-2 border-l-2 border-emerald-400 absolute top-0 left-0" />
              <div className="w-12 h-12 border-t-2 border-r-2 border-emerald-400 absolute top-0 right-0" />
              <div className="w-12 h-12 border-b-2 border-l-2 border-emerald-400 absolute bottom-0 left-0" />
              <div className="w-12 h-12 border-b-2 border-r-2 border-emerald-400 absolute bottom-0 right-0" />
              <span className="text-[11px] font-semibold text-emerald-300 bg-black/60 px-3 py-1 rounded-full backdrop-blur-sm">
                Align Certificate QR in frame
              </span>
            </div>

            <Button
              variant="secondary"
              size="icon"
              className="absolute top-3 right-3 rounded-full bg-black/60 text-white hover:bg-black/80 h-9 w-9"
              onClick={stopLiveCamera}
            >
              <X className="w-4 h-4" />
            </Button>
          </div>

          <div className="text-center">
            <Button variant="ghost" size="sm" onClick={stopLiveCamera} className="text-xs text-muted-foreground">
              Close Live Stream
            </Button>
          </div>
        </div>
      )}
    </div>
  );
}
