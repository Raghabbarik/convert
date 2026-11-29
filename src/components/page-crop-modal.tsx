'use client';

import React, { useState, useRef, useEffect, useCallback } from 'react';
import { Button } from '@/components/ui/button';
import {
  Check,
  X,
  RotateCw,
  RotateCcw,
  Sparkles,
  Maximize2,
  Crop,
  Layers,
} from 'lucide-react';
import { cn } from '@/lib/utils';

export interface PageCropModalProps {
  isOpen: boolean;
  imageUrl: string;
  pageNumber: number;
  onApplyCrop: (croppedDataUrl: string) => void;
  onClose: () => void;
}

interface CropMargins {
  top: number;
  right: number;
  bottom: number;
  left: number;
}

type HandleType =
  | 'tl'
  | 'tr'
  | 'bl'
  | 'br'
  | 'top'
  | 'bottom'
  | 'left'
  | 'right'
  | 'move'
  | null;

export function PageCropModal({
  isOpen,
  imageUrl,
  pageNumber,
  onApplyCrop,
  onClose,
}: PageCropModalProps) {
  const [currentImage, setCurrentImage] = useState<string>(imageUrl);
  const [crop, setCrop] = useState<CropMargins>({ top: 4, right: 4, bottom: 4, left: 4 });
  const [activeHandle, setActiveHandle] = useState<HandleType>(null);
  const [isProcessing, setIsProcessing] = useState(false);

  const containerRef = useRef<HTMLDivElement>(null);
  const imageRef = useRef<HTMLImageElement>(null);
  const dragStartRef = useRef<{
    pointerX: number;
    pointerY: number;
    crop: CropMargins;
  }>({
    pointerX: 0,
    pointerY: 0,
    crop: { top: 4, right: 4, bottom: 4, left: 4 },
  });

  useEffect(() => {
    setCurrentImage(imageUrl);
    setCrop({ top: 4, right: 4, bottom: 4, left: 4 });
  }, [imageUrl, isOpen]);

  // Handle pointer down on handles or crop box
  const handlePointerDown = (handle: HandleType, e: React.PointerEvent) => {
    e.preventDefault();
    e.stopPropagation();
    (e.target as HTMLElement).setPointerCapture(e.pointerId);

    if (!containerRef.current) return;
    const rect = containerRef.current.getBoundingClientRect();
    const px = ((e.clientX - rect.left) / rect.width) * 100;
    const py = ((e.clientY - rect.top) / rect.height) * 100;

    dragStartRef.current = {
      pointerX: px,
      pointerY: py,
      crop: { ...crop },
    };
    setActiveHandle(handle);
  };

  const handlePointerMove = useCallback(
    (e: React.PointerEvent) => {
      if (!activeHandle || !containerRef.current) return;

      const rect = containerRef.current.getBoundingClientRect();
      const currentX = Math.max(0, Math.min(100, ((e.clientX - rect.left) / rect.width) * 100));
      const currentY = Math.max(0, Math.min(100, ((e.clientY - rect.top) / rect.height) * 100));

      const deltaX = currentX - dragStartRef.current.pointerX;
      const deltaY = currentY - dragStartRef.current.pointerY;
      const initial = dragStartRef.current.crop;

      setCrop(() => {
        let { top, right, bottom, left } = { ...initial };

        if (activeHandle === 'move') {
          const width = 100 - initial.left - initial.right;
          const height = 100 - initial.top - initial.bottom;

          let newLeft = initial.left + deltaX;
          let newTop = initial.top + deltaY;

          // Clamp within boundaries
          newLeft = Math.max(0, Math.min(100 - width, newLeft));
          newTop = Math.max(0, Math.min(100 - height, newTop));

          return {
            left: Math.round(newLeft * 10) / 10,
            top: Math.round(newTop * 10) / 10,
            right: Math.round((100 - newLeft - width) * 10) / 10,
            bottom: Math.round((100 - newTop - height) * 10) / 10,
          };
        }

        if (activeHandle === 'tl' || activeHandle === 'top' || activeHandle === 'tr') {
          top = Math.max(0, Math.min(100 - initial.bottom - 10, initial.top + deltaY));
        }
        if (activeHandle === 'bl' || activeHandle === 'bottom' || activeHandle === 'br') {
          bottom = Math.max(0, Math.min(100 - initial.top - 10, initial.bottom - deltaY));
        }
        if (activeHandle === 'tl' || activeHandle === 'left' || activeHandle === 'bl') {
          left = Math.max(0, Math.min(100 - initial.right - 10, initial.left + deltaX));
        }
        if (activeHandle === 'tr' || activeHandle === 'right' || activeHandle === 'br') {
          right = Math.max(0, Math.min(100 - initial.left - 10, initial.right - deltaX));
        }

        return {
          top: Math.round(top * 10) / 10,
          right: Math.round(right * 10) / 10,
          bottom: Math.round(bottom * 10) / 10,
          left: Math.round(left * 10) / 10,
        };
      });
    },
    [activeHandle]
  );

  const handlePointerUp = (e: React.PointerEvent) => {
    if (activeHandle) {
      try {
        (e.target as HTMLElement).releasePointerCapture(e.pointerId);
      } catch {
        // Ignore if already released
      }
      setActiveHandle(null);
    }
  };

  // Rotate current working image by 90 degrees clockwise
  const handleRotate = async (degrees: 90 | -90 = 90) => {
    setIsProcessing(true);
    try {
      const img = new Image();
      await new Promise<void>((resolve, reject) => {
        img.onload = () => resolve();
        img.onerror = reject;
        img.src = currentImage;
      });

      const canvas = document.createElement('canvas');
      canvas.width = img.height;
      canvas.height = img.width;
      const ctx = canvas.getContext('2d');
      if (!ctx) return;

      ctx.translate(canvas.width / 2, canvas.height / 2);
      ctx.rotate((degrees * Math.PI) / 180);
      ctx.drawImage(img, -img.width / 2, -img.height / 2);

      const rotatedUrl = canvas.toDataURL('image/jpeg', 0.95);
      setCurrentImage(rotatedUrl);
      setCrop({ top: 4, right: 4, bottom: 4, left: 4 });
    } catch (err) {
      console.error('Rotation error:', err);
    } finally {
      setIsProcessing(false);
    }
  };

  // Perform full resolution pixel crop and return cropped dataUrl
  const handleApply = async () => {
    setIsProcessing(true);
    try {
      const img = new Image();
      await new Promise<void>((resolve, reject) => {
        img.onload = () => resolve();
        img.onerror = reject;
        img.src = currentImage;
      });

      const naturalWidth = img.naturalWidth || img.width;
      const naturalHeight = img.naturalHeight || img.height;

      const sx = Math.max(0, Math.round((crop.left / 100) * naturalWidth));
      const sy = Math.max(0, Math.round((crop.top / 100) * naturalHeight));
      const sWidth = Math.max(10, Math.round(((100 - crop.left - crop.right) / 100) * naturalWidth));
      const sHeight = Math.max(10, Math.round(((100 - crop.top - crop.bottom) / 100) * naturalHeight));

      const canvas = document.createElement('canvas');
      canvas.width = sWidth;
      canvas.height = sHeight;
      const ctx = canvas.getContext('2d');
      if (!ctx) return;

      ctx.drawImage(img, sx, sy, sWidth, sHeight, 0, 0, sWidth, sHeight);
      const croppedDataUrl = canvas.toDataURL('image/jpeg', 0.95);

      onApplyCrop(croppedDataUrl);
      onClose();
    } catch (err) {
      console.error('Crop application error:', err);
    } finally {
      setIsProcessing(false);
    }
  };

  if (!isOpen) return null;

  const boxWidth = Math.max(10, 100 - crop.left - crop.right);
  const boxHeight = Math.max(10, 100 - crop.top - crop.bottom);

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/85 backdrop-blur-sm p-2 sm:p-4 animate-in fade-in duration-200">
      <div className="relative w-full max-w-2xl max-h-[96vh] flex flex-col bg-zinc-950 border border-zinc-800 rounded-2xl shadow-2xl overflow-hidden">
        {/* Top Header */}
        <div className="flex items-center justify-between px-4 py-3 border-b border-zinc-800 bg-zinc-900/60">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-lg bg-primary/20 text-primary flex items-center justify-center">
              <Crop className="w-4 h-4" />
            </div>
            <div>
              <h3 className="text-sm font-bold text-white">Crop Page #{pageNumber}</h3>
              <p className="text-[11px] text-zinc-400">Drag corners or edges to trim borders</p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <Button
              type="button"
              variant="ghost"
              size="sm"
              onClick={onClose}
              disabled={isProcessing}
              className="text-zinc-400 hover:text-white h-8 px-2.5 text-xs rounded-lg"
            >
              <X className="w-4 h-4 mr-1" />
              Cancel
            </Button>
            <Button
              type="button"
              size="sm"
              onClick={handleApply}
              disabled={isProcessing}
              className="bg-emerald-600 hover:bg-emerald-700 text-white font-bold h-8 px-3 text-xs rounded-lg shadow-sm"
            >
              <Check className="w-4 h-4 mr-1" />
              Apply Crop
            </Button>
          </div>
        </div>

        {/* Center Interactive Cropper Area */}
        <div className="flex-1 flex items-center justify-center p-3 sm:p-6 overflow-hidden bg-black/60 select-none">
          <div
            ref={containerRef}
            onPointerMove={handlePointerMove}
            onPointerUp={handlePointerUp}
            className="relative max-w-full max-h-[62vh] aspect-[3/4] rounded-lg overflow-hidden touch-none cursor-crosshair shadow-2xl border border-zinc-800"
          >
            {/* The Document Image */}
            <img
              ref={imageRef}
              src={currentImage}
              alt="Crop target"
              className="w-full h-full object-contain pointer-events-none select-none"
            />

            {/* Dark Mask Top */}
            <div
              className="absolute left-0 right-0 top-0 bg-black/65 pointer-events-none transition-all"
              style={{ height: `${crop.top}%` }}
            />
            {/* Dark Mask Bottom */}
            <div
              className="absolute left-0 right-0 bottom-0 bg-black/65 pointer-events-none transition-all"
              style={{ height: `${crop.bottom}%` }}
            />
            {/* Dark Mask Left */}
            <div
              className="absolute left-0 bg-black/65 pointer-events-none transition-all"
              style={{
                top: `${crop.top}%`,
                bottom: `${crop.bottom}%`,
                width: `${crop.left}%`,
              }}
            />
            {/* Dark Mask Right */}
            <div
              className="absolute right-0 bg-black/65 pointer-events-none transition-all"
              style={{
                top: `${crop.top}%`,
                bottom: `${crop.bottom}%`,
                width: `${crop.right}%`,
              }}
            />

            {/* Active Crop Box with Rule of Thirds Grid */}
            <div
              onPointerDown={e => handlePointerDown('move', e)}
              className="absolute border-2 border-emerald-400 shadow-sm cursor-move touch-none"
              style={{
                top: `${crop.top}%`,
                left: `${crop.left}%`,
                width: `${boxWidth}%`,
                height: `${boxHeight}%`,
              }}
            >
              {/* Rule of Thirds Grid Lines */}
              <div className="absolute inset-0 pointer-events-none grid grid-cols-3 grid-rows-3 opacity-30">
                <div className="border-r border-b border-emerald-300" />
                <div className="border-r border-b border-emerald-300" />
                <div className="border-b border-emerald-300" />
                <div className="border-r border-b border-emerald-300" />
                <div className="border-r border-b border-emerald-300" />
                <div className="border-b border-emerald-300" />
                <div className="border-r border-emerald-300" />
                <div className="border-r border-emerald-300" />
                <div />
              </div>

              {/* Center Move Hint Pill */}
              <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
                <span className="bg-black/60 text-white/90 text-[10px] px-2 py-0.5 rounded-full font-mono backdrop-blur-xs">
                  {Math.round(boxWidth)}% × {Math.round(boxHeight)}%
                </span>
              </div>

              {/* Corner Handles */}
              {/* Top-Left */}
              <div
                onPointerDown={e => handlePointerDown('tl', e)}
                className="absolute -top-3 -left-3 w-7 h-7 bg-white border-2 border-emerald-500 rounded-full cursor-nwse-resize shadow-md flex items-center justify-center hover:scale-110 active:scale-95 transition-transform touch-none"
              >
                <div className="w-2 h-2 bg-emerald-600 rounded-full" />
              </div>

              {/* Top-Right */}
              <div
                onPointerDown={e => handlePointerDown('tr', e)}
                className="absolute -top-3 -right-3 w-7 h-7 bg-white border-2 border-emerald-500 rounded-full cursor-nesw-resize shadow-md flex items-center justify-center hover:scale-110 active:scale-95 transition-transform touch-none"
              >
                <div className="w-2 h-2 bg-emerald-600 rounded-full" />
              </div>

              {/* Bottom-Left */}
              <div
                onPointerDown={e => handlePointerDown('bl', e)}
                className="absolute -bottom-3 -left-3 w-7 h-7 bg-white border-2 border-emerald-500 rounded-full cursor-nesw-resize shadow-md flex items-center justify-center hover:scale-110 active:scale-95 transition-transform touch-none"
              >
                <div className="w-2 h-2 bg-emerald-600 rounded-full" />
              </div>

              {/* Bottom-Right */}
              <div
                onPointerDown={e => handlePointerDown('br', e)}
                className="absolute -bottom-3 -right-3 w-7 h-7 bg-white border-2 border-emerald-500 rounded-full cursor-nwse-resize shadow-md flex items-center justify-center hover:scale-110 active:scale-95 transition-transform touch-none"
              >
                <div className="w-2 h-2 bg-emerald-600 rounded-full" />
              </div>

              {/* Edge Handles */}
              {/* Top Edge */}
              <div
                onPointerDown={e => handlePointerDown('top', e)}
                className="absolute -top-1.5 left-1/2 -translate-x-1/2 w-8 h-3 bg-white/90 border border-emerald-500 rounded-full cursor-ns-resize touch-none"
              />
              {/* Bottom Edge */}
              <div
                onPointerDown={e => handlePointerDown('bottom', e)}
                className="absolute -bottom-1.5 left-1/2 -translate-x-1/2 w-8 h-3 bg-white/90 border border-emerald-500 rounded-full cursor-ns-resize touch-none"
              />
              {/* Left Edge */}
              <div
                onPointerDown={e => handlePointerDown('left', e)}
                className="absolute -left-1.5 top-1/2 -translate-y-1/2 w-3 h-8 bg-white/90 border border-emerald-500 rounded-full cursor-ew-resize touch-none"
              />
              {/* Right Edge */}
              <div
                onPointerDown={e => handlePointerDown('right', e)}
                className="absolute -right-1.5 top-1/2 -translate-y-1/2 w-3 h-8 bg-white/90 border border-emerald-500 rounded-full cursor-ew-resize touch-none"
              />
            </div>
          </div>
        </div>

        {/* Bottom Toolbar & Quick Presets */}
        <div className="px-4 py-3 bg-zinc-900 border-t border-zinc-800 flex flex-wrap items-center justify-between gap-2 text-xs">
          <div className="flex items-center gap-1.5">
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => handleRotate(90)}
              disabled={isProcessing}
              className="h-8 gap-1 border-zinc-700 bg-zinc-800 hover:bg-zinc-700 text-zinc-200 text-xs rounded-lg"
            >
              <RotateCw className="w-3.5 h-3.5" />
              Rotate 90°
            </Button>
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => setCrop({ top: 0, right: 0, bottom: 0, left: 0 })}
              className="h-8 gap-1 border-zinc-700 bg-zinc-800 hover:bg-zinc-700 text-zinc-200 text-xs rounded-lg"
            >
              <Maximize2 className="w-3.5 h-3.5" />
              Full Page
            </Button>
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => setCrop({ top: 6, right: 6, bottom: 6, left: 6 })}
              className="h-8 gap-1 border-zinc-700 bg-zinc-800 hover:bg-zinc-700 text-zinc-200 text-xs rounded-lg"
            >
              <Layers className="w-3.5 h-3.5" />
              Trim 6% Edges
            </Button>
          </div>

          <div className="flex items-center gap-2">
            <Button
              type="button"
              size="sm"
              onClick={handleApply}
              disabled={isProcessing}
              className="bg-emerald-600 hover:bg-emerald-700 text-white font-bold h-8 px-4 text-xs rounded-lg shadow-sm"
            >
              <Check className="w-4 h-4 mr-1.5" />
              Done
            </Button>
          </div>
        </div>
      </div>
    </div>
  );
}
