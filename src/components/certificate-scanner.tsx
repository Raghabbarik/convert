'use client';

import React, { useRef, useState, useEffect } from 'react';
import jsQR from 'jsqr';
import { Button } from '@/components/ui/button';
import { Camera, Upload, AlertCircle, RefreshCw, X, ShieldCheck } from 'lucide-react';
import { useRouter } from 'next/navigation';

interface CertificateScannerProps {
  onScanResult?: (data: string, sig: string) => void;
  className?: string;
}

export function CertificateScanner({ onScanResult, className }: CertificateScannerProps) {
  const router = useRouter();
  const videoRef = useRef<HTMLVideoElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const [stream, setStream] = useState<MediaStream | null>(null);
  const [isScanning, setIsScanning] = useState(false);
  const [scanError, setScanError] = useState<string | null>(null);
  const [isProcessingImage, setIsProcessingImage] = useState(false);

  const startCamera = async () => {
    try {
      setScanError(null);
      if (stream) {
        stream.getTracks().forEach(t => t.stop());
      }

      if (typeof navigator === 'undefined' || !navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
        setScanError('Live camera is not supported or requires HTTPS. You can upload or take a photo below.');
        return;
      }

      let mediaStream: MediaStream | null = null;
      try {
        mediaStream = await navigator.mediaDevices.getUserMedia({
          video: { facingMode: { ideal: 'environment' } },
          audio: false,
        });
      } catch {
        mediaStream = await navigator.mediaDevices.getUserMedia({
          video: true,
          audio: false,
        });
      }

      setStream(mediaStream);
      setIsScanning(true);

      if (videoRef.current) {
        videoRef.current.srcObject = mediaStream;
        videoRef.current.play().catch(() => {});
      }
    } catch (err: any) {
      console.error('Camera access error:', err);
      setScanError('Camera permission was blocked. Please enable camera access in your browser or upload a photo of the QR code.');
      setIsScanning(false);
    }
  };

  const stopCamera = () => {
    if (stream) {
      stream.getTracks().forEach(t => t.stop());
      setStream(null);
    }
    setIsScanning(false);
  };

  // Process decoded QR URL or text
  const handleDecodedString = (text: string) => {
    try {
      // Check if text is a verification URL: /verify?data=...&sig=...
      let urlObj: URL | null = null;
      try {
        urlObj = new URL(text);
      } catch {
        // Maybe relative path
        if (text.includes('verify?')) {
          urlObj = new URL(text, 'https://dummy.com');
        }
      }

      if (urlObj && urlObj.searchParams.has('data') && urlObj.searchParams.has('sig')) {
        const data = urlObj.searchParams.get('data')!;
        const sig = urlObj.searchParams.get('sig')!;
        stopCamera();
        if (onScanResult) {
          onScanResult(data, sig);
        } else {
          router.push(`/verify?data=${encodeURIComponent(data)}&sig=${encodeURIComponent(sig)}`);
        }
        return true;
      }

      setScanError('The scanned QR code is not a valid certificate verification code.');
      return false;
    } catch (e: any) {
      setScanError(`QR Parse error: ${e.message}`);
      return false;
    }
  };

  // Continuous frame scanning loop
  useEffect(() => {
    if (!isScanning) return;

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
            if (found) return; // Stop loop on success
          }
        }
      }

      animationFrameId = requestAnimationFrame(scanFrame);
    };

    animationFrameId = requestAnimationFrame(scanFrame);

    return () => {
      cancelAnimationFrame(animationFrameId);
    };
  }, [isScanning]);

  // Clean up camera on unmount
  useEffect(() => {
    return () => {
      if (stream) {
        stream.getTracks().forEach(t => t.stop());
      }
    };
  }, [stream]);

  // Handle image upload from file or phone gallery
  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setIsProcessingImage(true);
    setScanError(null);

    const img = new Image();
    img.src = URL.createObjectURL(file);
    img.onload = () => {
      const canvas = document.createElement('canvas');
      canvas.width = img.width;
      canvas.height = img.height;
      const ctx = canvas.getContext('2d');
      if (!ctx) {
        setIsProcessingImage(false);
        return;
      }

      ctx.drawImage(img, 0, 0);
      const imageData = ctx.getImageData(0, 0, canvas.width, canvas.height);
      const code = jsQR(imageData.data, imageData.width, imageData.height, {
        inversionAttempts: 'attemptBoth',
      });

      URL.revokeObjectURL(img.src);
      setIsProcessingImage(false);

      if (code && code.data) {
        handleDecodedString(code.data);
      } else {
        setScanError('No QR code could be detected in this image. Please ensure the QR code is clearly visible and well-lit.');
      }
    };
    img.onerror = () => {
      setIsProcessingImage(false);
      setScanError('Failed to read selected image file.');
    };

    e.target.value = '';
  };

  return (
    <div className={className}>
      <canvas ref={canvasRef} className="hidden" />
      <input
        ref={fileInputRef}
        type="file"
        accept="image/*"
        capture="environment"
        className="hidden"
        onChange={handleFileUpload}
      />

      {!isScanning ? (
        <div className="p-6 border-2 border-dashed rounded-2xl bg-card border-border/80 text-center space-y-4">
          <div className="w-12 h-12 rounded-2xl bg-primary/10 text-primary flex items-center justify-center mx-auto shadow-sm">
            <Camera className="w-6 h-6" />
          </div>

          <div className="space-y-1">
            <h4 className="font-bold text-base text-foreground">Scan Certificate QR Code</h4>
            <p className="text-xs text-muted-foreground max-w-sm mx-auto">
              Use your device camera or upload a photo of the certificate&apos;s QR code to verify its authenticity.
            </p>
          </div>

          {scanError && (
            <div className="p-3 text-destructive bg-destructive/10 rounded-xl text-xs max-w-md mx-auto text-left flex items-start gap-2 border border-destructive/20">
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
              <span>{scanError}</span>
            </div>
          )}

          <div className="flex flex-col sm:flex-row items-center justify-center gap-3 pt-1">
            <Button size="lg" onClick={startCamera} className="w-full sm:w-auto gap-2 bg-primary hover:bg-primary/90 text-white shadow-sm font-semibold text-sm">
              <Camera className="w-4 h-4" />
              Open Camera Scanner
            </Button>
            <Button
              variant="outline"
              size="lg"
              disabled={isProcessingImage}
              onClick={() => fileInputRef.current?.click()}
              className="w-full sm:w-auto gap-2 text-sm border-border/80"
            >
              <Upload className="w-4 h-4" />
              {isProcessingImage ? 'Analyzing...' : 'Upload QR Image'}
            </Button>
          </div>
        </div>
      ) : (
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
                Point at Certificate QR
              </span>
            </div>

            <Button
              variant="secondary"
              size="icon"
              className="absolute top-3 right-3 rounded-full bg-black/60 text-white hover:bg-black/80 h-9 w-9"
              onClick={stopCamera}
            >
              <X className="w-4 h-4" />
            </Button>
          </div>

          <div className="text-center">
            <Button variant="ghost" size="sm" onClick={stopCamera} className="text-xs text-muted-foreground">
              Cancel Camera Scanning
            </Button>
          </div>
        </div>
      )}
    </div>
  );
}
