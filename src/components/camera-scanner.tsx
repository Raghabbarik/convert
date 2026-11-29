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
  Loader2,
  Wand2,
  Crop,
} from 'lucide-react';
import { cn } from '@/lib/utils';
import { enhanceDocumentFile, DocumentScanFilter } from '@/lib/document-enhancer';
import { PageCropModal } from '@/components/page-crop-modal';
import { requestCameraPermission, notifyUserTaskComplete } from '@/lib/native-app-bridge';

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
  const [rawImages, setRawImages] = useState<string[]>([]);
  const [displayImages, setDisplayImages] = useState<string[]>([]);
  const [selectedImageIndex, setSelectedImageIndex] = useState(0);
  const [isCropModalOpen, setIsCropModalOpen] = useState(false);
  const [filter, setFilter] = useState<DocumentScanFilter>('magic-color');
  const [cameraActive, setCameraActive] = useState(false);
  const [cameraError, setCameraError] = useState<string | null>(null);
  const [isProcessingFiles, setIsProcessingFiles] = useState(false);
  const [isEnhancing, setIsEnhancing] = useState(false);

  // Check if WebRTC getUserMedia is supported in current environment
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

      // Trigger native Android runtime camera permission check/prompt
      await requestCameraPermission();

      if (!isWebRtcSupported()) {
        const isHttp = typeof window !== 'undefined' && window.location.protocol === 'http:' && window.location.hostname !== 'localhost';
        if (isHttp) {
          setCameraError(
            'Live webcam stream requires a secure HTTPS connection. Please use the "Snap with Phone Camera" button below, which works immediately on your phone!'
          );
        } else {
          setCameraError(
            'Your browser does not support live WebRTC camera streaming. Please use the "Snap with Phone Camera" button below.'
          );
        }
        return;
      }

      if (stream) {
        stream.getTracks().forEach(track => track.stop());
      }

      let mediaStream: MediaStream | null = null;

      try {
        mediaStream = await navigator.mediaDevices.getUserMedia({
          video: {
            facingMode: { ideal: mode },
            width: { ideal: 1920 },
            height: { ideal: 1080 },
          },
          audio: false,
        });
      } catch {
        try {
          mediaStream = await navigator.mediaDevices.getUserMedia({
            video: { facingMode: mode },
            audio: false,
          });
        } catch {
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
          'Camera permission is blocked. Tap the lock/tune icon in your browser address bar to allow Camera access, or use the "Snap with Phone Camera" button below.'
        );
      } else if (err.name === 'NotFoundError' || err.name === 'DevicesNotFoundError') {
        setCameraError('No camera hardware was found on your device.');
      } else {
        setCameraError(
          'Unable to launch live video stream. You can take photos directly using the "Snap with Phone Camera" button below.'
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

  // Re-process raw images whenever rawImages or the active enhancement filter changes
  useEffect(() => {
    let isMounted = true;

    const processAll = async () => {
      if (rawImages.length === 0) {
        setDisplayImages([]);
        return;
      }

      if (filter === 'original') {
        setDisplayImages(rawImages);
        return;
      }

      setIsEnhancing(true);
      try {
        const enhanced = await Promise.all(
          rawImages.map(async src => {
            const res = await enhanceDocumentFile(src, { filter });
            return res.dataUrl;
          })
        );
        if (isMounted) {
          setDisplayImages(enhanced);
        }
      } catch (err) {
        console.error('Enhancement error:', err);
        if (isMounted) setDisplayImages(rawImages);
      } finally {
        if (isMounted) setIsEnhancing(false);
      }
    };

    processAll();

    return () => {
      isMounted = false;
    };
  }, [rawImages, filter]);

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
    const dataUrl = canvas.toDataURL('image/jpeg', 0.94);
    setRawImages(prev => {
      const next = [...prev, dataUrl];
      setSelectedImageIndex(next.length - 1);
      return next;
    });

    // 100% PRIVACY: Shut down the camera hardware after snapping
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

    setRawImages(prev => {
      const next = [...prev, ...newImages];
      setSelectedImageIndex(next.length - 1);
      return next;
    });
    setIsProcessingFiles(false);
    e.target.value = '';
  };

  const removeSnapshot = (index: number) => {
    setRawImages(prev => {
      const next = prev.filter((_, i) => i !== index);
      setSelectedImageIndex(curr => Math.min(curr, Math.max(0, next.length - 1)));
      return next;
    });
  };

  const clearAllSnapshots = () => {
    setRawImages([]);
    setDisplayImages([]);
    setSelectedImageIndex(0);
  };

  const handleApplyCrop = async (croppedDataUrl: string) => {
    setRawImages(prev => {
      const next = [...prev];
      next[selectedImageIndex] = croppedDataUrl;
      return next;
    });

    if (filter !== 'original') {
      try {
        setIsEnhancing(true);
        const res = await enhanceDocumentFile(croppedDataUrl, { filter });
        setDisplayImages(prev => {
          const next = [...prev];
          next[selectedImageIndex] = res.dataUrl;
          return next;
        });
      } catch (err) {
        console.error('Enhance after crop error:', err);
      } finally {
        setIsEnhancing(false);
      }
    } else {
      setDisplayImages(prev => {
        const next = [...prev];
        next[selectedImageIndex] = croppedDataUrl;
        return next;
      });
    }
  };

  // Convert cleaned images into File objects and send to parent
  const handleFinish = async () => {
    stopCamera();
    const targetImages = displayImages.length > 0 ? displayImages : rawImages;
    if (targetImages.length === 0) return;

    const files: File[] = [];
    for (let i = 0; i < targetImages.length; i++) {
      const dataUrl = targetImages[i];
      const parts = dataUrl.split(',');
      const byteString = atob(parts[1]);
      const mime = parts[0].match(/:(.*?);/)?.[1] || 'image/jpeg';
      const ab = new ArrayBuffer(byteString.length);
      const ia = new Uint8Array(ab);
      for (let j = 0; j < byteString.length; j++) {
        ia[j] = byteString.charCodeAt(j);
      }
      const blob = new Blob([ab], { type: mime });
      files.push(new File([blob], `scanned-clean-${i + 1}.jpg`, { type: mime }));
    }

    onCapturePages(files);
    notifyUserTaskComplete(
      'Document Scanned & Enhanced!',
      `Successfully processed ${files.length} clean document page${files.length > 1 ? 's' : ''}.`
    );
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

      {/* 1. TOP SIDE: CAPTURED PAGES & REAL-TIME PREVIEW (SHOWN AT TOP WHEN IMAGES EXIST) */}
      {rawImages.length > 0 && (
        <div className="p-4 sm:p-5 rounded-2xl border border-border bg-card shadow-sm space-y-4">
          <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-2.5 pb-2 border-b border-border/60">
            <div>
              <span className="text-sm sm:text-base font-bold flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 text-emerald-500" />
                Scanned Page {selectedImageIndex + 1} of {rawImages.length}
                {isEnhancing && (
                  <span className="inline-flex items-center gap-1 text-xs text-primary font-normal">
                    <Loader2 className="w-3 h-3 animate-spin" />
                    Cleaning shadows...
                  </span>
                )}
              </span>
              <p className="text-xs text-muted-foreground">
                Shadows erased • Pure bright white page
              </p>
            </div>

            <div className="flex items-center gap-2 w-full sm:w-auto">
              <Button
                variant="outline"
                size="sm"
                onClick={clearAllSnapshots}
                className="text-xs text-muted-foreground h-9 touch-manipulation"
              >
                Clear All
              </Button>
              <Button
                size="sm"
                onClick={handleFinish}
                className="gap-1.5 bg-primary hover:bg-primary/90 text-white font-semibold flex-1 sm:flex-initial h-9 touch-manipulation active:scale-95 shadow-md"
              >
                <Sparkles className="w-4 h-4" />
                Convert {rawImages.length} {rawImages.length === 1 ? 'Page' : 'Pages'} to PDF
              </Button>
            </div>
          </div>

          {/* LARGE TOP PREVIEW OF CURRENTLY SELECTED IMAGE */}
          <div className="relative aspect-[3/4] max-h-[380px] sm:max-h-[460px] mx-auto rounded-xl overflow-hidden border bg-white shadow-inner flex items-center justify-center p-1.5">
            <img
              src={(displayImages.length > 0 ? displayImages : rawImages)[selectedImageIndex] || rawImages[0]}
              alt={`Page ${selectedImageIndex + 1}`}
              className="w-full h-full object-contain"
            />
            <span className="absolute bottom-2.5 left-2.5 bg-black/80 text-white text-xs font-semibold px-2.5 py-1 rounded-md backdrop-blur-sm shadow-sm">
              Page #{selectedImageIndex + 1}
            </span>
            <div className="absolute top-2.5 right-2.5 flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => setIsCropModalOpen(true)}
                className="px-2.5 py-1 bg-black/80 hover:bg-black text-white text-xs font-semibold rounded-lg shadow-md border border-white/20 backdrop-blur-sm flex items-center gap-1.5 transition-all hover:scale-105 active:scale-95 touch-manipulation"
                title="Crop & trim page margins"
              >
                <Crop className="w-3.5 h-3.5 text-emerald-400" />
                <span>Crop Page</span>
              </button>
              <button
                type="button"
                onClick={() => removeSnapshot(selectedImageIndex)}
                className="p-1.5 bg-destructive/90 text-white rounded-lg shadow-md hover:bg-destructive transition-colors touch-manipulation"
                title="Remove this page"
              >
                <Trash2 className="w-4 h-4" />
              </button>
            </div>
          </div>

          {/* REAL-TIME FILTER BUTTONS DIRECTLY UNDER THE TOP PREVIEW */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 pt-1">
            {[
              { id: 'magic-color', name: '✨ Magic Clean', desc: 'Whitens paper & pops ink' },
              { id: 'black-and-white', name: '📄 B&W Notes', desc: 'Crisp black text' },
              { id: 'shadow-removal', name: '🪄 Remove Shadows', desc: 'Flattens lighting' },
              { id: 'original', name: '📷 Original', desc: 'Raw camera photo' },
            ].map(f => (
              <button
                key={f.id}
                type="button"
                onClick={() => setFilter(f.id as DocumentScanFilter)}
                className={cn(
                  'p-2.5 rounded-xl text-left border transition-all touch-manipulation select-none active:scale-95',
                  filter === f.id
                    ? 'bg-primary text-white border-primary shadow-sm ring-2 ring-primary/20'
                    : 'bg-card text-foreground border-border/80 hover:border-primary/40'
                )}
              >
                <span className="text-xs font-bold block leading-snug">{f.name}</span>
                <span className={cn('text-[10px] line-clamp-1 mt-0.5', filter === f.id ? 'text-white/85' : 'text-muted-foreground')}>
                  {f.desc}
                </span>
              </button>
            ))}
          </div>

          {/* HORIZONTAL THUMBNAILS: CLICKING ANY IMAGE SHOWS IT ON TOP */}
          <div className="space-y-1.5 pt-2 border-t border-border/60">
            <span className="text-xs font-semibold text-muted-foreground">All Pages (click any image to view on top):</span>
            <div className="flex items-center gap-2.5 overflow-x-auto pb-2 pt-1 no-scrollbar">
              {(displayImages.length > 0 ? displayImages : rawImages).map((src, index) => (
                <div
                  key={index}
                  onClick={() => setSelectedImageIndex(index)}
                  className={cn(
                    'relative shrink-0 w-20 sm:w-24 aspect-[3/4] rounded-xl overflow-hidden border-2 cursor-pointer group bg-white shadow-xs transition-all touch-manipulation',
                    selectedImageIndex === index
                      ? 'border-primary ring-2 ring-primary/40 scale-105 shadow-md'
                      : 'border-border hover:border-primary/50'
                  )}
                >
                  <img
                    src={src}
                    alt={`Page ${index + 1}`}
                    className="w-full h-full object-contain bg-white"
                  />
                  <span className="absolute bottom-1 left-1 bg-black/80 text-white text-[9px] font-semibold px-1 rounded">
                    #{index + 1}
                  </span>
                  {selectedImageIndex === index && (
                    <span className="absolute top-1 left-1 bg-primary text-white text-[9px] font-bold px-1 rounded">
                      Active
                    </span>
                  )}
                </div>
              ))}

              {/* Add Page Card in Strip */}
              <button
                type="button"
                onClick={() => nativeCameraInputRef.current?.click()}
                className="shrink-0 w-20 sm:w-24 aspect-[3/4] rounded-xl border-2 border-dashed border-primary/40 hover:border-primary bg-primary/5 flex flex-col items-center justify-center gap-1 text-primary transition-all hover:bg-primary/10 touch-manipulation select-none active:scale-95"
              >
                <Plus className="w-5 h-5" />
                <span className="text-[10px] font-semibold">Add Page</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* 2. INITIAL FILTER CONTROLS (ONLY WHEN NO IMAGES YET CAPTURED) */}
      {rawImages.length === 0 && (
        <div className="p-3.5 sm:p-4 rounded-2xl bg-card border border-border/80 shadow-sm space-y-2">
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
            {[
              { id: 'magic-color', name: '✨ Magic Clean', desc: 'Whitens paper & preserves ink' },
              { id: 'black-and-white', name: '📄 B&W Notes', desc: 'Crisp black text' },
              { id: 'shadow-removal', name: '🪄 Remove Shadows', desc: 'Flattens shadows' },
              { id: 'original', name: '📷 Original', desc: 'Raw camera photo' },
            ].map(f => (
              <button
                key={f.id}
                type="button"
                onClick={() => setFilter(f.id as DocumentScanFilter)}
                className={cn(
                  'p-2.5 rounded-xl text-left border transition-all touch-manipulation select-none active:scale-95',
                  filter === f.id
                    ? 'bg-primary text-white border-primary shadow-sm ring-2 ring-primary/20'
                    : 'bg-card text-foreground border-border/80 hover:border-primary/40'
                )}
              >
                <span className="text-xs font-bold block leading-snug">{f.name}</span>
                <span className={cn('text-[10px] line-clamp-1 mt-0.5', filter === f.id ? 'text-white/85' : 'text-muted-foreground')}>
                  {f.desc}
                </span>
              </button>
            ))}
          </div>
        </div>
      )}

      {/* 3. CAMERA CAPTURE / CONTROLS SECTION */}
      {!cameraActive ? (
        <div className={cn(
          'border-2 border-dashed rounded-2xl bg-card border-border/80 text-center space-y-4',
          rawImages.length > 0 ? 'p-4 sm:p-5' : 'p-5 sm:p-8 space-y-5'
        )}>
          {rawImages.length === 0 && (
            <div className="w-14 h-14 sm:w-16 sm:h-16 rounded-2xl bg-primary/10 text-primary flex items-center justify-center mx-auto shadow-sm">
              <Camera className="w-7 h-7 sm:w-8 sm:h-8" />
            </div>
          )}

          <div className="space-y-1 max-w-md mx-auto">
            <h3 className={cn('font-bold font-headline', rawImages.length > 0 ? 'text-base' : 'text-lg sm:text-xl')}>
              {rawImages.length > 0 ? 'Add More Document Pages' : 'Scan Document or Notes with Camera'}
            </h3>
            {rawImages.length === 0 && (
              <p className="text-xs sm:text-sm text-muted-foreground leading-relaxed">
                Use your phone camera or webcam to capture notes, documents, book pages, or receipts.
              </p>
            )}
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
              className={cn(
                'w-full sm:w-auto gap-2 bg-primary hover:bg-primary/90 text-white font-semibold shadow-md text-sm sm:text-base flex-1 touch-manipulation active:scale-95 transition-transform',
                rawImages.length > 0 ? 'py-4 h-12' : 'py-6'
              )}
            >
              <Camera className="w-5 h-5" />
              {rawImages.length > 0 ? 'Snap Next Page' : 'Snap with Phone Camera'}
            </Button>

            {/* Live WebRTC Viewfinder Button */}
            <Button
              variant="outline"
              size="lg"
              onClick={() => startCamera()}
              className={cn(
                'w-full sm:w-auto gap-2 text-sm sm:text-base flex-1 border-border/80 hover:border-primary/50 touch-manipulation active:scale-95 transition-transform',
                rawImages.length > 0 ? 'py-4 h-12' : 'py-6'
              )}
            >
              <Video className="w-5 h-5 text-muted-foreground" />
              Live Viewfinder
            </Button>
          </div>

          {/* Secondary Actions */}
          <div className="pt-1 flex items-center justify-center gap-4 text-xs text-muted-foreground">
            <button
              type="button"
              onClick={() => galleryInputRef.current?.click()}
              className="inline-flex items-center gap-1.5 hover:text-primary transition-colors underline-offset-4 hover:underline touch-manipulation"
            >
              <Upload className="w-3.5 h-3.5" />
              Upload Photos / Notes from Gallery
            </button>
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
                className="rounded-full bg-black/70 text-white hover:bg-black/90 h-11 w-11 shadow-lg border border-white/20 touch-manipulation active:scale-95"
                onClick={toggleFacingMode}
                title="Switch Camera (Front/Back)"
              >
                <SwitchCamera className="w-5 h-5" />
              </Button>

              {/* Shutter Snap Button */}
              <Button
                size="lg"
                className="rounded-full h-16 w-16 p-0 bg-white text-black hover:bg-white/90 shadow-2xl border-4 border-primary ring-4 ring-white/40 active:scale-95 transition-transform touch-manipulation"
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
                className="rounded-full bg-black/70 text-white hover:bg-black/90 h-11 px-4 shadow-lg border border-white/20 text-xs touch-manipulation"
                onClick={stopCamera}
              >
                Close
              </Button>
            </div>
          </div>
        </div>
      )}

      {/* Interactive Page Crop Modal */}
      {rawImages[selectedImageIndex] && (
        <PageCropModal
          isOpen={isCropModalOpen}
          imageUrl={rawImages[selectedImageIndex]}
          pageNumber={selectedImageIndex + 1}
          onApplyCrop={handleApplyCrop}
          onClose={() => setIsCropModalOpen(false)}
        />
      )}
    </div>
  );
}
