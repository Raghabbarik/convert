'use client';

import React, { useRef, useState, useEffect } from 'react';
import { Button } from '@/components/ui/button';
import { Camera, RefreshCw, Trash2, CheckCircle2, SwitchCamera, AlertCircle } from 'lucide-react';
import { cn } from '@/lib/utils';

interface CameraScannerProps {
  onCapturePages: (images: File[]) => void;
  className?: string;
}

export function CameraScanner({ onCapturePages, className }: CameraScannerProps) {
  const videoRef = useRef<HTMLVideoElement>(null);
  const [stream, setStream] = useState<MediaStream | null>(null);
  const [facingMode, setFacingMode] = useState<'environment' | 'user'>('environment');
  const [capturedImages, setCapturedImages] = useState<string[]>([]);
  const [cameraActive, setCameraActive] = useState(false);
  const [cameraError, setCameraError] = useState<string | null>(null);

  const startCamera = async (mode: 'environment' | 'user' = facingMode) => {
    try {
      setCameraError(null);
      if (stream) {
        stream.getTracks().forEach(track => track.stop());
      }

      const mediaStream = await navigator.mediaDevices.getUserMedia({
        video: {
          facingMode: mode,
          width: { ideal: 1920 },
          height: { ideal: 1080 },
        },
        audio: false,
      });

      setStream(mediaStream);
      setCameraActive(true);
      if (videoRef.current) {
        videoRef.current.srcObject = mediaStream;
      }
    } catch (err: any) {
      console.error('Camera access error:', err);
      setCameraError(
        err.name === 'NotAllowedError'
          ? 'Camera permission denied. Please allow camera access in your browser settings.'
          : 'Unable to access camera. You can also upload photos directly.'
      );
      setCameraActive(false);
    }
  };

  const stopCamera = () => {
    if (stream) {
      stream.getTracks().forEach(track => track.stop());
      setStream(null);
    }
    setCameraActive(false);
  };

  const toggleFacingMode = () => {
    const nextMode = facingMode === 'environment' ? 'user' : 'environment';
    setFacingMode(nextMode);
    startCamera(nextMode);
  };

  const captureSnapshot = () => {
    if (!videoRef.current) return;
    const video = videoRef.current;
    const canvas = document.createElement('canvas');
    canvas.width = video.videoWidth || 1280;
    canvas.height = video.videoHeight || 720;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
    const dataUrl = canvas.toDataURL('image/jpeg', 0.9);
    setCapturedImages(prev => [...prev, dataUrl]);
  };

  const removeSnapshot = (index: number) => {
    setCapturedImages(prev => prev.filter((_, i) => i !== index));
  };

  const handleFinish = async () => {
    stopCamera();
    // Convert data URLs to File objects
    const files: File[] = [];
    for (let i = 0; i < capturedImages.length; i++) {
      const dataUrl = capturedImages[i];
      const byteString = atob(dataUrl.split(',')[1]);
      const mime = 'image/jpeg';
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
    return () => {
      if (stream) {
        stream.getTracks().forEach(t => t.stop());
      }
    };
  }, [stream]);

  return (
    <div className={cn('space-y-4', className)}>
      {!cameraActive ? (
        <div className="text-center p-8 border-2 border-dashed rounded-2xl bg-card border-border/80">
          <div className="w-16 h-16 rounded-full bg-primary/10 text-primary flex items-center justify-center mx-auto mb-4">
            <Camera className="w-8 h-8" />
          </div>
          <h3 className="text-lg font-semibold mb-2">Scan Documents with Camera</h3>
          <p className="text-sm text-muted-foreground max-w-md mx-auto mb-6">
            Use your phone or computer webcam to capture physical pages, receipts, notes, or IDs and convert them directly into a PDF document.
          </p>

          {cameraError && (
            <div className="flex items-center gap-2 p-3 text-destructive bg-destructive/10 rounded-lg text-sm max-w-md mx-auto mb-4 text-left">
              <AlertCircle className="w-5 h-5 shrink-0" />
              <span>{cameraError}</span>
            </div>
          )}

          <Button size="lg" onClick={() => startCamera()} className="gap-2">
            <Camera className="w-4 h-4" />
            Open Camera
          </Button>
        </div>
      ) : (
        <div className="space-y-4">
          {/* Live Viewfinder */}
          <div className="relative aspect-[4/3] max-w-xl mx-auto rounded-2xl overflow-hidden bg-black shadow-lg border border-border">
            <video
              ref={videoRef}
              autoPlay
              playsInline
              muted
              className="w-full h-full object-cover"
            />

            {/* Document Guide Overlay */}
            <div className="absolute inset-8 border-2 border-white/50 rounded-xl pointer-events-none flex items-center justify-center">
              <span className="text-xs text-white/80 bg-black/40 px-3 py-1 rounded-full backdrop-blur-sm">
                Align document within frame
              </span>
            </div>

            {/* Controls overlay */}
            <div className="absolute bottom-4 left-0 right-0 flex items-center justify-center gap-4 px-4">
              <Button
                variant="secondary"
                size="icon"
                className="rounded-full bg-black/60 text-white hover:bg-black/80 h-12 w-12"
                onClick={toggleFacingMode}
                title="Switch Camera"
              >
                <SwitchCamera className="w-5 h-5" />
              </Button>

              <Button
                size="lg"
                className="rounded-full h-16 w-16 p-0 bg-white text-black hover:bg-white/90 shadow-xl border-4 border-primary ring-4 ring-white/30"
                onClick={captureSnapshot}
                title="Capture Page"
              >
                <div className="w-12 h-12 rounded-full bg-primary flex items-center justify-center text-white">
                  <Camera className="w-6 h-6" />
                </div>
              </Button>

              <Button
                variant="secondary"
                size="sm"
                className="rounded-full bg-black/60 text-white hover:bg-black/80 h-12 px-4"
                onClick={stopCamera}
              >
                Close
              </Button>
            </div>
          </div>

          {/* Captured Pages Strip */}
          {capturedImages.length > 0 && (
            <div className="p-4 rounded-xl border border-border bg-card space-y-3">
              <div className="flex items-center justify-between">
                <span className="text-sm font-semibold">
                  Captured Pages ({capturedImages.length})
                </span>
                <Button size="sm" onClick={handleFinish} className="gap-1.5">
                  <CheckCircle2 className="w-4 h-4" />
                  Done ({capturedImages.length} {capturedImages.length === 1 ? 'page' : 'pages'})
                </Button>
              </div>

              <div className="flex items-center gap-3 overflow-x-auto pb-2">
                {capturedImages.map((src, index) => (
                  <div key={index} className="relative shrink-0 w-24 aspect-[3/4] rounded-lg overflow-hidden border border-border group bg-muted">
                    <img src={src} alt={`Page ${index + 1}`} className="w-full h-full object-cover" />
                    <span className="absolute bottom-1 left-1 bg-black/70 text-white text-[10px] px-1.5 py-0.5 rounded">
                      #{index + 1}
                    </span>
                    <button
                      onClick={() => removeSnapshot(index)}
                      className="absolute top-1 right-1 p-1 bg-destructive text-white rounded-full opacity-80 hover:opacity-100"
                      title="Delete snapshot"
                    >
                      <Trash2 className="w-3 h-3" />
                    </button>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
