'use client';

import React from 'react';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { 
  RotateCw, 
  RotateCcw, 
  Trash2, 
  ArrowLeft, 
  ArrowRight, 
  Check, 
  X,
  CheckSquare,
  Square
} from 'lucide-react';
import { cn } from '@/lib/utils';
import type { PageThumbnail } from '@/lib/pdf-engine';

export type PageGridMode = 'select' | 'remove' | 'organize' | 'rotate';

export interface PageGridItem extends PageThumbnail {
  isSelected?: boolean;
  isMarkedForRemoval?: boolean;
  rotationDelta: number; // 0, 90, 180, 270
}

interface PdfPageGridProps {
  mode: PageGridMode;
  items: PageGridItem[];
  onItemsChange: (items: PageGridItem[]) => void;
  className?: string;
}

export function PdfPageGrid({
  mode,
  items,
  onItemsChange,
  className,
}: PdfPageGridProps) {
  // Quick bulk selection helpers
  const handleSelectAll = (select: boolean) => {
    if (mode === 'remove') {
      onItemsChange(items.map(item => ({ ...item, isMarkedForRemoval: select })));
    } else {
      onItemsChange(items.map(item => ({ ...item, isSelected: select })));
    }
  };

  const handleSelectOdd = () => {
    onItemsChange(
      items.map(item => {
        const isOdd = item.pageNumber % 2 !== 0;
        return mode === 'remove'
          ? { ...item, isMarkedForRemoval: isOdd }
          : { ...item, isSelected: isOdd };
      })
    );
  };

  const handleSelectEven = () => {
    onItemsChange(
      items.map(item => {
        const isEven = item.pageNumber % 2 === 0;
        return mode === 'remove'
          ? { ...item, isMarkedForRemoval: isEven }
          : { ...item, isSelected: isEven };
      })
    );
  };

  const handleInvert = () => {
    onItemsChange(
      items.map(item =>
        mode === 'remove'
          ? { ...item, isMarkedForRemoval: !item.isMarkedForRemoval }
          : { ...item, isSelected: !item.isSelected }
      )
    );
  };

  const handleRotateAll = (angle: number) => {
    onItemsChange(
      items.map(item => ({
        ...item,
        rotationDelta: (item.rotationDelta + angle + 360) % 360,
      }))
    );
  };

  // Item-level actions
  const toggleItem = (index: number) => {
    const updated = [...items];
    if (mode === 'remove') {
      updated[index] = {
        ...updated[index],
        isMarkedForRemoval: !updated[index].isMarkedForRemoval,
      };
    } else if (mode === 'select' || mode === 'split' as any) {
      updated[index] = {
        ...updated[index],
        isSelected: !updated[index].isSelected,
      };
    } else if (mode === 'rotate') {
      updated[index] = {
        ...updated[index],
        rotationDelta: (updated[index].rotationDelta + 90) % 360,
      };
    }
    onItemsChange(updated);
  };

  const rotateSingle = (index: number, e: React.MouseEvent) => {
    e.stopPropagation();
    const updated = [...items];
    updated[index] = {
      ...updated[index],
      rotationDelta: (updated[index].rotationDelta + 90) % 360,
    };
    onItemsChange(updated);
  };

  const moveItem = (index: number, direction: 'left' | 'right', e: React.MouseEvent) => {
    e.stopPropagation();
    const newIndex = direction === 'left' ? index - 1 : index + 1;
    if (newIndex < 0 || newIndex >= items.length) return;
    const updated = [...items];
    const temp = updated[index];
    updated[index] = updated[newIndex];
    updated[newIndex] = temp;
    onItemsChange(updated);
  };

  const deleteSingle = (index: number, e: React.MouseEvent) => {
    e.stopPropagation();
    if (items.length <= 1) return;
    const updated = items.filter((_, i) => i !== index);
    onItemsChange(updated);
  };

  const selectedCount = items.filter(i => i.isSelected).length;
  const removalCount = items.filter(i => i.isMarkedForRemoval).length;
  const remainingCount = items.length - removalCount;

  return (
    <div className={cn('space-y-4', className)}>
      {/* Quick Action Toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-2 p-3 bg-muted/60 rounded-xl border border-border/70 backdrop-blur-sm">
        <div className="flex flex-wrap items-center gap-1.5 text-xs sm:text-sm">
          {mode === 'remove' ? (
            <span className="font-medium text-muted-foreground mr-2">
              Mark to delete: <strong className="text-destructive font-bold">{removalCount}</strong> ({remainingCount} will remain)
            </span>
          ) : mode === 'select' ? (
            <span className="font-medium text-muted-foreground mr-2">
              Selected: <strong className="text-primary font-bold">{selectedCount}</strong> / {items.length} pages
            </span>
          ) : (
            <span className="font-medium text-muted-foreground mr-2">
              Total Pages: <strong>{items.length}</strong>
            </span>
          )}

          {mode !== 'organize' && (
            <>
              <Button
                variant="outline"
                size="sm"
                className="h-7 text-xs px-2.5"
                onClick={() => handleSelectAll(true)}
              >
                Select All
              </Button>
              <Button
                variant="ghost"
                size="sm"
                className="h-7 text-xs px-2.5"
                onClick={() => handleSelectAll(false)}
              >
                Clear
              </Button>
              <Button
                variant="ghost"
                size="sm"
                className="h-7 text-xs px-2.5 hidden sm:inline-flex"
                onClick={handleSelectOdd}
              >
                Odds
              </Button>
              <Button
                variant="ghost"
                size="sm"
                className="h-7 text-xs px-2.5 hidden sm:inline-flex"
                onClick={handleSelectEven}
              >
                Evens
              </Button>
              <Button
                variant="ghost"
                size="sm"
                className="h-7 text-xs px-2.5"
                onClick={handleInvert}
              >
                Invert
              </Button>
            </>
          )}
        </div>

        {/* Global Rotation Actions */}
        <div className="flex items-center gap-1">
          <Button
            variant="outline"
            size="sm"
            className="h-7 text-xs px-2.5 gap-1"
            onClick={() => handleRotateAll(-90)}
            title="Rotate All 90° Left"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">Rotate Left</span>
          </Button>
          <Button
            variant="outline"
            size="sm"
            className="h-7 text-xs px-2.5 gap-1"
            onClick={() => handleRotateAll(90)}
            title="Rotate All 90° Right"
          >
            <RotateCw className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">Rotate Right</span>
          </Button>
        </div>
      </div>

      {/* Pages Grid */}
      <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-3 max-h-[560px] overflow-y-auto p-2 border border-border/50 rounded-2xl bg-background/50">
        {items.map((item, index) => {
          const isRemoval = mode === 'remove' && item.isMarkedForRemoval;
          const isSelected = mode === 'select' && item.isSelected;

          return (
            <div
              key={`${item.pageNumber}-${index}`}
              onClick={() => toggleItem(index)}
              className={cn(
                'group relative rounded-xl border-2 transition-all duration-200 cursor-pointer overflow-hidden bg-card p-2 shadow-sm hover:shadow-md select-none',
                isRemoval && 'border-destructive bg-destructive/10 opacity-70',
                isSelected && 'border-primary ring-2 ring-primary/20 bg-primary/5',
                !isRemoval && !isSelected && 'border-border/60 hover:border-primary/50'
              )}
            >
              {/* Badge & Index Header */}
              <div className="flex items-center justify-between mb-1.5 px-0.5">
                <span className="text-[11px] font-semibold text-muted-foreground flex items-center gap-1">
                  Page {item.pageNumber}
                </span>

                {item.rotationDelta !== 0 && (
                  <Badge variant="secondary" className="text-[10px] px-1 py-0 h-4">
                    {item.rotationDelta}°
                  </Badge>
                )}

                {/* Status indicator badges */}
                {mode === 'remove' && (
                  <span
                    className={cn(
                      'w-5 h-5 rounded-full flex items-center justify-center text-xs transition-colors',
                      isRemoval
                        ? 'bg-destructive text-destructive-foreground'
                        : 'border border-muted-foreground/30 text-muted-foreground group-hover:border-destructive/60'
                    )}
                  >
                    {isRemoval ? <X className="w-3 h-3" /> : null}
                  </span>
                )}

                {mode === 'select' && (
                  <span
                    className={cn(
                      'w-5 h-5 rounded-full flex items-center justify-center text-xs transition-colors',
                      isSelected
                        ? 'bg-primary text-primary-foreground'
                        : 'border border-muted-foreground/30 text-muted-foreground group-hover:border-primary/60'
                    )}
                  >
                    {isSelected ? <Check className="w-3 h-3" /> : null}
                  </span>
                )}
              </div>

              {/* Page Thumbnail with Rotation */}
              <div className="relative aspect-[3/4] w-full rounded-lg overflow-hidden bg-muted/40 flex items-center justify-center border border-border/40">
                <img
                  src={item.dataUrl}
                  alt={`Page ${item.pageNumber}`}
                  className="max-w-full max-h-full object-contain transition-transform duration-200"
                  style={{
                    transform: `rotate(${item.rotationDelta}deg)`,
                  }}
                  loading="lazy"
                />

                {/* Strikethrough overlay when marked for removal */}
                {isRemoval && (
                  <div className="absolute inset-0 bg-destructive/20 backdrop-blur-[1px] flex items-center justify-center">
                    <span className="p-2 rounded-full bg-destructive text-destructive-foreground shadow-lg">
                      <Trash2 className="w-5 h-5" />
                    </span>
                  </div>
                )}
              </div>

              {/* Action Buttons for Organize & Rotate mode */}
              <div className="mt-2 flex items-center justify-between gap-1">
                {mode === 'organize' && (
                  <div className="flex items-center gap-0.5">
                    <Button
                      variant="ghost"
                      size="icon"
                      className="h-6 w-6 rounded-md hover:bg-muted"
                      disabled={index === 0}
                      onClick={(e) => moveItem(index, 'left', e)}
                      title="Move Left"
                    >
                      <ArrowLeft className="w-3 h-3" />
                    </Button>
                    <Button
                      variant="ghost"
                      size="icon"
                      className="h-6 w-6 rounded-md hover:bg-muted"
                      disabled={index === items.length - 1}
                      onClick={(e) => moveItem(index, 'right', e)}
                      title="Move Right"
                    >
                      <ArrowRight className="w-3 h-3" />
                    </Button>
                  </div>
                )}

                <div className="flex items-center ml-auto gap-0.5">
                  <Button
                    variant="ghost"
                    size="icon"
                    className="h-6 w-6 rounded-md hover:bg-primary/10 hover:text-primary"
                    onClick={(e) => rotateSingle(index, e)}
                    title="Rotate 90° Clockwise"
                  >
                    <RotateCw className="w-3 h-3" />
                  </Button>

                  {mode === 'organize' && items.length > 1 && (
                    <Button
                      variant="ghost"
                      size="icon"
                      className="h-6 w-6 rounded-md text-destructive hover:bg-destructive/10"
                      onClick={(e) => deleteSingle(index, e)}
                      title="Delete Page"
                    >
                      <Trash2 className="w-3 h-3" />
                    </Button>
                  )}
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
