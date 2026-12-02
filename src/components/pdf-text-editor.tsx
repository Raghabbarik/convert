'use client';

import React, { useState, useEffect, useRef, useCallback } from 'react';
import {
  ChevronLeft,
  ChevronRight,
  Plus,
  Trash2,
  ZoomIn,
  ZoomOut,
  RotateCcw,
  SquarePen,
  Eraser,
  Download,
  Loader2,
  Check,
  Sparkles,
  Bold,
  Eye,
  FileText,
  ArrowUp,
  ArrowDown,
  ArrowLeft,
  ArrowRight,
  Move,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { cn } from '@/lib/utils';
import {
  PageTextItem,
  PageEditState,
  extractPageTextLayer,
  applyAdvancedPdfEdits,
} from '@/lib/pdf-text-layer-engine';
import { getPdfJs } from '@/lib/pdf-engine';
import { downloadFile } from '@/lib/download-manager';

interface PdfTextEditorProps {
  file: File;
  onSave: (editedBytes: Uint8Array, outName: string) => void;
  onCancel?: () => void;
}

const COLOR_PRESETS = [
  { name: 'Black', hex: '#000000', rgb: { r: 0, g: 0, b: 0 } },
  { name: 'Dark Gray', hex: '#374151', rgb: { r: 55, g: 65, b: 81 } },
  { name: 'Blue', hex: '#1D4ED8', rgb: { r: 29, g: 78, b: 216 } },
  { name: 'Red', hex: '#DC2626', rgb: { r: 220, g: 38, b: 38 } },
  { name: 'Green', hex: '#16A34A', rgb: { r: 22, g: 163, b: 74 } },
  { name: 'Purple', hex: '#7C3AED', rgb: { r: 124, g: 58, b: 237 } },
];

export function PdfTextEditor({ file, onSave, onCancel }: PdfTextEditorProps) {
  const [currentPage, setCurrentPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [zoom, setZoom] = useState(1.0);
  const [isLoadingPage, setIsLoadingPage] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const [saveProgress, setSaveProgress] = useState(0);

  // Rendered canvas snapshot for background
  const [pageCanvasUrl, setPageCanvasUrl] = useState<string>('');
  const [pageDimensions, setPageDimensions] = useState<{ width: number; height: number }>({
    width: 612,
    height: 792,
  });

  // Scanned original text blocks on current page
  const [scannedItems, setScannedItems] = useState<PageTextItem[]>([]);

  // Master edit state across all pages: pageNumber -> PageEditState
  const [allPageEdits, setAllPageEdits] = useState<Record<number, PageEditState>>({});

  // Active tool: 'edit' = click text to edit letter/word, 'add' = click to place new text, 'whiteout' = click to erase/cover
  const [activeTool, setActiveTool] = useState<'edit' | 'add' | 'whiteout'>('edit');

  // Currently selected item id (either a scanned text item or a custom annotation)
  const [selectedItemId, setSelectedItemId] = useState<string | null>(null);

  // Editing state for active item
  const [editingItemId, setEditingItemId] = useState<string | null>(null);
  const [inlineEditText, setInlineEditText] = useState('');

  // Active formatting options
  const [fontSize, setFontSize] = useState<number>(14);
  const [fontColor, setFontColor] = useState<{ r: number; g: number; b: number }>({ r: 0, g: 0, b: 0 });
  const [isBold, setIsBold] = useState(false);
  const [isItalic, setIsItalic] = useState(false);
  const [fontFamily, setFontFamily] = useState<'Helvetica' | 'Times' | 'Courier'>('Helvetica');

  const containerRef = useRef<HTMLDivElement>(null);
  const [containerWidth, setContainerWidth] = useState<number>(640);

  // Track container width so PDF fits phone & tablet viewports without flex squeezing
  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;
    const measure = () => {
      if (el.clientWidth > 0) setContainerWidth(el.clientWidth);
    };
    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  const availableWidth = Math.max(260, containerWidth - 24);
  const baseFitScale = pageDimensions.width > 0 ? Math.min(1.4, availableWidth / pageDimensions.width) : 1.0;
  const effectiveScale = baseFitScale * zoom;

  // Helper to update style or text on the currently selected item live
  const updateSelectedItem = (updates: {
    text?: string;
    fontSize?: number;
    color?: { r: number; g: number; b: number };
    isBold?: boolean;
  }) => {
    if (!selectedItemId) return;
    const nextFontSize = updates.fontSize ?? fontSize;
    const nextColor = updates.color ?? fontColor;
    const nextBold = updates.isBold ?? isBold;

    if (selectedItemId.startsWith('custom-')) {
      updateCustomAnnotation(selectedItemId, updates);
      return;
    }

    const scanned = scannedItems.find((s) => s.id === selectedItemId);
    if (!scanned) return;

    setAllPageEdits((prev) => {
      const page = prev[currentPage] || {
        pageNumber: currentPage,
        modifiedItems: [],
        whiteouts: [],
        customAnnotations: [],
      };
      const existingMod = page.modifiedItems.find((m) => m.id === scanned.id);
      const nextText = updates.text !== undefined ? updates.text : existingMod?.newText ?? scanned.text;
      const filteredMods = page.modifiedItems.filter((m) => m.id !== scanned.id);
      filteredMods.push({
        id: scanned.id,
        originalText: scanned.text,
        newText: nextText,
        offsetX: existingMod?.offsetX || 0,
        offsetY: existingMod?.offsetY || 0,
        maskPadding: existingMod?.maskPadding !== undefined ? existingMod.maskPadding : 0.5,
        whiteout: existingMod?.whiteout || {
          x: scanned.pdfX - 0.5,
          y: scanned.pdfY - 1,
          width: scanned.pdfWidth + 1.5,
          height: scanned.pdfHeight + 2,
          color: scanned.bgColor || { r: 255, g: 255, b: 255 },
        },
        textPos: {
          x: scanned.pdfX,
          y: scanned.pdfY,
          fontSize: nextFontSize,
          color: nextColor,
          isBold: nextBold,
          isItalic,
          fontFamily,
        },
      });
      return {
        ...prev,
        [currentPage]: {
          ...page,
          modifiedItems: filteredMods,
        },
      };
    });
  };

  // Current page edit state helper
  const currentPageState = allPageEdits[currentPage] || {
    pageNumber: currentPage,
    modifiedItems: [],
    whiteouts: [],
    customAnnotations: [],
  };

  // Total edits count across all pages
  const totalEditsCount = Object.values(allPageEdits).reduce(
    (acc, page) =>
      acc + (page.modifiedItems?.length || 0) + (page.whiteouts?.length || 0) + (page.customAnnotations?.length || 0),
    0
  );

  // Load and render page with text scanning
  const loadPage = useCallback(
    async (pageToLoad: number) => {
      setIsLoadingPage(true);
      setSelectedItemId(null);
      setEditingItemId(null);

      try {
        const pdfjs = await getPdfJs();
        const data = await file.arrayBuffer();
        const loadingTask = pdfjs.getDocument({
          data,
          cMapUrl: '/pdfjs/cmaps/',
          cMapPacked: true,
        });
        const pdfDoc = await loadingTask.promise;
        setTotalPages(pdfDoc.numPages);

        const safePage = Math.max(1, Math.min(pdfDoc.numPages, pageToLoad));
        const page = await pdfDoc.getPage(safePage);

        // Render at 1.5x for sharp crisp text and graphics
        const renderScale = 1.5;
        const viewport = page.getViewport({ scale: renderScale });

        const canvas = document.createElement('canvas');
        canvas.width = Math.floor(viewport.width);
        canvas.height = Math.floor(viewport.height);
        const ctx = canvas.getContext('2d');
        if (ctx) {
          ctx.fillStyle = '#FFFFFF';
          ctx.fillRect(0, 0, canvas.width, canvas.height);
          await page.render({ canvasContext: ctx, viewport }).promise;
          setPageCanvasUrl(canvas.toDataURL('image/png'));
        }

        const unscaledViewport = page.getViewport({ scale: 1.0 });
        setPageDimensions({
          width: unscaledViewport.width,
          height: unscaledViewport.height,
        });

        // Scan text layer & sample true local ink + page background color
        const textLayer = await extractPageTextLayer(file, safePage);
        if (ctx) {
          for (const item of textLayer.items) {
            try {
              const x0 = Math.max(0, Math.floor((item.leftPercent / 100) * canvas.width));
              const y0 = Math.max(0, Math.floor((item.topPercent / 100) * canvas.height));
              const bw = Math.max(4, Math.min(canvas.width - x0, Math.ceil((item.widthPercent / 100) * canvas.width)));
              const bh = Math.max(4, Math.min(canvas.height - y0, Math.ceil((item.heightPercent / 100) * canvas.height)));

              // Sample background color just above top edge of text box (lightest luminance pixel)
              const bgSampleY = Math.max(0, y0 - 2);
              const bgSample = ctx.getImageData(x0, bgSampleY, Math.min(8, bw), 1).data;
              let bestBg = { r: 255, g: 255, b: 255 };
              let maxLum = -1;
              for (let p = 0; p < bgSample.length; p += 4) {
                const lum = bgSample[p] + bgSample[p + 1] + bgSample[p + 2];
                if (lum > maxLum) {
                  maxLum = lum;
                  bestBg = { r: bgSample[p], g: bgSample[p + 1], b: bgSample[p + 2] };
                }
              }
              item.bgColor = bestBg;

              // Scan interior pixels for darkest foreground stroke pixel contrasting with background
              const boxData = ctx.getImageData(x0, y0, Math.min(bw, 120), bh).data;
              let minInkLum = 999;
              let bestInk = { r: 0, g: 0, b: 0 };
              let foundInk = false;
              const bgLum = bestBg.r + bestBg.g + bestBg.b;
              for (let p = 0; p < boxData.length; p += 4) {
                const r = boxData[p];
                const g = boxData[p + 1];
                const b = boxData[p + 2];
                const lum = r + g + b;
                if (bgLum - lum > 45 && lum < minInkLum) {
                  minInkLum = lum;
                  bestInk = { r, g, b };
                  foundInk = true;
                }
              }
              if (foundInk) {
                item.color = bestInk;
              }
            } catch (ignored) {}
          }
        }
        setScannedItems(textLayer.items);
      } catch (err) {
        console.error('Failed to load page text layer:', err);
      } finally {
        setIsLoadingPage(false);
      }
    },
    [file]
  );

  useEffect(() => {
    loadPage(currentPage);
  }, [currentPage, loadPage]);

  // Click on a scanned text item from the PDF
  const handleScannedItemClick = (item: PageTextItem) => {
    if (activeTool === 'whiteout') {
      // Erase / Whiteout this text item
      applyWhiteoutToScannedItem(item);
      return;
    }

    // Auto-commit previous item if user was actively editing another word
    if (editingItemId && editingItemId !== item.id) {
      const activeItem = scannedItems.find((s) => s.id === editingItemId);
      if (activeItem) {
        saveTextModification(activeItem, inlineEditText);
      }
    }

    // Edit tool
    setSelectedItemId(item.id);
    setEditingItemId(item.id);

    // Look up if already modified (preserve fractional fontSize so size matches neighboring text exactly)
    const existingMod = currentPageState.modifiedItems.find((m) => m.id === item.id);
    setInlineEditText(existingMod ? existingMod.newText : item.text);
    setFontSize(existingMod ? existingMod.textPos.fontSize : Number(item.fontSize.toFixed(2)));
    setFontColor(existingMod ? existingMod.textPos.color : item.color);
    setIsBold(existingMod ? existingMod.textPos.isBold || false : item.isBold);
    setIsItalic(existingMod ? existingMod.textPos.isItalic || false : Boolean(item.isItalic));
    setFontFamily(existingMod ? existingMod.textPos.fontFamily || 'Helvetica' : item.fontFamily);
  };

  // Commit text modification for a scanned item
  const saveTextModification = (item: PageTextItem, newText: string) => {
    setAllPageEdits((prev) => {
      const page = prev[currentPage] || {
        pageNumber: currentPage,
        modifiedItems: [],
        whiteouts: [],
        customAnnotations: [],
      };

      const filteredMods = page.modifiedItems.filter((m) => m.id !== item.id);
      const filteredWhiteouts = page.whiteouts.filter((w) => w.id !== `whiteout-${item.id}`);

      // Look up previous offsets and mask padding if set
      const existingMod = page.modifiedItems.find((m) => m.id === item.id);
      const offX = existingMod?.offsetX || 0;
      const offY = existingMod?.offsetY || 0;
      const maskPad = existingMod?.maskPadding !== undefined ? existingMod.maskPadding : 0.5;

      // Commit modification entry so it is permanently burned on save
      filteredMods.push({
        id: item.id,
        originalText: item.text,
        newText,
        offsetX: offX,
        offsetY: offY,
        maskPadding: maskPad,
        whiteout: {
          x: item.pdfX - 0.5,
          y: item.pdfY - 1,
          width: item.pdfWidth + 1.5,
          height: item.pdfHeight + 2,
          color: item.bgColor || { r: 255, g: 255, b: 255 },
        },
        textPos: {
          x: item.pdfX,
          y: item.pdfY,
          fontSize,
          color: fontColor,
          isBold,
          isItalic,
          fontFamily,
        },
      });

      return {
        ...prev,
        [currentPage]: {
          ...page,
          modifiedItems: filteredMods,
          whiteouts: filteredWhiteouts,
        },
      };
    });

    setEditingItemId(null);
  };

  // Erase / Whiteout a scanned item
  const applyWhiteoutToScannedItem = (item: PageTextItem) => {
    setAllPageEdits((prev) => {
      const page = prev[currentPage] || {
        pageNumber: currentPage,
        modifiedItems: [],
        whiteouts: [],
        customAnnotations: [],
      };

      const filteredMods = page.modifiedItems.filter((m) => m.id !== item.id);
      const filteredWhiteouts = page.whiteouts.filter((w) => w.id !== `whiteout-${item.id}`);

      filteredWhiteouts.push({
        id: `whiteout-${item.id}`,
        x: item.pdfX - 0.5,
        y: item.pdfY - 1,
        width: item.pdfWidth + 1.5,
        height: item.pdfHeight + 2,
        color: item.bgColor || { r: 255, g: 255, b: 255 },
      });

      return {
        ...prev,
        [currentPage]: {
          ...page,
          modifiedItems: filteredMods,
          whiteouts: filteredWhiteouts,
        },
      };
    });

    setSelectedItemId(null);
    setEditingItemId(null);
  };

  // Reset an item to its original PDF text
  const resetScannedItem = (itemId: string) => {
    setAllPageEdits((prev) => {
      const page = prev[currentPage];
      if (!page) return prev;
      return {
        ...prev,
        [currentPage]: {
          ...page,
          modifiedItems: page.modifiedItems.filter((m) => m.id !== itemId),
          whiteouts: page.whiteouts.filter((w) => w.id !== `whiteout-${itemId}`),
        },
      };
    });
    setSelectedItemId(null);
    setEditingItemId(null);
  };

  // Nudge selected item position manually (Left, Right, Up, Down)
  const nudgeItemPosition = (itemId: string, deltaX: number, deltaY: number) => {
    setAllPageEdits((prev) => {
      const page = prev[currentPage] || {
        pageNumber: currentPage,
        modifiedItems: [],
        whiteouts: [],
        customAnnotations: [],
      };

      // 1. If scanned item is already modified, update its offsets
      const modIndex = page.modifiedItems.findIndex((m) => m.id === itemId);
      if (modIndex !== -1) {
        const item = page.modifiedItems[modIndex];
        const newMods = [...page.modifiedItems];
        newMods[modIndex] = {
          ...item,
          offsetX: (item.offsetX || 0) + deltaX,
          offsetY: (item.offsetY || 0) + deltaY,
        };
        return {
          ...prev,
          [currentPage]: { ...page, modifiedItems: newMods },
        };
      }

      // 2. If scanned item was NOT modified yet, automatically create modification entry so nudge takes effect
      const scanned = scannedItems.find((s) => s.id === itemId);
      if (scanned) {
        const newMod = {
          id: scanned.id,
          originalText: scanned.text,
          newText: scanned.text,
          offsetX: deltaX,
          offsetY: deltaY,
          maskPadding: 0.5,
          whiteout: {
            x: scanned.pdfX - 0.5,
            y: scanned.pdfY - 1,
            width: scanned.pdfWidth + 1.5,
            height: scanned.pdfHeight + 2,
            color: scanned.bgColor || { r: 255, g: 255, b: 255 },
          },
          textPos: {
            x: scanned.pdfX,
            y: scanned.pdfY,
            fontSize,
            color: fontColor,
            isBold,
            isItalic,
            fontFamily,
          },
        };
        return {
          ...prev,
          [currentPage]: {
            ...page,
            modifiedItems: [...page.modifiedItems, newMod],
          },
        };
      }

      // 3. Custom annotation nudge
      const annIndex = page.customAnnotations.findIndex((a) => a.id === itemId);
      if (annIndex !== -1) {
        const ann = page.customAnnotations[annIndex];
        const stepX = (deltaX / pageDimensions.width) * 100;
        const stepY = (deltaY / pageDimensions.height) * 100;
        const newAnns = [...page.customAnnotations];
        newAnns[annIndex] = {
          ...ann,
          xPercent: Math.max(0, Math.min(100, ann.xPercent + stepX)),
          yPercent: Math.max(0, Math.min(100, ann.yPercent + stepY)),
        };
        return {
          ...prev,
          [currentPage]: { ...page, customAnnotations: newAnns },
        };
      }

      return prev;
    });
  };

  // Adjust whiteout mask padding to cover underlying letters cleanly without overlapping neighbors
  const adjustMaskPadding = (itemId: string, deltaPad: number) => {
    setAllPageEdits((prev) => {
      const page = prev[currentPage];
      if (!page) return prev;
      const modIndex = page.modifiedItems.findIndex((m) => m.id === itemId);
      if (modIndex === -1) return prev;
      const item = page.modifiedItems[modIndex];
      const curPad = item.maskPadding !== undefined ? item.maskPadding : 2;
      const newPad = Math.max(0, Math.min(20, curPad + deltaPad));
      const newMods = [...page.modifiedItems];
      newMods[modIndex] = { ...item, maskPadding: newPad };
      return {
        ...prev,
        [currentPage]: { ...page, modifiedItems: newMods },
      };
    });
  };

  // Add new custom annotation on click
  const handleCanvasClick = (e: React.MouseEvent<HTMLDivElement>) => {
    if (activeTool !== 'add') return;

    const rect = e.currentTarget.getBoundingClientRect();
    const clickX = e.clientX - rect.left;
    const clickY = e.clientY - rect.top;

    const xPct = Math.max(2, Math.min(90, (clickX / rect.width) * 100));
    const yPct = Math.max(5, Math.min(95, (1 - clickY / rect.height) * 100));

    const newId = `custom-${Date.now()}`;
    const newAnnotation = {
      id: newId,
      text: 'Type new text here',
      xPercent: xPct,
      yPercent: yPct,
      fontSize: fontSize || 14,
      color: fontColor,
      hasBackground: true,
      isBold,
      fontFamily,
    };

    setAllPageEdits((prev) => {
      const page = prev[currentPage] || {
        pageNumber: currentPage,
        modifiedItems: [],
        whiteouts: [],
        customAnnotations: [],
      };
      return {
        ...prev,
        [currentPage]: {
          ...page,
          customAnnotations: [...page.customAnnotations, newAnnotation],
        },
      };
    });

    setSelectedItemId(newId);
    setEditingItemId(newId);
    setInlineEditText('Type new text here');
    setActiveTool('edit');
  };

  // Update a custom annotation
  const updateCustomAnnotation = (id: string, updates: Partial<{ text: string; fontSize: number; color: any; isBold: boolean }>) => {
    setAllPageEdits((prev) => {
      const page = prev[currentPage];
      if (!page) return prev;
      return {
        ...prev,
        [currentPage]: {
          ...page,
          customAnnotations: page.customAnnotations.map((a) => (a.id === id ? { ...a, ...updates } : a)),
        },
      };
    });
  };

  // Remove custom annotation
  const removeCustomAnnotation = (id: string) => {
    setAllPageEdits((prev) => {
      const page = prev[currentPage];
      if (!page) return prev;
      return {
        ...prev,
        [currentPage]: {
          ...page,
          customAnnotations: page.customAnnotations.filter((a) => a.id !== id),
        },
      };
    });
    setSelectedItemId(null);
    setEditingItemId(null);
  };

  // Reset entire current page
  const resetCurrentPage = () => {
    setAllPageEdits((prev) => {
      const next = { ...prev };
      delete next[currentPage];
      return next;
    });
    setSelectedItemId(null);
    setEditingItemId(null);
  };

  // Burn all edits and trigger download
  const handleSaveAndDownload = async () => {
    setIsSaving(true);
    setSaveProgress(10);
    try {
      // 1. Automatically commit any currently active text input before saving
      let currentEdits = { ...allPageEdits };
      if (editingItemId) {
        const activeItem = scannedItems.find((s) => s.id === editingItemId);
        if (activeItem) {
          const page = currentEdits[currentPage] || {
            pageNumber: currentPage,
            modifiedItems: [],
            whiteouts: [],
            customAnnotations: [],
          };
          const filteredMods = page.modifiedItems.filter((m) => m.id !== activeItem.id);
          const existingMod = page.modifiedItems.find((m) => m.id === activeItem.id);
          filteredMods.push({
            id: activeItem.id,
            originalText: activeItem.text,
            newText: inlineEditText,
            offsetX: existingMod?.offsetX || 0,
            offsetY: existingMod?.offsetY || 0,
            maskPadding: existingMod?.maskPadding !== undefined ? existingMod.maskPadding : 0.5,
            whiteout: {
              x: activeItem.pdfX - 0.5,
              y: activeItem.pdfY - 1,
              width: activeItem.pdfWidth + 1.5,
              height: activeItem.pdfHeight + 2,
              color: activeItem.bgColor || { r: 255, g: 255, b: 255 },
            },
            textPos: {
              x: activeItem.pdfX,
              y: activeItem.pdfY,
              fontSize,
              color: fontColor,
              isBold,
              isItalic,
              fontFamily,
            },
          });
          currentEdits[currentPage] = {
            ...page,
            modifiedItems: filteredMods,
          };
          setAllPageEdits(currentEdits);
          setEditingItemId(null);
        }
      }

      setSaveProgress(30);
      const editedBytes = await applyAdvancedPdfEdits(file, currentEdits, (p) => setSaveProgress(p));
      const outName = `edited-${file.name}`;
      const blob = new Blob([editedBytes], { type: 'application/pdf' });
      const blobUrl = URL.createObjectURL(blob);

      // 2. Trigger download using Universal Downloader
      await downloadFile(blobUrl, outName);

      // 3. Callback parent to transition to success state
      onSave(editedBytes, outName);
    } catch (err: any) {
      console.error('Error saving edited PDF:', err);
      alert(`Error saving edited PDF: ${err.message || 'Unknown error'}`);
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <div className="w-full flex flex-col gap-4">
      {/* 1. TOP TOOLBAR */}
      <div className="flex flex-wrap items-center justify-between gap-3 p-3.5 rounded-2xl bg-card border border-border/80 shadow-xs">
        {/* Left: Tools and Page Navigation */}
        <div className="flex flex-wrap items-center gap-2">
          {/* Tool Modes */}
          <div className="flex items-center gap-1 p-1 rounded-xl bg-muted/60 border border-border/60">
            <Button
              type="button"
              size="sm"
              variant={activeTool === 'edit' ? 'default' : 'ghost'}
              onClick={() => {
                setActiveTool('edit');
                setEditingItemId(null);
              }}
              className="h-8 gap-1.5 text-xs font-semibold rounded-lg"
            >
              <SquarePen className="w-3.5 h-3.5" />
              <span>Edit Text</span>
            </Button>

            <Button
              type="button"
              size="sm"
              variant={activeTool === 'add' ? 'default' : 'ghost'}
              onClick={() => {
                setActiveTool('add');
                setSelectedItemId(null);
                setEditingItemId(null);
              }}
              className="h-8 gap-1.5 text-xs font-semibold rounded-lg"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Add Text</span>
            </Button>

            <Button
              type="button"
              size="sm"
              variant={activeTool === 'whiteout' ? 'default' : 'ghost'}
              onClick={() => {
                setActiveTool('whiteout');
                setEditingItemId(null);
              }}
              className="h-8 gap-1.5 text-xs font-semibold rounded-lg"
            >
              <Eraser className="w-3.5 h-3.5" />
              <span>Whiteout / Erase</span>
            </Button>
          </div>

          {/* Page Switcher */}
          {totalPages > 1 && (
            <div className="flex items-center gap-1 bg-muted/40 border border-border/60 px-2 py-1 rounded-xl">
              <Button
                type="button"
                variant="ghost"
                size="sm"
                disabled={currentPage <= 1 || isLoadingPage}
                onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
                className="h-6 w-6 p-0"
              >
                <ChevronLeft className="w-4 h-4" />
              </Button>
              <span className="text-xs font-semibold px-1 min-w-[70px] text-center">
                Page {currentPage} of {totalPages}
              </span>
              <Button
                type="button"
                variant="ghost"
                size="sm"
                disabled={currentPage >= totalPages || isLoadingPage}
                onClick={() => setCurrentPage((p) => Math.min(totalPages, p + 1))}
                className="h-6 w-6 p-0"
              >
                <ChevronRight className="w-4 h-4" />
              </Button>
            </div>
          )}

          {/* Zoom controls */}
          <div className="flex items-center gap-1 bg-muted/40 border border-border/60 px-1.5 py-1 rounded-xl">
            <Button
              type="button"
              variant="ghost"
              size="sm"
              disabled={zoom <= 0.75}
              onClick={() => setZoom((z) => Math.max(0.75, Number((z - 0.15).toFixed(2))))}
              className="h-6 w-6 p-0"
              title="Zoom Out"
            >
              <ZoomOut className="w-3.5 h-3.5" />
            </Button>
            <span className="text-[11px] font-semibold w-9 text-center">{Math.round(zoom * 100)}%</span>
            <Button
              type="button"
              variant="ghost"
              size="sm"
              disabled={zoom >= 2.0}
              onClick={() => setZoom((z) => Math.min(2.0, Number((z + 0.15).toFixed(2))))}
              className="h-6 w-6 p-0"
              title="Zoom In"
            >
              <ZoomIn className="w-3.5 h-3.5" />
            </Button>
          </div>
        </div>

        {/* Right: Actions */}
        <div className="flex items-center gap-2">
          {totalEditsCount > 0 && (
            <Button
              type="button"
              variant="ghost"
              size="sm"
              onClick={resetCurrentPage}
              className="h-8 gap-1 text-xs text-muted-foreground hover:text-destructive"
              title="Reset edits on this page"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Reset Page</span>
            </Button>
          )}

          <Button
            type="button"
            size="sm"
            onClick={handleSaveAndDownload}
            disabled={isSaving || isLoadingPage}
            className="h-9 px-4 gap-2 text-xs font-bold rounded-xl shadow-md shadow-primary/20 bg-primary hover:bg-primary/90 text-white"
          >
            {isSaving ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" />
                <span>Saving {saveProgress}%</span>
              </>
            ) : (
              <>
                <Download className="w-4 h-4" />
                <span>Save & Download PDF</span>
                {totalEditsCount > 0 && (
                  <Badge variant="secondary" className="ml-1 h-5 px-1.5 text-[10px] bg-white/20 text-white">
                    {totalEditsCount}
                  </Badge>
                )}
              </>
            )}
          </Button>
        </div>
      </div>

      {/* 2. FORMATTING TOOLBAR (When a text element is selected) */}
      {selectedItemId && (
        <div className="flex flex-col gap-2.5 p-3 rounded-xl bg-primary/5 border border-primary/20 animate-in fade-in slide-in-from-top-1 duration-150">
          {/* Quick Text Editor Bar (easy typing on mobile without zooming tiny PDF text) */}
          <div className="flex items-center gap-2">
            <Label className="text-[11px] font-bold text-primary shrink-0 flex items-center gap-1">
              <SquarePen className="w-3.5 h-3.5" />
              <span>Edit Text:</span>
            </Label>
            <Input
              type="text"
              value={inlineEditText}
              onChange={(e) => {
                const val = e.target.value;
                setInlineEditText(val);
                updateSelectedItem({ text: val });
              }}
              onKeyDown={(e) => {
                if (e.key === 'Enter') {
                  updateSelectedItem({ text: inlineEditText });
                  setEditingItemId(null);
                }
              }}
              placeholder="Type replacement text..."
              className="h-8 text-xs bg-background flex-1"
            />
            <Button
              type="button"
              size="sm"
              onClick={() => {
                updateSelectedItem({ text: inlineEditText });
                setEditingItemId(null);
              }}
              className="h-8 px-2.5 text-xs bg-primary text-white shrink-0"
            >
              <Check className="w-3.5 h-3.5 mr-1" />
              Apply
            </Button>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap items-center gap-3">
            {/* Font Size */}
            <div className="flex items-center gap-1.5">
              <Label className="text-[11px] text-muted-foreground">Size</Label>
              <div className="flex items-center gap-1">
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => {
                    const next = Math.max(5, Number((fontSize - 0.5).toFixed(2)));
                    setFontSize(next);
                    updateSelectedItem({ fontSize: next });
                  }}
                  className="h-7 w-7 p-0 text-xs rounded-lg"
                >
                  -
                </Button>
                <span className="text-xs font-bold min-w-[2.2rem] text-center">{fontSize}</span>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => {
                    const next = Math.min(48, Number((fontSize + 0.5).toFixed(2)));
                    setFontSize(next);
                    updateSelectedItem({ fontSize: next });
                  }}
                  className="h-7 w-7 p-0 text-xs rounded-lg"
                >
                  +
                </Button>
              </div>
            </div>

            {/* Bold Toggle */}
            <Button
              type="button"
              variant={isBold ? 'default' : 'outline'}
              size="sm"
              onClick={() => {
                const next = !isBold;
                setIsBold(next);
                updateSelectedItem({ isBold: next });
              }}
              className="h-7 w-7 p-0 rounded-lg text-xs"
              title="Toggle Bold"
            >
              <Bold className="w-3.5 h-3.5" />
            </Button>

            {/* Color Presets */}
            <div className="flex items-center gap-1.5">
              <Label className="text-[11px] text-muted-foreground">Color</Label>
              <div className="flex items-center gap-1">
                {COLOR_PRESETS.map((cp) => (
                  <button
                    key={cp.name}
                    type="button"
                    onClick={() => {
                      setFontColor(cp.rgb);
                      updateSelectedItem({ color: cp.rgb });
                    }}
                    style={{ backgroundColor: cp.hex }}
                    className={cn(
                      'w-5 h-5 rounded-full border transition-transform hover:scale-110',
                      fontColor.r === cp.rgb.r && fontColor.g === cp.rgb.g && fontColor.b === cp.rgb.b
                        ? 'ring-2 ring-primary ring-offset-1 scale-110'
                        : 'border-border/60'
                    )}
                    title={cp.name}
                  />
                ))}
              </div>
            </div>

            {/* Manual Position Nudge Controls (User can change position manually) */}
            <div className="flex items-center gap-1.5 pl-2 border-l border-border/60">
              <Label className="text-[11px] text-muted-foreground flex items-center gap-1" title="Adjust position manually">
                <Move className="w-3 h-3 text-primary" />
                <span>Move:</span>
              </Label>
              <div className="flex items-center gap-0.5">
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => nudgeItemPosition(selectedItemId, -2, 0)}
                  className="h-7 w-7 p-0 rounded-lg text-xs"
                  title="Move Left (←)"
                >
                  <ArrowLeft className="w-3.5 h-3.5" />
                </Button>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => nudgeItemPosition(selectedItemId, 2, 0)}
                  className="h-7 w-7 p-0 rounded-lg text-xs"
                  title="Move Right (→)"
                >
                  <ArrowRight className="w-3.5 h-3.5" />
                </Button>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => nudgeItemPosition(selectedItemId, 0, 2)}
                  className="h-7 w-7 p-0 rounded-lg text-xs"
                  title="Move Up (↑)"
                >
                  <ArrowUp className="w-3.5 h-3.5" />
                </Button>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => nudgeItemPosition(selectedItemId, 0, -2)}
                  className="h-7 w-7 p-0 rounded-lg text-xs"
                  title="Move Down (↓)"
                >
                  <ArrowDown className="w-3.5 h-3.5" />
                </Button>
              </div>
            </div>

            {/* Mask Size / Coverage Padding */}
            {!selectedItemId.startsWith('custom-') && (
              <div className="flex items-center gap-1.5 pl-2 border-l border-border/60">
                <Label className="text-[11px] text-muted-foreground" title="Adjust white mask width to cover original letters without overlapping neighboring words">
                  Mask Size:
                </Label>
                <div className="flex items-center gap-0.5">
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={() => adjustMaskPadding(selectedItemId, -1)}
                    className="h-7 w-7 p-0 text-xs rounded-lg"
                    title="Narrower mask"
                  >
                    -
                  </Button>
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={() => adjustMaskPadding(selectedItemId, 1)}
                    className="h-7 w-7 p-0 text-xs rounded-lg"
                    title="Wider mask coverage"
                  >
                    +
                  </Button>
                </div>
              </div>
            )}
          </div>

          {/* Delete / Revert button */}
          <div className="flex items-center gap-2">
            {selectedItemId.startsWith('custom-') ? (
              <Button
                type="button"
                variant="destructive"
                size="sm"
                onClick={() => removeCustomAnnotation(selectedItemId)}
                className="h-7 gap-1 text-xs px-2.5 rounded-lg"
              >
                <Trash2 className="w-3 h-3" />
                <span>Delete</span>
              </Button>
            ) : (
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => {
                  const target = scannedItems.find((s) => s.id === selectedItemId);
                  if (target) resetScannedItem(target.id);
                }}
                className="h-7 gap-1 text-xs px-2.5 rounded-lg text-muted-foreground"
              >
                <RotateCcw className="w-3 h-3" />
                <span>Revert to Original</span>
              </Button>
            )}
          </div>
        </div>
        </div>
      )}

      {/* 3. STATUS & SCAN INFO BANNER */}
      <div className="flex items-center justify-between text-xs px-3 py-2 rounded-xl bg-muted/40 border border-border/60 text-muted-foreground">
        <div className="flex items-center gap-2">
          <Sparkles className="w-3.5 h-3.5 text-primary" />
          <span>
            {scannedItems.length > 0 ? (
              <>
                <strong className="text-foreground">{scannedItems.length} text elements</strong> scanned & layered on Page{' '}
                {currentPage}. Click any word or letter to edit directly.
              </>
            ) : (
              <>No digital text layer detected (image/scanned PDF). Use &quot;Add Text&quot; or &quot;Whiteout&quot; to edit.</>
            )}
          </span>
        </div>

        <div className="flex items-center gap-2">
          {activeTool === 'edit' && <Badge variant="outline">Mode: Click text to Edit</Badge>}
          {activeTool === 'add' && <Badge variant="default">Mode: Click page to Add Text</Badge>}
          {activeTool === 'whiteout' && <Badge variant="destructive">Mode: Click text to Erase</Badge>}
        </div>
      </div>

      {/* 4. INTERACTIVE CANVAS & TEXT LAYER STAGE */}
      <div
        ref={containerRef}
        className="relative w-full overflow-auto rounded-2xl border-2 border-border/80 bg-zinc-100 dark:bg-zinc-900/60 p-3 sm:p-5 min-h-[380px] select-none shadow-inner"
      >
        {isLoadingPage ? (
          <div className="flex flex-col items-center justify-center p-12 text-muted-foreground gap-3">
            <Loader2 className="w-8 h-8 animate-spin text-primary" />
            <span className="text-xs font-semibold">Scanning text layer & rendering page {currentPage}...</span>
          </div>
        ) : (
          <div
            onClick={handleCanvasClick}
            style={{
              width: `${pageDimensions.width * effectiveScale}px`,
              height: `${pageDimensions.height * effectiveScale}px`,
              cursor: activeTool === 'add' ? 'crosshair' : activeTool === 'whiteout' ? 'not-allowed' : 'default',
            }}
            className="relative mx-auto shrink-0 bg-white shadow-2xl rounded-sm transition-all duration-75 overflow-hidden"
          >
            {/* Background PDF page render */}
            {pageCanvasUrl && (
              <img
                src={pageCanvasUrl}
                alt={`PDF Page ${currentPage}`}
                className="w-full h-full object-contain pointer-events-none select-none block"
              />
            )}

            {/* A. WHITEOUTS / ERASED AREAS LAYER */}
            {currentPageState.whiteouts.map((w) => {
              // Convert PDF coordinates back to viewport %
              const leftPct = (w.x / pageDimensions.width) * 100;
              const topPct = (1 - (w.y + w.height) / pageDimensions.height) * 100;
              const widthPct = (w.width / pageDimensions.width) * 100;
              const heightPct = (w.height / pageDimensions.height) * 100;

              const wc = w.color || { r: 255, g: 255, b: 255 };
              return (
                <div
                  key={w.id}
                  style={{
                    left: `${leftPct}%`,
                    top: `${topPct}%`,
                    width: `${widthPct}%`,
                    height: `${heightPct}%`,
                    backgroundColor: `rgb(${wc.r}, ${wc.g}, ${wc.b})`,
                  }}
                  className="absolute z-10 pointer-events-none"
                  title="Erased / Whiteout"
                />
              );
            })}

            {/* B. SCANNED TEXT LAYER (Click any letter / word to edit) */}
            {scannedItems.map((item) => {
              const mod = currentPageState.modifiedItems.find((m) => m.id === item.id);
              const isErased = currentPageState.whiteouts.some((w) => w.id === `whiteout-${item.id}`);
              if (isErased) return null;

              const isEditing = editingItemId === item.id;
              const isSelected = selectedItemId === item.id;
              const displayText = mod ? mod.newText : item.text;
              const offX = (mod?.offsetX || 0) * effectiveScale;
              const offY = (mod?.offsetY || 0) * effectiveScale;
              const pad = mod?.maskPadding !== undefined ? mod.maskPadding : 1;
              const isRotated = Math.abs(item.angleDeg || 0) > 5;
              const rotTransform = isRotated ? ` rotate(${-(item.angleDeg || 0)}deg)` : '';
              const translateTransform = mod && (offX !== 0 || offY !== 0) ? `translate(${offX}px, ${-offY}px)` : '';
              const combinedTransform = `${translateTransform}${rotTransform}`.trim() || undefined;

              return (
                <div
                  key={item.id}
                  onClick={(e) => {
                    e.stopPropagation();
                    handleScannedItemClick(item);
                  }}
                  style={{
                    left: `${item.leftPercent}%`,
                    top: `${item.topPercent}%`,
                    minWidth: `${item.widthPercent}%`,
                    height: `${item.heightPercent}%`,
                    transform: combinedTransform,
                    transformOrigin: isRotated ? 'left bottom' : undefined,
                    padding: 0,
                    backgroundColor: mod
                      ? `rgb(${(mod.whiteout.color || item.bgColor || { r: 255, g: 255, b: 255 }).r}, ${(mod.whiteout.color || item.bgColor || { r: 255, g: 255, b: 255 }).g}, ${(mod.whiteout.color || item.bgColor || { r: 255, g: 255, b: 255 }).b})`
                      : undefined,
                    fontSize: `${(mod ? mod.textPos.fontSize : item.fontSize) * effectiveScale}px`,
                    lineHeight: 1.05,
                    color: mod
                      ? `rgb(${mod.textPos.color.r}, ${mod.textPos.color.g}, ${mod.textPos.color.b})`
                      : 'transparent',
                    fontWeight: (mod ? mod.textPos.isBold : item.isBold) ? 'bold' : 'normal',
                    fontStyle: (mod ? mod.textPos.isItalic : item.isItalic) ? 'italic' : 'normal',
                    fontFamily: (mod ? mod.textPos.fontFamily : item.fontFamily) === 'Times'
                      ? 'Times New Roman, serif'
                      : (mod ? mod.textPos.fontFamily : item.fontFamily) === 'Courier'
                      ? 'Courier New, monospace'
                      : 'Helvetica, Arial, sans-serif',
                  }}
                  className={cn(
                    'absolute whitespace-nowrap select-none cursor-pointer flex items-center transition-colors',
                    mod
                      ? 'z-20 hover:ring-1 hover:ring-primary/35'
                      : cn(
                          'bg-transparent text-transparent hover:bg-primary/10 hover:ring-1 hover:ring-primary/40',
                          isRotated ? 'z-[5]' : 'z-10'
                        ),
                    isSelected && 'ring-2 ring-primary z-30 rounded-xs',
                    activeTool === 'whiteout' && 'hover:bg-red-500/20 hover:ring-red-500'
                  )}
                  title={mod ? `Modified: "${displayText}"` : `Click to edit: "${item.text}"`}
                >
                  {isEditing ? (
                    <div className="flex items-center gap-1 z-30" onClick={(e) => e.stopPropagation()}>
                      <input
                        type="text"
                        autoFocus
                        value={inlineEditText}
                        onChange={(e) => {
                          setInlineEditText(e.target.value);
                          updateSelectedItem({ text: e.target.value });
                        }}
                        onBlur={() => {
                          saveTextModification(item, inlineEditText);
                        }}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter') {
                            saveTextModification(item, inlineEditText);
                          } else if (e.key === 'Escape') {
                            setEditingItemId(null);
                          }
                        }}
                        style={{
                          fontSize: `${Math.max(10, fontSize * effectiveScale)}px`,
                          color: `rgb(${fontColor.r}, ${fontColor.g}, ${fontColor.b})`,
                          fontWeight: isBold ? 'bold' : 'normal',
                          fontFamily: fontFamily === 'Times'
                            ? 'Times New Roman, serif'
                            : fontFamily === 'Courier'
                            ? 'Courier New, monospace'
                            : 'Helvetica, Arial, sans-serif',
                        }}
                        className="bg-white border border-primary rounded px-1 py-0 shadow-md outline-none min-w-[60px]"
                      />
                      <Button
                        type="button"
                        size="sm"
                        onClick={() => saveTextModification(item, inlineEditText)}
                        className="h-5 w-5 p-0 bg-primary text-white shrink-0 rounded"
                        title="Done editing"
                      >
                        <Check className="w-3 h-3" />
                      </Button>
                    </div>
                  ) : mod ? (
                    <span>{displayText}</span>
                  ) : (
                    <span className="opacity-0">{displayText}</span>
                  )}
                </div>
              );
            })}

            {/* C. NEW CUSTOM ADDED ANNOTATIONS LAYER */}
            {currentPageState.customAnnotations.map((ann) => {
              const isEditing = editingItemId === ann.id;
              const isSelected = selectedItemId === ann.id;

              return (
                <div
                  key={ann.id}
                  onClick={(e) => {
                    e.stopPropagation();
                    setSelectedItemId(ann.id);
                    setEditingItemId(ann.id);
                    setInlineEditText(ann.text);
                    setFontSize(ann.fontSize);
                    setFontColor(ann.color);
                    setIsBold(ann.isBold || false);
                  }}
                  style={{
                    left: `${ann.xPercent}%`,
                    top: `${100 - ann.yPercent}%`,
                    fontSize: `${ann.fontSize * effectiveScale}px`,
                    color: `rgb(${ann.color.r}, ${ann.color.g}, ${ann.color.b})`,
                    fontWeight: ann.isBold ? 'bold' : 'normal',
                  }}
                  className={cn(
                    'absolute px-1.5 py-0.5 rounded cursor-move transition-all flex items-center gap-1 z-20 whitespace-nowrap',
                    ann.hasBackground ? 'bg-white border border-gray-300 shadow-md' : 'hover:bg-primary/10',
                    isSelected && 'ring-2 ring-primary ring-offset-1 z-30'
                  )}
                >
                  {isEditing ? (
                    <div className="flex items-center gap-1" onClick={(e) => e.stopPropagation()}>
                      <input
                        type="text"
                        autoFocus
                        value={inlineEditText}
                        onChange={(e) => {
                          setInlineEditText(e.target.value);
                          updateCustomAnnotation(ann.id, { text: e.target.value });
                        }}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter') setEditingItemId(null);
                        }}
                        style={{
                          fontSize: `${Math.max(10, ann.fontSize * effectiveScale)}px`,
                          color: `rgb(${fontColor.r}, ${fontColor.g}, ${fontColor.b})`,
                          fontWeight: isBold ? 'bold' : 'normal',
                        }}
                        className="bg-white border-2 border-primary rounded px-1.5 py-0.5 text-foreground shadow-lg outline-none min-w-[80px]"
                      />
                      <Button
                        type="button"
                        size="sm"
                        onClick={() => setEditingItemId(null)}
                        className="h-6 w-6 p-0 bg-primary text-white shrink-0 rounded"
                      >
                        <Check className="w-3.5 h-3.5" />
                      </Button>
                    </div>
                  ) : (
                    <span>{ann.text}</span>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* 5. HELPFUL INSTRUCTION FOOTER */}
      <div className="p-3 rounded-xl bg-muted/20 border border-border/60 text-xs text-muted-foreground flex flex-col sm:flex-row items-start sm:items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <FileText className="w-4 h-4 text-primary" />
          <span>
            <strong>Pro Tip:</strong> Click any word or letter on the document to edit its text in place. When finished,
            click <strong>Save & Download PDF</strong> to burn your edits permanently.
          </span>
        </div>

        {onCancel && (
          <Button type="button" variant="ghost" size="sm" onClick={onCancel} className="h-7 text-xs">
            Back to File
          </Button>
        )}
      </div>
    </div>
  );
}
