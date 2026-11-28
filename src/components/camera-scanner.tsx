'use client';

import React, { useRef, useState, useEffect } from 'react';
import { Button } from '@/components/ui/button';
import {
  Camera,
  Trash2,
  CheckCircle2,
  SwitchCamera,
  AlertCircle,
  Upload,
  Plus,
  Video,
  Sparkles,
  Info,
} from 'lucide-react';
import { cn } from '@/lib/utils';

interface CameraScannerProps {
  onCapturePages: (images: File[]) => void;
  className?: string;
}

export function CameraScanner({ onCapturePages, className }: CameraScannerProps) {
  const videoRef = useRef<HTMLVideoElement>(null);
  const nativeCameraInputRef = useRef<HTMLInputElement>(null);
  const galleryInputRef = useRef<HTMLInputElement>(null);

  const [stream, setStream] = useState<MediaStream | null>(null);
  const [facingMode, setFacingMode] = useState<'environment' | 'user'>('environment');
  const [capturedImages, setCapturedImages] = useState<string[]>([]);
  const [cameraActive, setCameraActive] = useState(false);
  const [cameraError, setCameraError] = useState<string | null>(null);
  const [isProcessingFiles, setIsProcessingFiles] = useState(false);

  // Check if WebRTC getUserMedia is supported in the current environment
  const isWebRtcSupported = () => {
    return (
      typeof window !== 'undefined' &&
      typeof navigator !== 'undefined' &&
      Boolean(navigator.mediaDevices && navigator.mediaDevices.getUserMedia)
    );
  };

  // Start live WebRTC camera stream with progressive fallbacks
  const startCamera = async (mode: 'environment' | 'user' = facingMode) => {
    try {
      setCameraError(null);

      if (!isWebRtcSupported()) {
        const isHttp = typeof window !== 'undefined' && window.location.protocol === 'http:' && window.location.hostname !== 'localhost';
        if (isHttp) {
          setCameraError(
            'Live webcam stream requires a secure HTTPS connection. Please use the "Take Photo with Phone Camera" button below, which works immediately on your phone without restrictions!'
          );
        } else {
          setCameraError(
            'Your browser does not support live WebRTC camera streaming. Please use the "Take Photo with Phone Camera" button below.'
          );
        }
        return;
      }

      // Stop previous tracks if switching cameras
      if (stream) {
        stream.getTracks().forEach(track => track.stop());
      }

      let mediaStream: MediaStream | null = null;

      // Attempt 1: Ideal facingMode (back camera on phone)
      try {
        mediaStream = await navigator.mediaDevices.getUserMedia({
          video: {
            facingMode: { ideal: mode },
            width: { ideal: 1920 },
            height: { ideal: 1080 },
          },
          audio: false,
        });
      } catch (firstErr: any) {
        // Attempt 2: Relaxed facingMode
        try {
          mediaStream = await navigator.mediaDevices.getUserMedia({
            video: { facingMode: mode },
            audio: false,
          });
        } catch (secondErr: any) {
          // Attempt 3: Any video device available
          mediaStream = await navigator.mediaDevices.getUserMedia({
            video: true,
            audio: false,
          });
        }
      }

      if (mediaStream) {
        setStream(mediaStream);
        setCameraActive(true);
        if (videoRef.current) {
          videoRef.current.srcObject = mediaStream;
          videoRef.current.play().catch(() => {});
        }
      }
    } catch (err: any) {
      console.error('Camera permission/access error:', err);
      if (err.name === 'NotAllowedError' || err.name === 'PermissionDeniedError') {
        setCameraError(
          'Camera permission is blocked. Tap the lock/tune icon in your browser address bar to allow Camera access, or use the "Take Photo with Phone Camera" button below.'
        );
      } else if (err.name === 'NotFoundError' || err.name === 'DevicesNotFoundError') {
        setCameraError('No camera hardware was found on your device.');
      } else {
        setCameraError(
          'Unable to launch live video stream. You can take photos directly using the "Take Photo with Phone Camera" button below.'
        );
      }
      setCameraActive(false);
    }
  };

  const stopCamera = () => {
    if (stream) {
      stream.getTracks().forEach(track => {
        track.stop();
        track.enabled = false;
      });
      setStream(null);
    }
    if (videoRef.current) {
      videoRef.current.srcObject = null;
    }
    setCameraActive(false);
  };

  const toggleFacingMode = () => {
    const nextMode = facingMode === 'environment' ? 'user' : 'environment';
    setFacingMode(nextMode);
    startCamera(nextMode);
  };

  // Capture current frame from live WebRTC video feed
  const captureSnapshot = () => {
    if (!videoRef.current) return;
    const video = videoRef.current;
    const canvas = document.createElement('canvas');
    canvas.width = video.videoWidth || 1280;
    canvas.height = video.videoHeight || 720;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
    const dataUrl = canvas.toDataURL('image/jpeg', 0.92);
    setCapturedImages(prev => [...prev, dataUrl]);

    // 100% PRIVACY & SECURITY: Instantly shut down the camera hardware after taking the picture
    stopCamera();
  };

  // Handle native phone camera captures or gallery file picks
  const handleFileSelect = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (!files || files.length === 0) return;

    setIsProcessingFiles(true);
    const newImages: string[] = [];

    for (let i = 0; i < files.length; i++) {
      const file = files[i];
      const dataUrl = await new Promise<string>((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = () => resolve(reader.result as string);
        reader.onerror = reject;
        reader.readAsDataURL(file);
      });
      newImages.push(dataUrl);
    }

    setCapturedImages(prev => [...prev, ...newImages]);
    setIsProcessingFiles(false);

    // Reset input so user can take another photo with the same button
    e.target.value = '';
  };

  const removeSnapshot = (index: number) => {
    setCapturedImages(prev => prev.filter((_, i) => i !== index));
  };

  const clearAllSnapshots = () => {
    setCapturedImages([]);
  };

  // Convert all captured images into File objects and send to parent
  const handleFinish = async () => {
    stopCamera();
    if (capturedImages.length === 0) return;

    const files: File[] = [];
    for (let i = 0; i < capturedImages.length; i++) {
      const dataUrl = capturedImages[i];
      const parts = dataUrl.split(',');
      const byteString = atob(parts[1]);
      const mime = parts[0].match(/:(.*?);/)?.[1] || 'image/jpeg';
      const ab = new ArrayBuffer(byteString.length);
      const ia = new Uint8Array(ab);
      for (let j = 0; j < byteString.length; j++) {
        ia[j] = byteString.charCodeAt(j);
      }
      const blob = new Blob([ab], { type: mime });
      files.push(new File([blob], `scanned-page-${i + 1}.jpg`, { type: mime }));
    }

    onCapturePages(files);
  };

  useEffect(() => {
    const handleVisibility = () => {
      if (document.hidden) {
        stopCamera();
      }
    };
    document.addEventListener('visibilitychange', handleVisibility);
    window.addEventListener('pagehide', stopCamera);
    window.addEventListener('beforeunload', stopCamera);

    return () => {
      stopCamera();
      document.removeEventListener('visibilitychange', handleVisibility);
      window.removeEventListener('pagehide', stopCamera);
      window.removeEventListener('beforeunload', stopCamera);
    };
  }, [stream]);

  return (
    <div className={cn('space-y-4', className)}>
      {/* Hidden Native Camera & Gallery Inputs */}
      <input
        ref={nativeCameraInputRef}
        type="file"
        accept="image/*"
        capture="environment"
        multiple
        className="hidden"
        onChange={handleFileSelect}
      />
      <input
        ref={galleryInputRef}
        type="file"
        accept="image/*"
        multiple
        className="hidden"
        onChange={handleFileSelect}
      />

      {!cameraActive ? (
        <div className="p-5 sm:p-8 border-2 border-dashed rounded-2xl bg-card border-border/80 text-center space-y-5">
          <div className="w-14 h-14 sm:w-16 sm:h-16 rounded-2xl bg-primary/10 text-primary flex items-center justify-center mx-auto shadow-sm">
            <Camera className="w-7 h-7 sm:w-8 sm:h-8" />
          </div>

          <div className="space-y-1.5 max-w-md mx-auto">
            <h3 className="text-lg sm:text-xl font-bold font-headline">
              Scan Document with Camera
            </h3>
            <p className="text-xs sm:text-sm text-muted-foreground leading-relaxed">
              Use your phone camera or computer webcam to capture physical documents, receipts, IDs, or book pages and convert them into a clean PDF.
            </p>
          </div>

          {cameraError && (
            <div className="p-3.5 text-destructive bg-destructive/10 rounded-xl text-xs sm:text-sm max-w-lg mx-auto text-left flex items-start gap-2.5 border border-destructive/20">
              <AlertCircle className="w-5 h-5 shrink-0 mt-0.5" />
              <div className="space-y-1">
                <span className="font-semibold block">Camera Notice:</span>
                <span>{cameraError}</span>
              </div>
            </div>
          )}

          {/* Primary Action Buttons */}
          <div className="flex flex-col sm:flex-row items-center justify-center gap-3 max-w-md mx-auto">
            {/* Native Phone Camera Button: Works 100% on Android and iOS */}
            <Button
              size="lg"
              onClick={() => nativeCameraInputRef.current?.click()}
              className="w-full sm:w-auto gap-2 bg-primary hover:bg-primary/90 text-white font-semibold shadow-md py-6 text-sm sm:text-base flex-1"
            >
              <Camera className="w-5 h-5" />
              Snap with Phone Camera
            </Button>

            {/* Live WebRTC Viewfinder Button */}
            <Button
              variant="outline"
              size="lg"
              onClick={() => startCamera()}
              className="w-full sm:w-auto gap-2 py-6 text-sm sm:text-base flex-1 border-border/80 hover:border-primary/50"
            >
              <Video className="w-5 h-5 text-muted-foreground" />
              Live Viewfinder
            </Button>
          </div>

          {/* Secondary Actions */}
          <div className="pt-2 flex items-center justify-center gap-4 text-xs text-muted-foreground">
            <button
              type="button"
              onClick={() => galleryInputRef.current?.click()}
              className="inline-flex items-center gap-1.5 hover:text-primary transition-colors underline-offset-4 hover:underline"
            >
              <Upload className="w-3.5 h-3.5" />
              Choose from Photo Gallery
            </button>
          </div>

          {/* Mobile Helper Hint */}
          <div className="p-3 rounded-xl bg-muted/40 border border-border/50 max-w-lg mx-auto text-left flex items-start gap-2.5">
            <Info className="w-4 h-4 text-primary shrink-0 mt-0.5" />
            <p className="text-[11px] sm:text-xs text-muted-foreground leading-relaxed">
              <strong className="text-foreground">Phone Tip:</strong> Tapping <strong>&quot;Snap with Phone Camera&quot;</strong> activates your phone&apos;s camera app with full hardware autofocus, flash, and zero permission errors.
            </p>
          </div>
        </div>
      ) : (
        /* Live WebRTC Viewfinder */
        <div className="space-y-4">
          <div className="relative aspect-[4/3] max-w-xl mx-auto rounded-2xl overflow-hidden bg-black shadow-xl border border-border">
            <video
              ref={videoRef}
              autoPlay
              playsInline
              muted
              className="w-full h-full object-cover"
            />

            {/* Document Guide Overlay */}
            <div className="absolute inset-6 sm:inset-10 border-2 border-white/60 border-dashed rounded-xl pointer-events-none flex items-center justify-center">
              <span className="text-[11px] sm:text-xs text-white/90 bg-black/60 px-3 py-1 rounded-full backdrop-blur-md shadow-sm">
                Align document edges inside frame
              </span>
            </div>

            {/* Viewfinder Controls Bar */}
            <div className="absolute bottom-4 left-0 right-0 flex items-center justify-center gap-4 px-4 z-10">
              <Button
                variant="secondary"
                size="icon"
                className="rounded-full bg-black/70 text-white hover:bg-black/90 h-11 w-11 shadow-lg border border-white/20"
                onClick={toggleFacingMode}
                title="Switch Camera (Front/Back)"
              >
                <SwitchCamera className="w-5 h-5" />
              </Button>

              {/* Shutter Snap Button */}
              <Button
                size="lg"
                className="rounded-full h-16 w-16 p-0 bg-white text-black hover:bg-white/90 shadow-2xl border-4 border-primary ring-4 ring-white/40 active:scale-95 transition-transform"
                onClick={captureSnapshot}
                title="Capture Page"
              >
                <div className="w-11 h-11 rounded-full bg-primary flex items-center justify-center text-white">
                  <Camera className="w-6 h-6" />
                </div>
              </Button>

              <Button
                variant="secondary"
                size="sm"
                className="rounded-full bg-black/70 text-white hover:bg-black/90 h-11 px-4 shadow-lg border border-white/20 text-xs"
                onClick={stopCamera}
              >
                Close
              </Button>
            </div>
          </div>
        </div>
      )}

      {/* Captured Pages Strip & Multi-Page Management */}
      {capturedImages.length > 0 && (
        <div className="p-4 sm:p-5 rounded-2xl border border-border bg-card shadow-sm space-y-4">
          <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-2.5 pb-2 border-b border-border/60">
            <div>
              <span className="text-sm sm:text-base font-bold flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 text-emerald-500" />
                Captured Pages ({capturedImages.length})
              </span>
              <p className="text-xs text-muted-foreground">
                Review your scanned pages or add more before converting.
              </p>
            </div>

            <div className="flex items-center gap-2 w-full sm:w-auto">
              <Button
                variant="outline"
                size="sm"
                onClick={clearAllSnapshots}
                className="text-xs text-muted-foreground h-9"
              >
                Clear All
              </Button>
              <Button
                size="sm"
                onClick={handleFinish}
                className="gap-1.5 bg-primary hover:bg-primary/90 text-white font-semibold flex-1 sm:flex-initial h-9"
              >
                <Sparkles className="w-4 h-4" />
                Convert {capturedImages.length} {capturedImages.length === 1 ? 'Page' : 'Pages'} to PDF
              </Button>
            </div>
          </div>

          {/* Horizontal Thumbnail Gallery */}
          <div className="flex items-center gap-3 overflow-x-auto pb-2 pt-1 no-scrollbar">
            {capturedImages.map((src, index) => (
              <div
                key={index}
                className="relative shrink-0 w-24 sm:w-28 aspect-[3/4] rounded-xl overflow-hidden border-2 border-border group bg-muted shadow-sm hover:border-primary/50 transition-all"
              >
                <img
                  src={src}
                  alt={`Page ${index + 1}`}
                  className="w-full h-full object-cover"
                />
                <span className="absolute bottom-1.5 left-1.5 bg-black/80 text-white text-[10px] font-semibold px-1.5 py-0.5 rounded backdrop-blur-sm">
                  #{index + 1}
                </span>
                <button
                  type="button"
                  onClick={() => removeSnapshot(index)}
                  className="absolute top-1.5 right-1.5 p-1 bg-destructive/90 text-white rounded-full shadow-md hover:bg-destructive transition-colors"
                  title="Remove page"
                >
                  <Trash2 className="w-3 h-3" />
                </button>
              </div>
            ))}

            {/* Quick Add Another Page Card */}
            <button
              type="button"
              onClick={() => nativeCameraInputRef.current?.click()}
              className="shrink-0 w-24 sm:w-28 aspect-[3/4] rounded-xl border-2 border-dashed border-primary/40 hover:border-primary bg-primary/5 flex flex-col items-center justify-center gap-1.5 text-primary transition-all hover:bg-primary/10"
            >
              <Plus className="w-5 h-5" />
              <span className="text-[11px] font-semibold">Add Page</span>
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
