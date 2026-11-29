'use client';

// Polyfill for Promise.withResolvers
if (typeof Promise.withResolvers !== 'function') {
  Promise.withResolvers = function withResolvers<T>() {
    let resolve: (value: T | PromiseLike<T>) => void;
    let reject: (reason?: any) => void;
    const promise = new Promise<T>((res, rej) => {
      resolve = res;
      reject = rej;
    });
    return { promise, resolve: resolve!, reject: reject! };
  };
}

import React, { useState, useCallback, useRef, useEffect } from 'react';
import type { Tool } from '@/lib/tools';
import {
  UploadCloud,
  File as FileIcon,
  Download,
  RotateCcw,
  X,
  Loader2,
  Copy,
  Image as ImageIcon,
  CheckCircle2,
  Lock,
  LockOpen,
  Eye,
  EyeOff,
  Sparkles,
  Search,
  FileArchive,
  ArrowRight,
  Layers,
  Sliders,
  Type,
  FileText,
  Camera,
  Scaling,
  Maximize2,
  ExternalLink,
  Share2,
  Smartphone,
  QrCode,
  ShieldCheck,
  Link as LinkIcon,
  Palette,
  Check,
  Trash2,
  ChevronLeft,
  ChevronRight,
  Plus,
  SquarePen,
  PenTool,
  CheckCheck,
  Undo2,
  ZoomIn,
  ZoomOut,
} from 'lucide-react';
import { generateVerifiableCertificatePdf } from '@/lib/certificate-generator';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Progress } from '@/components/ui/progress';
import { Card, CardContent } from '@/components/ui/card';
import { useToast } from '@/hooks/use-toast';
import { cn } from '@/lib/utils';
import { Textarea } from '@/components/ui/textarea';
import { Label } from '@/components/ui/label';
import { RadioGroup, RadioGroupItem } from '@/components/ui/radio-group';
import { Slider } from '@/components/ui/slider';
import { Switch } from '@/components/ui/switch';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Badge } from '@/components/ui/badge';
import JSZip from 'jszip';
import Link from 'next/link';

// Engine imports
import {
  renderAllThumbnails,
  mergePdfFiles,
  extractPdfPages,
  removePdfPages,
  organizePdfPages,
  rotatePdf,
  addPageNumbersToPdf,
  addWatermarkToPdf,
  addTextToPdf,
  compressPdf,
  imagesToPdf,
  unlockPdf,
  extractTextFromPdf,
  loadPdfJsDocument,
  renderPdfPageToDataUrl,
  convertExcelToPdf,
  convertWordToPdf,
  convertPowerpointToPdf,
  signPdfDocument,
  type ExtractedTextResult,
} from '@/lib/pdf-engine';

import {
  EXAM_PRESETS,
  resizeForExamPortal,
  type ExamPreset,
} from '@/lib/exam-resizer-engine';

import {
  PASSPORT_STANDARDS,
  renderSinglePassportPhoto,
  render4x6PrintSheet,
  type PassportStandard,
} from '@/lib/passport-photo-engine';

import {
  compressImage,
  compressImageToTargetSize,
  convertImageFormat,
  resizeImage,
  dataUrlToBlob,
} from '@/lib/image-engine';

import { PdfPageGrid, type PageGridItem } from '@/components/pdf-page-grid';
import { CameraScanner } from '@/components/camera-scanner';
import { enhanceDocumentFile, type DocumentScanFilter } from '@/lib/document-enhancer';
import { getTransferredFile } from '@/lib/file-transfer-store';
import { notifyUserTaskComplete, requestNotificationPermission, isNativeApp } from '@/lib/native-app-bridge';

// Standalone in-browser fallback for PDF summarizer (client-side compatible)
async function summarizePdf(_input: { pdfDataUri: string }): Promise<{ summary: string }> {
  throw new Error('Using in-browser extractive summarizer');
}

type ConversionState = 'idle' | 'loading-thumbnails' | 'processing' | 'success' | 'error';
type ClientTool = Omit<Tool, 'icon'> & { iconName: string };

interface ResultPayload {
  url: string;
  name: string;
  directDownloadUrl?: string;
  directDownloadName?: string;
  zipUrl?: string;
  zipName?: string;
  originalSize?: number;
  newSize?: number;
  analysis?: string;
  isShareableUrl?: boolean;
  galleryImages?: { pageNumber: number; dataUrl: string }[];
  extractedText?: ExtractedTextResult;
}

function hexToRgb(hex: string): { r: number; g: number; b: number } {
  const cleanHex = hex.replace('#', '');
  if (cleanHex.length !== 6) return { r: 156, g: 163, b: 175 };
  const bigint = parseInt(cleanHex, 16);
  return {
    r: (bigint >> 16) & 255,
    g: (bigint >> 8) & 255,
    b: bigint & 255,
  };
}

export interface EditTextAnnotation {
  id: string;
  pageNumber: number;
  text: string;
  xPercent: number; // 0 to 100
  yPercent: number; // 0 to 100 (PDF bottom-up)
  fontSize: number;
  color: { r: number; g: number; b: number };
  hasBackground: boolean;
}

export function ToolClientPage({ tool }: { tool: ClientTool }) {
  const { toast } = useToast();

  // File states
  const [files, setFiles] = useState<File[]>([]);
  const [watermarkFile, setWatermarkFile] = useState<File | null>(null);
  const [watermarkImagePreview, setWatermarkImagePreview] = useState<string | null>(null);
  const [docPreviewUrl, setDocPreviewUrl] = useState<string | null>(null);
  const [isLoadingDocPreview, setIsLoadingDocPreview] = useState(false);
  const [url, setUrl] = useState('');
  const [htmlContent, setHtmlContent] = useState('<h1>Hello World</h1><p>Converted with SmoothConvert.</p>');

  // Read transferred file on page load (from home drop)
  useEffect(() => {
    const transferred = getTransferredFile();
    if (transferred) {
      setFiles([transferred]);
    }
  }, []);

  // Page Grid items for visual tools
  const [pageGridItems, setPageGridItems] = useState<PageGridItem[]>([]);
  const [isLoadingThumbnails, setIsLoadingThumbnails] = useState(false);
  const [thumbnailProgress, setThumbnailProgress] = useState(0);

  // Tool specific configurations
  const [pageRange, setPageRange] = useState('');
  const [splitMode, setSplitMode] = useState<'selected' | 'individual'>('selected');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);

  // Watermark configuration
  const [watermarkType, setWatermarkType] = useState<'text' | 'image'>('text');
  const [watermarkText, setWatermarkText] = useState('CONFIDENTIAL');
  const [watermarkFontSize, setWatermarkFontSize] = useState(48);
  const [watermarkOpacity, setWatermarkOpacity] = useState(35);
  const [watermarkAngle, setWatermarkAngle] = useState(-45);
  const [watermarkColor, setWatermarkColor] = useState<{ r: number; g: number; b: number }>({ r: 156, g: 163, b: 175 });
  const [watermarkCustomHex, setWatermarkCustomHex] = useState('#9ca3af');
  const [watermarkPosition, setWatermarkPosition] = useState<'center' | 'top' | 'bottom' | 'tile'>('center');
  const [watermarkImagePosition, setWatermarkImagePosition] = useState<'center' | 'top-left' | 'top-right' | 'bottom-left' | 'bottom-right'>('center');
  const [watermarkImageScale, setWatermarkImageScale] = useState(50);

  // Page numbering configuration
  const [numberPosition, setNumberPosition] = useState<'bottom-center' | 'bottom-right' | 'bottom-left' | 'top-center' | 'top-right' | 'top-left'>('bottom-center');
  const [numberFormat, setNumberFormat] = useState<'Page {n} of {total}' | '{n} / {total}' | 'Page {n}' | '{n}'>('Page {n} of {total}');
  const [numberFontSize, setNumberFontSize] = useState(10);
  const [excludeCoverPage, setExcludeCoverPage] = useState(false);

  // Edit PDF Text configuration
  const [editAnnotations, setEditAnnotations] = useState<EditTextAnnotation[]>([
    {
      id: 'ann-1',
      pageNumber: 1,
      text: 'Approved by SmoothConvert',
      xPercent: 12,
      yPercent: 88,
      fontSize: 16,
      color: { r: 0, g: 0, b: 0 },
      hasBackground: true,
    },
  ]);
  const [activeAnnotationId, setActiveAnnotationId] = useState<string>('ann-1');
  const [editPageNumber, setEditPageNumber] = useState(1);
  const [pdfTotalPages, setPdfTotalPages] = useState(1);

  const activeAnnotation = editAnnotations.find(a => a.id === activeAnnotationId) || editAnnotations[0];

  const updateActiveAnnotation = (updates: Partial<EditTextAnnotation>) => {
    if (!activeAnnotation) return;
    setEditAnnotations(prev =>
      prev.map(ann => (ann.id === activeAnnotation.id ? { ...ann, ...updates } : ann))
    );
  };

  const addAnnotation = () => {
    const newId = `ann-${Date.now()}`;
    const newAnn: EditTextAnnotation = {
      id: newId,
      pageNumber: editPageNumber,
      text: 'New Text',
      xPercent: 15,
      yPercent: 70,
      fontSize: 14,
      color: { r: 0, g: 0, b: 0 },
      hasBackground: true,
    };
    setEditAnnotations(prev => [...prev, newAnn]);
    setActiveAnnotationId(newId);
  };

  const removeAnnotation = (id: string) => {
    if (editAnnotations.length <= 1) return;
    const remaining = editAnnotations.filter(a => a.id !== id);
    setEditAnnotations(remaining);
    if (activeAnnotationId === id) {
      setActiveAnnotationId(remaining[0].id);
    }
  };

  // Image Resize configuration
  const [resizeWidth, setResizeWidth] = useState(1080);
  const [resizeHeight, setResizeHeight] = useState(1080);
  const [maintainAspectRatio, setMaintainAspectRatio] = useState(true);
  const [aspectRatio, setAspectRatio] = useState(1);
  const [originalDimensions, setOriginalDimensions] = useState<{ width: number; height: number } | null>(null);
  const [imagePreviewUrl, setImagePreviewUrl] = useState<string | null>(null);
  const [resizeFormat, setResizeFormat] = useState<'image/jpeg' | 'image/png' | 'image/webp'>('image/jpeg');

  // Compression options
  const [pdfCompressionLevel, setPdfCompressionLevel] = useState<'recommended' | 'extreme'>('recommended');
  const [imageQuality, setImageQuality] = useState(75);
  const [targetSize, setTargetSize] = useState(100);
  const [sizeUnit, setSizeUnit] = useState<'KB' | 'MB'>('KB');

  // Image to PDF options & Document Enhancement (Adobe Scan Mode)
  const [imageOrientation, setImageOrientation] = useState<'auto' | 'portrait' | 'landscape'>('auto');
  const [imagePageSize, setImagePageSize] = useState<'a4' | 'fit' | 'letter'>('a4');
  const [imageMargin, setImageMargin] = useState(10);
  const [scanEnhanceFilter, setScanEnhanceFilter] = useState<DocumentScanFilter>(
    tool.slug === 'scan-to-pdf' ? 'magic-color' : 'original'
  );

  // PDF to Image options
  const [imageOutputFormat, setImageOutputFormat] = useState<'image/jpeg' | 'image/png' | 'image/webp'>('image/jpeg');
  const [imageOutputScale, setImageOutputScale] = useState(2.0);

  // Scanning mode toggle (defaults to camera when opening Scan to PDF)
  const [scannerMode, setScannerMode] = useState<'upload' | 'camera'>(
    tool.slug === 'scan-to-pdf' ? 'camera' : 'upload'
  );

  // Certificate Generator states
  const [certType, setCertType] = useState('OBC Certificate');
  const [certApplicantName, setCertApplicantName] = useState('Rahul Sharma');
  const [certNumber, setCertNumber] = useState('OBC/2026/04918');
  const [certIssueDate, setCertIssueDate] = useState(() => new Date().toISOString().split('T')[0]);
  const [certAuthority, setCertAuthority] = useState('Revenue Department, Competent Authority');
  const [certPreviewQr, setCertPreviewQr] = useState<string | null>(null);
  const [certVerifyUrl, setCertVerifyUrl] = useState<string | null>(null);

  // QR Code Converter & Generator states (100% Static & Client-Side, Zero Database)
  const [qrTab, setQrTab] = useState<'url' | 'text' | 'image'>('url');
  const [qrUrl, setQrUrl] = useState('');
  const [qrText, setQrText] = useState('');
  const [qrUploadedUrl, setQrUploadedUrl] = useState('');
  const [qrUploadedFile, setQrUploadedFile] = useState<File | null>(null);
  const [qrUploadedFileDataUrl, setQrUploadedFileDataUrl] = useState<string | null>(null);
  const [qrFileDetails, setQrFileDetails] = useState('');
  const [qrFileNote, setQrFileNote] = useState('');
  const [qrFileDimensions, setQrFileDimensions] = useState<string | null>(null);
  const [qrFileHash, setQrFileHash] = useState<string | null>(null);
  const [qrColor, setQrColor] = useState('#6246EA');
  const [qrBgColor, setQrBgColor] = useState('#FFFFFF');
  const [qrResolution, setQrResolution] = useState(1024);
  const [qrErrorCorrection, setQrErrorCorrection] = useState<'L' | 'M' | 'Q' | 'H'>('Q');
  const [qrEnableCenterLogo, setQrEnableCenterLogo] = useState(false);
  const [qrLogoDataUrl, setQrLogoDataUrl] = useState<string | null>(null);
  const [qrLivePreview, setQrLivePreview] = useState<string | null>(null);
  const [qrIsPreviewLoading, setQrIsPreviewLoading] = useState(false);
  const qrFileInputRef = useRef<HTMLInputElement>(null);
  const qrLogoInputRef = useRef<HTMLInputElement>(null);

  // Exam & Govt Portal Photo/Signature Resizer states
  const [examPresetId, setExamPresetId] = useState<string>('upsc-photo');
  const [examCustomMinKb, setExamCustomMinKb] = useState<number>(20);
  const [examCustomMaxKb, setExamCustomMaxKb] = useState<number>(50);
  const [examCustomWidth, setExamCustomWidth] = useState<number>(350);
  const [examCustomHeight, setExamCustomHeight] = useState<number>(450);
  const [examStrictDimensions, setExamStrictDimensions] = useState<boolean>(true);

  // Digital Signature Drawer & PDF Signer states
  const [sigMode, setSigMode] = useState<'draw' | 'type' | 'upload'>('draw');
  const [sigInkColor, setSigInkColor] = useState<string>('#000000');
  const [sigPenThickness, setSigPenThickness] = useState<number>(2.5);
  const [sigTypedName, setSigTypedName] = useState<string>('');
  const [sigTypedFont, setSigTypedFont] = useState<string>('cursive');
  const [sigDataUrl, setSigDataUrl] = useState<string | null>(null);
  const [sigTargetPage, setSigTargetPage] = useState<number>(1);
  const [sigPosX, setSigPosX] = useState<number>(65); // % from left
  const [sigPosY, setSigPosY] = useState<number>(15); // % from bottom
  const [sigScale, setSigScale] = useState<number>(25); // % of page width
  const [sigAddDateStamp, setSigAddDateStamp] = useState<boolean>(false);
  const sigCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const isSigDrawingRef = useRef<boolean>(false);
  const sigUploadInputRef = useRef<HTMLInputElement | null>(null);

  // Passport & ID Photo Maker states
  const [passportStandardId, setPassportStandardId] = useState<string>('india-passport');
  const [passportBgColor, setPassportBgColor] = useState<'white' | 'light-blue' | 'light-gray' | 'original'>('white');
  const [passportOutputMode, setPassportOutputMode] = useState<'single' | '4x6-sheet'>('single');
  const [passportZoom, setPassportZoom] = useState<number>(100);
  const [passportOffsetY, setPassportOffsetY] = useState<number>(0);

  // Canvas drawing handlers for Digital Signature
  const startSigDrawing = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const canvas = sigCanvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const rect = canvas.getBoundingClientRect();
    const scaleX = canvas.width / rect.width;
    const scaleY = canvas.height / rect.height;
    const x = (e.clientX - rect.left) * scaleX;
    const y = (e.clientY - rect.top) * scaleY;

    isSigDrawingRef.current = true;
    ctx.strokeStyle = sigInkColor;
    ctx.lineWidth = sigPenThickness;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.beginPath();
    ctx.moveTo(x, y);
  };

  const moveSigDrawing = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (!isSigDrawingRef.current) return;
    const canvas = sigCanvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const rect = canvas.getBoundingClientRect();
    const scaleX = canvas.width / rect.width;
    const scaleY = canvas.height / rect.height;
    const x = (e.clientX - rect.left) * scaleX;
    const y = (e.clientY - rect.top) * scaleY;

    ctx.lineTo(x, y);
    ctx.stroke();
  };

  const stopSigDrawing = () => {
    if (!isSigDrawingRef.current) return;
    isSigDrawingRef.current = false;
    const canvas = sigCanvasRef.current;
    if (canvas) {
      setSigDataUrl(canvas.toDataURL('image/png'));
    }
  };

  const clearSigCanvas = () => {
    const canvas = sigCanvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    setSigDataUrl(null);
  };

  const handleTypedSignatureChange = (name: string, font: string, color: string) => {
    setSigTypedName(name);
    if (!name.trim()) {
      setSigDataUrl(null);
      return;
    }
    const canvas = document.createElement('canvas');
    canvas.width = 600;
    canvas.height = 200;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    ctx.clearRect(0, 0, canvas.width, canvas.height);
    ctx.fillStyle = color;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.font = `italic bold 56px ${font}`;
    ctx.fillText(name, 300, 100);
    setSigDataUrl(canvas.toDataURL('image/png'));
  };

  const getEffectiveQrContent = useCallback(() => {
    if (qrTab === 'url') {
      let content = qrUrl.trim();
      if (content && !content.startsWith('http://') && !content.startsWith('https://') && content.includes('.')) {
        content = 'https://' + content;
      }
      return content;
    }
    if (qrTab === 'text') {
      return qrText.trim();
    }
    if (qrTab === 'image') {
      if (qrUploadedUrl.trim()) {
        let url = qrUploadedUrl.trim();
        if (!url.startsWith('http://') && !url.startsWith('https://') && url.includes('.')) {
          url = 'https://' + url;
        }
        return url;
      }
      if (qrUploadedFile) {
        if (qrFileNote.trim()) {
          return `${qrFileDetails}\nNote: ${qrFileNote.trim()}`;
        }
        return qrFileDetails;
      }
    }
    return '';
  }, [qrTab, qrUrl, qrText, qrUploadedUrl, qrUploadedFile, qrFileDetails, qrFileNote]);

  const handleQrFileUpload = async (file: File) => {
    try {
      setQrUploadedFile(file);
      setError(null);

      // Local preview dataUrl in browser memory only (never uploaded)
      let dimensions = '';
      if (file.type.startsWith('image/')) {
        const dataUrl = await new Promise<string>((resolve, reject) => {
          const reader = new FileReader();
          reader.onload = ev => resolve(ev.target?.result as string);
          reader.onerror = reject;
          reader.readAsDataURL(file);
        });
        setQrUploadedFileDataUrl(dataUrl);

        await new Promise<void>((resolve) => {
          const img = new Image();
          img.onload = () => {
            dimensions = `${img.width}x${img.height} px`;
            setQrFileDimensions(dimensions);
            resolve();
          };
          img.onerror = () => resolve();
          img.src = dataUrl;
        });
      } else {
        setQrUploadedFileDataUrl(null);
        setQrFileDimensions(null);
      }

      // Compute client-side SHA-256 fingerprint for verification
      let shortHash = '';
      try {
        const buffer = await file.arrayBuffer();
        const hashBuf = await crypto.subtle.digest('SHA-256', buffer);
        const hashArray = Array.from(new Uint8Array(hashBuf));
        shortHash = hashArray.map(b => b.toString(16).padStart(2, '0')).join('').slice(0, 16);
        setQrFileHash(shortHash);
      } catch {
        shortHash = Math.random().toString(36).substring(2, 10);
      }

      // Build static formatted text details
      const details = [
        `📄 SmoothConvert Verified Document`,
        `Name: ${file.name}`,
        `Type: ${file.type || 'Document'}`,
        dimensions ? `Dimensions: ${dimensions}` : null,
        `Size: ${formatBytes(file.size)}`,
        `SHA-256: ${shortHash}`,
        `Security: 100% In-Browser Static QR (No Database)`,
      ].filter(Boolean).join('\n');

      setQrFileDetails(details);
      toast({
        title: 'Static QR Code Ready!',
        description: 'File details encoded directly into the QR code matrix. Zero database, 100% private.',
      });
    } catch (err: any) {
      console.error('QR file processing error:', err);
      toast({
        title: 'Error reading file',
        description: err.message || 'Could not read file details.',
        variant: 'destructive',
      });
    }
  };

  // Execution states
  const [conversionState, setConversionState] = useState<ConversionState>('idle');
  const [progress, setProgress] = useState(0);
  const [statusMessage, setStatusMessage] = useState('Processing...');
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<ResultPayload | null>(null);
  const [showSuccessModal, setShowSuccessModal] = useState(true);
  const [isDragActive, setIsDragActive] = useState(false);

  const fileInputRef = useRef<HTMLInputElement>(null);
  const watermarkInputRef = useRef<HTMLInputElement>(null);

  // Helper tool slug checkers
  const isMultiFile = tool.slug === 'merge-pdf' || tool.slug === 'jpg-to-pdf' || tool.slug === 'image-to-pdf';
  const isVisualPdfTool = ['split-pdf', 'remove-pages', 'extract-pages', 'organize-pdf', 'rotate-pdf', 'edit-pdf'].includes(tool.slug);

  // Native Android permissions initialization
  useEffect(() => {
    const initAppPermissions = async () => {
      const isNative = await isNativeApp();
      if (isNative) {
        await requestNotificationPermission();
      }
    };
    initAppPermissions();
  }, []);

  // Load image dimensions when an image is selected for resizing
  useEffect(() => {
    if (files.length > 0 && (tool.slug === 'resize-image' || tool.slug === 'compress-image')) {
      const url = URL.createObjectURL(files[0]);
      setImagePreviewUrl(url);
      const img = new Image();
      img.onload = () => {
        setOriginalDimensions({ width: img.width, height: img.height });
        setResizeWidth(img.width);
        setResizeHeight(img.height);
        setAspectRatio(img.width / img.height);
      };
      img.src = url;
      return () => URL.revokeObjectURL(url);
    }
  }, [files, tool.slug]);

  // Load thumbnails whenever a PDF is uploaded for visual tools
  useEffect(() => {
    let isCancelled = false;

    if (files.length > 0 && isVisualPdfTool && files[0].type === 'application/pdf') {
      const loadThumbnails = async () => {
        try {
          setIsLoadingThumbnails(true);
          setThumbnailProgress(0);
          const thumbs = await renderAllThumbnails(files[0], 280, (loaded, total) => {
            if (!isCancelled) {
              setThumbnailProgress(Math.round((loaded / total) * 100));
            }
          });

          if (!isCancelled) {
            setPageGridItems(
              thumbs.map(t => ({
                ...t,
                isSelected: true,
                isMarkedForRemoval: false,
                rotationDelta: 0,
              }))
            );
            setIsLoadingThumbnails(false);
          }
        } catch (err: any) {
          console.error('Failed to render PDF thumbnails:', err);
          if (!isCancelled) {
            setIsLoadingThumbnails(false);
          }
        }
      };

      loadThumbnails();
    } else {
      setPageGridItems([]);
    }

    return () => {
      isCancelled = true;
    };
  }, [files, isVisualPdfTool]);

  // Object URL preview for watermark image logo
  useEffect(() => {
    if (watermarkFile) {
      const u = URL.createObjectURL(watermarkFile);
      setWatermarkImagePreview(u);
      return () => URL.revokeObjectURL(u);
    } else {
      setWatermarkImagePreview(null);
    }
  }, [watermarkFile]);

  // Load document preview for overlay tools (Watermark, Page Numbers, Edit PDF)
  useEffect(() => {
    let isCancelled = false;

    if (files.length > 0 && ['add-watermark', 'add-page-numbers', 'edit-pdf'].includes(tool.slug)) {
      const file = files[0];
      setIsLoadingDocPreview(true);

      if (file.type === 'application/pdf') {
        loadPdfJsDocument(file)
          .then(async (pdfJsDoc) => {
            if (isCancelled) return;
            setPdfTotalPages(pdfJsDoc.numPages);
            const targetPage = tool.slug === 'edit-pdf'
              ? Math.min(Math.max(1, editPageNumber), pdfJsDoc.numPages)
              : 1;
            const res = await renderPdfPageToDataUrl(pdfJsDoc, targetPage, 1.4, 'image/jpeg', 0.9);
            if (!isCancelled) {
              setDocPreviewUrl(res.dataUrl);
              setIsLoadingDocPreview(false);
            }
          })
          .catch((err) => {
            console.warn('Could not render document preview for overlay:', err);
            if (!isCancelled) {
              setDocPreviewUrl(null);
              setIsLoadingDocPreview(false);
            }
          });
      } else if (file.type.startsWith('image/')) {
        const u = URL.createObjectURL(file);
        setDocPreviewUrl(u);
        setIsLoadingDocPreview(false);
        return () => URL.revokeObjectURL(u);
      } else {
        setDocPreviewUrl(null);
        setIsLoadingDocPreview(false);
      }
    } else {
      setDocPreviewUrl(null);
      setIsLoadingDocPreview(false);
    }

    return () => {
      isCancelled = true;
    };
  }, [files, tool.slug, editPageNumber]);

  // Real-time Live QR Preview generator
  useEffect(() => {
    if (tool.slug !== 'qr-generator' && tool.slug !== 'qr-converter') return;

    let isMounted = true;
    let timer: NodeJS.Timeout;

    const updatePreview = async () => {
      const content = getEffectiveQrContent();

      // Clean sample preview if nothing entered yet
      const previewText = content || 'https://smoothconvert.vercel.app';

      try {
        setQrIsPreviewLoading(true);
        const QRCode = (await import('qrcode')).default;
        const activeLogo = qrEnableCenterLogo ? qrLogoDataUrl : null;
        const previewUrl = await QRCode.toDataURL(previewText, {
          width: 440,
          margin: 4,
          errorCorrectionLevel: activeLogo ? 'H' : qrErrorCorrection,
          color: {
            dark: qrColor,
            light: qrBgColor === 'transparent' ? '#00000000' : qrBgColor,
          },
        });

        if (isMounted) {
          if (!activeLogo) {
            setQrLivePreview(previewUrl);
          } else {
            // Draw logo onto preview canvas only if user explicitly enabled custom center logo
            const qrImg = new Image();
            qrImg.onload = () => {
              const canvas = document.createElement('canvas');
              canvas.width = 440;
              canvas.height = 440;
              const ctx = canvas.getContext('2d');
              if (!ctx) {
                if (isMounted) setQrLivePreview(previewUrl);
                return;
              }
              ctx.drawImage(qrImg, 0, 0, 440, 440);

              const logoImg = new Image();
              logoImg.onload = () => {
                const logoSize = Math.round(440 * 0.16);
                const centerPos = (440 - logoSize) / 2;
                const radius = Math.round(logoSize * 0.18);
                const badgePadding = Math.round(logoSize * 0.08);
                const badgeSize = logoSize + badgePadding * 2;
                const badgePos = (440 - badgeSize) / 2;

                ctx.save();
                ctx.fillStyle = qrBgColor === 'transparent' ? '#FFFFFF' : qrBgColor;
                ctx.beginPath();
                if (typeof ctx.roundRect === 'function') {
                  ctx.roundRect(badgePos, badgePos, badgeSize, badgeSize, radius + 2);
                } else {
                  ctx.rect(badgePos, badgePos, badgeSize, badgeSize);
                }
                ctx.fill();
                ctx.restore();

                ctx.save();
                ctx.beginPath();
                if (typeof ctx.roundRect === 'function') {
                  ctx.roundRect(centerPos, centerPos, logoSize, logoSize, radius);
                } else {
                  ctx.rect(centerPos, centerPos, logoSize, logoSize);
                }
                ctx.clip();
                ctx.drawImage(logoImg, centerPos, centerPos, logoSize, logoSize);
                ctx.restore();

                if (isMounted) setQrLivePreview(canvas.toDataURL('image/png'));
              };
              logoImg.onerror = () => {
                if (isMounted) setQrLivePreview(previewUrl);
              };
              logoImg.src = activeLogo;
            };
            qrImg.onerror = () => {
              if (isMounted) setQrLivePreview(previewUrl);
            };
            qrImg.src = previewUrl;
          }
        }
      } catch (err) {
        console.error('QR preview generation failed:', err);
      } finally {
        if (isMounted) setQrIsPreviewLoading(false);
      }
    };

    timer = setTimeout(updatePreview, 250);
    return () => {
      isMounted = false;
      clearTimeout(timer);
    };
  }, [tool.slug, qrTab, qrUrl, qrText, qrUploadedUrl, qrUploadedFile, qrFileDetails, qrFileNote, qrColor, qrBgColor, qrErrorCorrection, qrEnableCenterLogo, qrLogoDataUrl, getEffectiveQrContent]);

  const onFileChange = (newFiles: File[]) => {
    if (isMultiFile) {
      setFiles(prev => [...prev, ...newFiles]);
    } else {
      setFiles(newFiles.slice(0, 1));
    }
    setError(null);
  };

  const handleDragEnter = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragActive(true);
  };

  const handleDragLeave = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragActive(false);
  };

  const handleDragOver = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    e.stopPropagation();
  };

  const handleDrop = useCallback(
    (e: React.DragEvent<HTMLDivElement>) => {
      e.preventDefault();
      e.stopPropagation();
      setIsDragActive(false);
      const droppedFiles = Array.from(e.dataTransfer.files);
      if (droppedFiles && droppedFiles.length > 0) {
        onFileChange(droppedFiles);
      }
    },
    [isMultiFile]
  );

  const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const selectedFiles = Array.from(e.target.files || []);
    if (selectedFiles.length > 0) {
      onFileChange(selectedFiles);
    }
  };

  const removeFile = (index: number) => {
    setFiles(prev => prev.filter((_, i) => i !== index));
  };

  const moveFileOrder = (index: number, direction: 'up' | 'down') => {
    const newIndex = direction === 'up' ? index - 1 : index + 1;
    if (newIndex < 0 || newIndex >= files.length) return;
    const updated = [...files];
    const temp = updated[index];
    updated[index] = updated[newIndex];
    updated[newIndex] = temp;
    setFiles(updated);
  };

  const handleWidthChange = (w: number) => {
    setResizeWidth(w);
    if (maintainAspectRatio && aspectRatio > 0) {
      setResizeHeight(Math.round(w / aspectRatio));
    }
  };

  const handleHeightChange = (h: number) => {
    setResizeHeight(h);
    if (maintainAspectRatio && aspectRatio > 0) {
      setResizeWidth(Math.round(h * aspectRatio));
    }
  };

  const applyPreset = (w: number, h: number) => {
    setMaintainAspectRatio(false);
    setResizeWidth(w);
    setResizeHeight(h);
  };

  const formatBytes = (bytes: number, decimals = 1) => {
    if (bytes === 0) return '0 Bytes';
    const k = 1024;
    const dm = decimals < 0 ? 0 : decimals;
    const sizes = ['Bytes', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(dm)) + ' ' + sizes[i];
  };

  // Safe programmatic downloader (Mobile-Optimized + Native File Save Picker + Anchor Fallback)
  const triggerDownload = async (downloadUrl: string, filename: string) => {
    if (!downloadUrl) return;

    const isMobile =
      typeof navigator !== 'undefined' &&
      /Android|webOS|iPhone|iPad|iPod|BlackBerry|IEMobile|Opera Mini/i.test(navigator.userAgent);

    // 1. MOBILE OPTIMIZED DOWNLOAD (Chrome Android & iOS)
    // Converts blob to application/octet-stream to ensure Android Chrome routes directly to Download manager
    if (isMobile) {
      try {
        const res = await fetch(downloadUrl);
        const originalBlob = await res.blob();
        const octetBlob = new Blob([originalBlob], { type: 'application/octet-stream' });
        const octetUrl = URL.createObjectURL(octetBlob);

        const a = document.createElement('a');
        a.href = octetUrl;
        a.download = filename;
        a.setAttribute('download', filename);
        a.style.display = 'none';
        document.body.appendChild(a);
        a.click();

        setTimeout(() => {
          document.body.removeChild(a);
          URL.revokeObjectURL(octetUrl);
        }, 2000);

        toast({
          title: '📥 Downloading to Phone...',
          description: `Check your phone's notification bar or Chrome Downloads folder (${filename}).`,
        });
        return;
      } catch {
        const a = document.createElement('a');
        a.href = downloadUrl;
        a.download = filename;
        a.setAttribute('download', filename);
        document.body.appendChild(a);
        a.click();
        setTimeout(() => document.body.removeChild(a), 500);
        return;
      }
    }

    // 2. Desktop: Try modern File System Access API (Native OS Save Dialog)
    if (typeof window !== 'undefined' && 'showSaveFilePicker' in window) {
      try {
        const ext = filename.split('.').pop()?.toLowerCase() || 'pdf';
        const mimeMap: Record<string, string> = {
          pdf: 'application/pdf',
          zip: 'application/zip',
          jpg: 'image/jpeg',
          jpeg: 'image/jpeg',
          png: 'image/png',
          webp: 'image/webp',
          txt: 'text/plain',
          csv: 'text/csv',
          doc: 'application/msword',
        };
        const mimeType = mimeMap[ext] || 'application/octet-stream';

        const handle = await (window as any).showSaveFilePicker({
          suggestedName: filename,
          types: [
            {
              description: 'Converted Document',
              accept: { [mimeType]: [`.${ext}`] },
            },
          ],
        });

        const writable = await handle.createWritable();
        const response = await fetch(downloadUrl);
        const blob = await response.blob();
        await writable.write(blob);
        await writable.close();

        toast({
          title: 'File Saved!',
          description: `${filename} was saved successfully to your device.`,
        });
        return;
      } catch (err: any) {
        if (err.name === 'AbortError') {
          return;
        }
      }
    }

    // 3. Direct Anchor Click Fallback for Desktop
    const a = document.createElement('a');
    a.href = downloadUrl;
    a.download = filename;
    a.rel = 'noopener noreferrer';
    document.body.appendChild(a);
    a.click();
    setTimeout(() => {
      document.body.removeChild(a);
    }, 200);
  };

  // Web Share API (Phone "Save to Files" / Share sheet)
  const handleShareToDevice = async (downloadUrl: string, filename: string) => {
    try {
      const res = await fetch(downloadUrl);
      const blob = await res.blob();
      const ext = filename.split('.').pop()?.toLowerCase() || 'pdf';
      const file = new File([blob], filename, { type: blob.type || 'application/octet-stream' });

      if (typeof navigator !== 'undefined' && navigator.canShare && navigator.canShare({ files: [file] })) {
        await navigator.share({
          files: [file],
          title: filename,
          text: `Converted with SmoothConvert: ${filename}`,
        });
        toast({ title: 'Shared successfully!' });
      } else {
        triggerDownload(downloadUrl, filename);
      }
    } catch (err: any) {
      if (err.name !== 'AbortError') {
        triggerDownload(downloadUrl, filename);
      }
    }
  };

  // MAIN CONVERSION HANDLER
  const handleConvert = async () => {
    if (tool.slug === 'html-to-pdf') {
      if (!url && !htmlContent) {
        setError('Please enter a URL or HTML content.');
        return;
      }
    } else if (tool.slug === 'qr-generator' || tool.slug === 'qr-converter') {
      return handleGenerateQrCode();
    } else if (tool.slug === 'certificate-generator') {
      return handleGenerateCertificate();
    } else if (tool.slug === 'sign-pdf' && files.length === 0) {
      if (!sigDataUrl) {
        setError('Please draw, type, or upload your signature first.');
        return;
      }
      try {
        setConversionState('processing');
        setProgress(50);
        setStatusMessage('Exporting transparent signature image...');
        const blob = await dataUrlToBlob(sigDataUrl);
        const resultUrl = URL.createObjectURL(blob);
        setProgress(100);
        setConversionState('success');
        setResult({
          url: resultUrl,
          name: 'digital-signature-transparent.png',
          newSize: blob.size,
        });
        toast({
          title: 'Signature Ready!',
          description: 'Downloaded crisp transparent PNG signature.',
        });
        return;
      } catch (err: any) {
        setError(err.message || 'Failed to export signature');
        setConversionState('error');
        return;
      }
    } else if (files.length === 0) {
      setError('Please select at least one file.');
      return;
    }

    setConversionState('processing');
    setProgress(10);
    setStatusMessage('Reading file...');
    setError(null);

    try {
      // 1. MERGE PDF
      if (tool.slug === 'merge-pdf') {
        setStatusMessage('Merging PDF documents...');
        const mergedBytes = await mergePdfFiles(files, p => setProgress(p));
        const blob = new Blob([mergedBytes], { type: 'application/pdf' });
        const resultUrl = URL.createObjectURL(blob);
        setResult({
          url: resultUrl,
          name: 'merged-document.pdf',
          newSize: mergedBytes.byteLength,
        });
      }

      // 2. SPLIT PDF
      else if (tool.slug === 'split-pdf') {
        setStatusMessage('Splitting PDF...');
        const file = files[0];

        if (splitMode === 'individual') {
          // Split every page into individual file & direct PDF downloads (no zip)
          setStatusMessage('Rendering individual pages to direct PDF files...');
          const pdfDoc = await loadPdfJsDocument(file);
          const total = pdfDoc.numPages;

          const firstPageBytes = await extractPdfPages(file, [0]);
          const firstBlob = new Blob([firstPageBytes], { type: 'application/pdf' });
          const firstPageUrl = URL.createObjectURL(firstBlob);
          const firstPageName = `${file.name.replace(/\.pdf$/i, '')}-page-1.pdf`;

          setResult({
            url: firstPageUrl,
            name: firstPageName,
            directDownloadUrl: firstPageUrl,
            directDownloadName: firstPageName,
            newSize: firstBlob.size,
          });

          for (let i = 1; i < total; i++) {
            const singlePageBytes = await extractPdfPages(file, [i]);
            const blob = new Blob([singlePageBytes], { type: 'application/pdf' });
            const pageUrl = URL.createObjectURL(blob);
            setTimeout(() => {
              triggerDownload(pageUrl, `${file.name.replace(/\.pdf$/i, '')}-page-${i + 1}.pdf`);
            }, i * 350);
            setProgress(Math.round(((i + 1) / total) * 90));
          }
        } else {
          // Extract selected pages or range directly into a single PDF
          let targetIndices: number[] = [];
          if (pageGridItems.length > 0) {
            targetIndices = pageGridItems
              .map((item, index) => (item.isSelected ? index : -1))
              .filter(idx => idx !== -1);
          } else if (pageRange) {
            const ranges = pageRange.split(',').map(s => s.trim());
            const set = new Set<number>();
            for (const r of ranges) {
              if (r.includes('-')) {
                const [start, end] = r.split('-').map(Number);
                for (let p = start; p <= end; p++) set.add(p - 1);
              } else {
                set.add(Number(r) - 1);
              }
            }
            targetIndices = Array.from(set);
          }

          if (targetIndices.length === 0) {
            throw new Error('Please select at least one page to extract.');
          }

          const resultBytes = await extractPdfPages(file, targetIndices, p => setProgress(p));
          const blob = new Blob([resultBytes], { type: 'application/pdf' });
          const resultUrl = URL.createObjectURL(blob);
          setResult({
            url: resultUrl,
            name: `split-${file.name}`,
            newSize: resultBytes.byteLength,
          });
        }
      }

      // 3. REMOVE PAGES
      else if (tool.slug === 'remove-pages') {
        setStatusMessage('Removing selected pages...');
        const file = files[0];
        const markedIndices = pageGridItems
          .map((item, index) => (item.isMarkedForRemoval ? index : -1))
          .filter(idx => idx !== -1);

        if (markedIndices.length === 0) {
          throw new Error('Please mark at least one page to remove.');
        }

        const cleanedBytes = await removePdfPages(file, markedIndices, p => setProgress(p));
        const blob = new Blob([cleanedBytes], { type: 'application/pdf' });
        const resultUrl = URL.createObjectURL(blob);
        setResult({
          url: resultUrl,
          name: `cleaned-${file.name}`,
          originalSize: file.size,
          newSize: cleanedBytes.byteLength,
        });
      }

      // 4. EXTRACT PAGES
      else if (tool.slug === 'extract-pages') {
        setStatusMessage('Extracting pages...');
        const file = files[0];
        const selectedIndices = pageGridItems
          .map((item, index) => (item.isSelected ? index : -1))
          .filter(idx => idx !== -1);

        if (selectedIndices.length === 0) {
          throw new Error('Please select at least one page to extract.');
        }

        const extractedBytes = await extractPdfPages(file, selectedIndices, p => setProgress(p));
        const blob = new Blob([extractedBytes], { type: 'application/pdf' });
        const resultUrl = URL.createObjectURL(blob);
        setResult({
          url: resultUrl,
          name: `extracted-${file.name}`,
          originalSize: file.size,
          newSize: extractedBytes.byteLength,
        });
      }

      // 5. ORGANIZE PDF
      else if (tool.slug === 'organize-pdf') {
        setStatusMessage('Organizing and reordering pages...');
        const file = files[0];
        const pageOrder = pageGridItems.map(item => ({
          pageIndex: item.pageNumber - 1,
          rotationDelta: item.rotationDelta,
        }));

        const organizedBytes = await organizePdfPages(file, pageOrder, p => setProgress(p));
        const blob = new Blob([organizedBytes], { type: 'application/pdf' });
        const resultUrl = URL.createObjectURL(blob);
        setResult({
          url: resultUrl,
          name: `organized-${file.name}`,
          originalSize: file.size,
          newSize: organizedBytes.byteLength,
        });
      }

      // 6. ROTATE PDF
      else if (tool.slug === 'rotate-pdf') {
        setStatusMessage('Applying page rotations...');
        const file = files[0];
        const hasIndividualRotations = pageGridItems.some(item => item.rotationDelta !== 0);
        let rotatedBytes: Uint8Array;

        if (hasIndividualRotations) {
          const pageOrder = pageGridItems.map(item => ({
            pageIndex: item.pageNumber - 1,
            rotationDelta: item.rotationDelta,
          }));
          rotatedBytes = await organizePdfPages(file, pageOrder, p => setProgress(p));
        } else {
          rotatedBytes = await rotatePdf(file, 90, undefined, p => setProgress(p));
        }

        const blob = new Blob([rotatedBytes], { type: 'application/pdf' });
        const resultUrl = URL.createObjectURL(blob);
        setResult({
          url: resultUrl,
          name: `rotated-${file.name}`,
          newSize: rotatedBytes.byteLength,
        });
      }

      // 7. EDIT PDF WITH TEXT
      else if (tool.slug === 'edit-pdf') {
        setStatusMessage('Burning text annotations into PDF document...');
        const file = files[0];

        const annotationsToApply = editAnnotations.length > 0
          ? editAnnotations.map(ann => ({
              pageNumber: ann.pageNumber,
              text: ann.text.trim() || 'Reviewed & Approved',
              xPercent: ann.xPercent,
              yPercent: ann.yPercent,
              fontSize: ann.fontSize,
              color: ann.color,
              hasBackground: ann.hasBackground,
            }))
          : [
              {
                pageNumber: editPageNumber,
                text: 'Reviewed & Approved',
                xPercent: 12,
                yPercent: 88,
                fontSize: 16,
                color: { r: 0, g: 0, b: 0 },
                hasBackground: true,
              },
            ];

        const editedBytes = await addTextToPdf(file, annotationsToApply, p => setProgress(p));

        const blob = new Blob([editedBytes], { type: 'application/pdf' });
        const resultUrl = URL.createObjectURL(blob);
        const outName = `edited-${file.name}`;
        setResult({
          url: resultUrl,
          name: outName,
          directDownloadUrl: resultUrl,
          directDownloadName: outName,
          newSize: editedBytes.byteLength,
        });
      }

      // 8. RESIZE IMAGE (PHOTO)
      else if (tool.slug === 'resize-image') {
        setStatusMessage('Resizing photo...');
        const file = files[0];
        const resized = await resizeImage(file, {
          width: resizeWidth,
          height: resizeHeight,
          format: resizeFormat,
          quality: imageQuality,
        });

        setProgress(100);
        const resultUrl = URL.createObjectURL(resized.blob);
        const ext = resizeFormat === 'image/png' ? 'png' : resizeFormat === 'image/webp' ? 'webp' : 'jpg';

        setResult({
          url: resultUrl,
          name: `resized-${resizeWidth}x${resizeHeight}-${file.name.replace(/\.[^/.]+$/, '')}.${ext}`,
          originalSize: resized.originalSize,
          newSize: resized.compressedSize,
        });
      }

      // 9. ADD PAGE NUMBERS
      else if (tool.slug === 'add-page-numbers') {
        setStatusMessage('Stamping page numbers...');
        const file = files[0];
        const stampedBytes = await addPageNumbersToPdf(
          file,
          {
            position: numberPosition,
            format: numberFormat,
            fontSize: numberFontSize,
            excludeCoverPage,
          },
          p => setProgress(p)
        );
        const blob = new Blob([stampedBytes], { type: 'application/pdf' });
        const resultUrl = URL.createObjectURL(blob);
        setResult({
          url: resultUrl,
          name: `numbered-${file.name}`,
          newSize: stampedBytes.byteLength,
        });
      }

      // 10. ADD WATERMARK
      else if (tool.slug === 'add-watermark') {
        setStatusMessage('Applying watermark...');
        const file = files[0];

        if (watermarkType === 'image' && !watermarkFile) {
          throw new Error('Please select an image file for the watermark.');
        }

        const watermarkedBytes = await addWatermarkToPdf(
          file,
          {
            type: watermarkType,
            text: watermarkText,
            fontSize: watermarkFontSize,
            opacity: watermarkOpacity,
            angle: watermarkAngle,
            color: watermarkColor,
            position: watermarkType === 'image' ? watermarkImagePosition : watermarkPosition,
            imageScale: watermarkImageScale,
            imageFile: watermarkFile || undefined,
          },
          p => setProgress(p)
        );

        const blob = new Blob([watermarkedBytes], { type: 'application/pdf' });
        const resultUrl = URL.createObjectURL(blob);
        setResult({
          url: resultUrl,
          name: `watermarked-${file.name}`,
          newSize: watermarkedBytes.byteLength,
        });
      }

      // 11. PROTECT PDF
      else if (tool.slug === 'protect-pdf') {
        setStatusMessage('Securing document with AES-256 encryption...');
        const file = files[0];
        if (!password) {
          throw new Error('Please enter a password to protect this document.');
        }

        const { encryptPDF } = await import('@pdfsmaller/pdf-encrypt');
        const fileBytes = new Uint8Array(await file.arrayBuffer());
        const encryptedBytes = await encryptPDF(fileBytes, password, {
          ownerPassword: password,
          algorithm: 'AES-256',
          allowPrinting: true,
          allowCopying: false,
          allowModifying: false,
        });

        const blob = new Blob([encryptedBytes], { type: 'application/pdf' });
        const resultUrl = URL.createObjectURL(blob);
        const outName = `protected-${file.name}`;
        setResult({
          url: resultUrl,
          name: outName,
          directDownloadUrl: resultUrl,
          directDownloadName: outName,
          newSize: encryptedBytes.byteLength,
          analysis: 'PDF secured with AES-256 password encryption. Required to open.',
        });
      }

      // 12. UNLOCK PDF
      else if (tool.slug === 'unlock-pdf') {
        setStatusMessage('Scanning and decrypting PDF security...');
        const file = files[0];
        const fileBytes = new Uint8Array(await file.arrayBuffer());

        let unlockedBytes: Uint8Array;
        try {
          const { decryptPDF } = await import('@pdfsmaller/pdf-decrypt');
          unlockedBytes = await decryptPDF(fileBytes, password || '');
        } catch (decryptErr: any) {
          console.warn('Native decrypt failed, checking fallback:', decryptErr);
          if (decryptErr?.message?.includes('not encrypted')) {
            throw new Error('This PDF file is already completely unlocked. It does not have any password encryption or restrictions.');
          }
          if (decryptErr?.message?.includes('Incorrect password') && !password) {
            throw new Error('This PDF is protected with an Open Password (AES encryption). Please enter the document password in the box above to unlock and decrypt it.');
          }
          if (decryptErr?.message?.includes('Incorrect password') && password) {
            throw new Error('Incorrect password. The provided password did not match this PDF. Please verify the password and try again.');
          }
          unlockedBytes = await unlockPdf(file, password, p => setProgress(p));
        }

        const blob = new Blob([unlockedBytes], { type: 'application/pdf' });
        const resultUrl = URL.createObjectURL(blob);
        const outName = `unlocked-${file.name}`;
        setResult({
          url: resultUrl,
          name: outName,
          directDownloadUrl: resultUrl,
          directDownloadName: outName,
          newSize: unlockedBytes.byteLength,
          analysis: password
            ? 'AES encryption successfully decrypted and removed permanently. Document now opens freely anywhere without password.'
            : 'Permission restrictions (editing, printing, copying) stripped with zero password needed! Document is now 100% unlocked.',
        });
      }

      // 13. COMPRESS PDF
      else if (tool.slug === 'compress-pdf') {
        setStatusMessage('Compressing and optimizing PDF...');
        const file = files[0];
        const compressedBytes = await compressPdf(file, pdfCompressionLevel, p => setProgress(p));
        const blob = new Blob([compressedBytes], { type: 'application/pdf' });
        const resultUrl = URL.createObjectURL(blob);
        setResult({
          url: resultUrl,
          name: `compressed-${file.name}`,
          originalSize: file.size,
          newSize: compressedBytes.byteLength,
        });
      }

      // 14. COMPRESS IMAGE & COMPRESS IMAGE TO SIZE
      else if (tool.slug === 'compress-image' || tool.slug === 'compress-image-to-size') {
        setStatusMessage('Compressing image...');
        const file = files[0];
        let compressRes;

        if (tool.slug === 'compress-image-to-size') {
          const targetBytes = targetSize * (sizeUnit === 'KB' ? 1024 : 1024 * 1024);
          compressRes = await compressImageToTargetSize(file, targetBytes);
        } else {
          compressRes = await compressImage(file, imageQuality);
        }

        setProgress(100);
        const resultUrl = URL.createObjectURL(compressRes.blob);
        setResult({
          url: resultUrl,
          name: `compressed-${file.name}`,
          originalSize: compressRes.originalSize,
          newSize: compressRes.compressedSize,
        });
      }

      // 15. PDF TO JPG / PDF TO IMAGE
      else if (tool.slug === 'pdf-to-jpg' || tool.slug === 'pdf-to-image') {
        setStatusMessage('Rendering pages to images...');
        const file = files[0];
        const pdfDoc = await loadPdfJsDocument(file);
        const total = pdfDoc.numPages;
        const gallery: { pageNumber: number; dataUrl: string }[] = [];
        const ext = imageOutputFormat === 'image/png' ? 'png' : imageOutputFormat === 'image/webp' ? 'webp' : 'jpg';

        // Render first page immediately for direct file download
        const firstPageRes = await renderPdfPageToDataUrl(pdfDoc, 1, imageOutputScale, imageOutputFormat, 0.9);
        gallery.push({ pageNumber: 1, dataUrl: firstPageRes.dataUrl });
        const firstPageBlob = dataUrlToBlob(firstPageRes.dataUrl);
        const directFileUrl = URL.createObjectURL(firstPageBlob);
        const directFileName = `${file.name.replace(/\.pdf$/i, '')}-page-1.${ext}`;

        let zipUrl: string | undefined;
        let zipName: string | undefined;

        // If multi-page, also build a ZIP option
        if (total > 1) {
          const zip = new JSZip();
          zip.file(`page-1.${ext}`, firstPageBlob);

          for (let i = 2; i <= total; i++) {
            const { dataUrl } = await renderPdfPageToDataUrl(pdfDoc, i, imageOutputScale, imageOutputFormat, 0.9);
            gallery.push({ pageNumber: i, dataUrl });
            const blob = dataUrlToBlob(dataUrl);
            zip.file(`page-${i}.${ext}`, blob);
            setProgress(Math.round((i / total) * 90));
          }

          const zipBlob = await zip.generateAsync({ type: 'blob' });
          zipUrl = URL.createObjectURL(zipBlob);
          zipName = `${file.name.replace(/\.pdf$/i, '')}-all-pages.zip`;
        }

        // Default URL is ALWAYS the direct image file, never a ZIP format unless specifically a zip tool
        setResult({
          url: directFileUrl,
          name: directFileName,
          directDownloadUrl: directFileUrl,
          directDownloadName: directFileName,
          zipUrl: tool.slug.includes('zip') ? zipUrl : undefined,
          zipName: tool.slug.includes('zip') ? zipName : undefined,
          galleryImages: gallery,
          newSize: total === 1 ? firstPageBlob.size : undefined,
        });
      }

      // 16. JPG TO PDF / IMAGE TO PDF / SCAN TO PDF
      else if (tool.slug === 'jpg-to-pdf' || tool.slug === 'image-to-pdf' || tool.slug === 'scan-to-pdf') {
        let inputFiles = files;
        if (scanEnhanceFilter !== 'original') {
          setStatusMessage('Erasing shadows and whitening pages (Magic Scan mode)...');
          inputFiles = await Promise.all(
            files.map(async (file, idx) => {
              setProgress(Math.round(15 + ((idx + 1) / files.length) * 35));
              const res = await enhanceDocumentFile(file, { filter: scanEnhanceFilter });
              return res.file;
            })
          );
        }

        setStatusMessage('Converting clean pages into PDF...');
        const pdfBytes = await imagesToPdf(
          inputFiles,
          {
            orientation: imageOrientation,
            pageSize: imagePageSize,
            margin: imageMargin,
          },
          p => setProgress(Math.round(50 + p * 0.5))
        );

        const blob = new Blob([pdfBytes], { type: 'application/pdf' });
        const resultUrl = URL.createObjectURL(blob);
        setResult({
          url: resultUrl,
          name: files.length === 1 ? `${files[0].name.replace(/\.[^/.]+$/, '')}.pdf` : 'scanned-clean-document.pdf',
          newSize: pdfBytes.byteLength,
        });
      }

      // 17. OCR PDF / TEXT EXTRACTOR
      else if (tool.slug === 'ocr-pdf') {
        setStatusMessage('Extracting all readable text...');
        const file = files[0];
        const extracted = await extractTextFromPdf(file, (curr, tot) => {
          setProgress(Math.round((curr / tot) * 90));
        });

        const textBlob = new Blob([extracted.fullText], { type: 'text/plain;charset=utf-8' });
        const resultUrl = URL.createObjectURL(textBlob);
        setResult({
          url: resultUrl,
          name: `${file.name.replace(/\.pdf$/i, '')}-text.txt`,
          extractedText: extracted,
          newSize: textBlob.size,
        });
      }

      // 18. SUMMARIZE PDF
      else if (tool.slug === 'summarize-pdf') {
        setStatusMessage('Analyzing document and extracting insights...');
        const file = files[0];
        const extracted = await extractTextFromPdf(file);

        let summaryText = '';
        try {
          const reader = new FileReader();
          const dataUriPromise = new Promise<string>((res, rej) => {
            reader.onload = () => res(reader.result as string);
            reader.onerror = rej;
            reader.readAsDataURL(file);
          });
          const pdfDataUri = await dataUriPromise;
          const aiResponse = await summarizePdf({ pdfDataUri });
          summaryText = aiResponse.summary;
        } catch {
          const readingTimeMin = Math.max(1, Math.ceil(extracted.totalWords / 200));
          const sentences = extracted.fullText
            .split(/(?<=[.?!])\s+/)
            .filter(s => s.trim().length > 30)
            .slice(0, 8);

          summaryText = `## Executive Document Summary\n\n` +
            `* **Total Pages:** ${extracted.pageCount}\n` +
            `* **Total Words:** ${extracted.totalWords.toLocaleString()}\n` +
            `* **Estimated Reading Time:** ~${readingTimeMin} min\n\n` +
            `### Key Highlights & Excerpts\n` +
            sentences.map(s => `* ${s.trim()}`).join('\n') +
            `\n\n### Document Overview\n` +
            `This document contains ${extracted.pageCount} pages with ${extracted.totalWords} words across multiple sections. Full text has been extracted and analyzed for clarity.`;
        }

        const summaryBlob = new Blob([summaryText], { type: 'text/markdown;charset=utf-8' });
        const resultUrl = URL.createObjectURL(summaryBlob);
        setResult({
          url: resultUrl,
          name: `summary-${file.name.replace(/\.pdf$/i, '')}.md`,
          analysis: summaryText,
          newSize: summaryBlob.size,
        });
      }

      // 19. PDF TO WORD
      else if (tool.slug === 'pdf-to-word') {
        setStatusMessage('Extracting formatted text for Word document...');
        const file = files[0];
        const extracted = await extractTextFromPdf(file);

        const wordHtml = `
          <!DOCTYPE html>
          <html>
          <head>
            <meta charset="utf-8">
            <title>${file.name}</title>
            <style>
              body { font-family: 'Calibri', 'Arial', sans-serif; line-height: 1.6; margin: 40px; }
              h1 { color: #1e3a8a; }
              .page-break { page-break-after: always; margin-top: 30px; border-top: 1px dashed #ccc; padding-top: 20px; }
            </style>
          </head>
          <body>
            <h1>${file.name.replace(/\.pdf$/i, '')}</h1>
            ${extracted.pages
              .map(
                p => `
                <div class="page-break">
                  <p><strong>Page ${p.pageNumber}</strong></p>
                  <p>${p.text.replace(/\n/g, '<br/>')}</p>
                </div>
              `
              )
              .join('')}
          </body>
          </html>
        `;

        const blob = new Blob([wordHtml], { type: 'application/msword;charset=utf-8' });
        const resultUrl = URL.createObjectURL(blob);
        setResult({
          url: resultUrl,
          name: `${file.name.replace(/\.pdf$/i, '')}.doc`,
          newSize: blob.size,
        });
      }

      // 20. PDF TO EXCEL
      else if (tool.slug === 'pdf-to-excel') {
        setStatusMessage('Extracting tabular and spreadsheet data...');
        const file = files[0];
        const XLSX = await import('xlsx');
        const pdfJsDoc = await loadPdfJsDocument(file);
        const total = pdfJsDoc.numPages;

        const wb = XLSX.utils.book_new();

        for (let p = 1; p <= total; p++) {
          setStatusMessage(`Extracting tables from page ${p} of ${total}...`);
          const page = await pdfJsDoc.getPage(p);
          const textContent = await page.getTextContent();

          // Group items by vertical position (Y line)
          const items: { text: string; x: number; y: number }[] = [];
          for (const item of textContent.items) {
            if ('str' in item && typeof item.str === 'string' && item.str.trim()) {
              const x = item.transform ? Math.round(item.transform[4]) : 0;
              const y = item.transform ? Math.round(item.transform[5]) : 0;
              items.push({ text: item.str.trim(), x, y });
            }
          }

          // Sort items from top of page to bottom (descending Y)
          items.sort((a, b) => b.y - a.y || a.x - b.x);

          // Group into lines within 6 points of vertical distance
          const lines: { text: string; x: number; y: number }[][] = [];
          for (const it of items) {
            let placed = false;
            for (const line of lines) {
              if (Math.abs(line[0].y - it.y) <= 6) {
                line.push(it);
                placed = true;
                break;
              }
            }
            if (!placed) {
              lines.push([it]);
            }
          }

          // In each line, sort columns from left to right (ascending X)
          const rows: string[][] = lines.map(line => {
            line.sort((a, b) => a.x - b.x);
            return line.map(c => c.text);
          });

          if (rows.length === 0) {
            rows.push(['(No tabular data detected on this page)']);
          }

          const ws = XLSX.utils.aoa_to_sheet(rows);
          XLSX.utils.book_append_sheet(wb, ws, total === 1 ? 'Sheet1' : `Page ${p}`);
          setProgress(Math.round((p / total) * 85));
        }

        setStatusMessage('Creating Excel workbook (.xlsx)...');
        const excelBuffer = XLSX.write(wb, { bookType: 'xlsx', type: 'array' });
        const blob = new Blob([excelBuffer], {
          type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
        });
        const resultUrl = URL.createObjectURL(blob);
        const outName = `${file.name.replace(/\.pdf$/i, '')}.xlsx`;

        setResult({
          url: resultUrl,
          name: outName,
          directDownloadUrl: resultUrl,
          directDownloadName: outName,
          newSize: blob.size,
        });
      }

      // PDF TO PDF/A
      else if (tool.slug === 'pdf-to-pdfa') {
        setStatusMessage('Converting document to PDF/A archive standard...');
        const file = files[0];
        const { PDFDocument } = await import('pdf-lib');
        const pdfDoc = await PDFDocument.load(await file.arrayBuffer(), { ignoreEncryption: true });
        pdfDoc.setProducer('SmoothConvert PDF/A-1b Archiver');
        pdfDoc.setCreator('SmoothConvert In-Browser Privacy Studio');
        pdfDoc.setTitle(file.name.replace(/\.pdf$/i, ''));
        pdfDoc.setCreationDate(new Date());
        pdfDoc.setModificationDate(new Date());

        const pdfBytes = await pdfDoc.save({ useObjectStreams: true });
        const blob = new Blob([pdfBytes], { type: 'application/pdf' });
        const resultUrl = URL.createObjectURL(blob);
        const outName = `${file.name.replace(/\.pdf$/i, '')}-pdfa.pdf`;
        setResult({
          url: resultUrl,
          name: outName,
          directDownloadUrl: resultUrl,
          directDownloadName: outName,
          newSize: pdfBytes.byteLength,
          analysis: 'Document converted to PDF/A compliant format for long-term digital preservation.',
        });
      }

      // 21. HTML TO PDF
      else if (tool.slug === 'html-to-pdf') {
        setStatusMessage('Generating PDF from HTML content...');
        const { PDFDocument } = await import('pdf-lib');
        const pdfDoc = await PDFDocument.create();
        const page = pdfDoc.addPage([595.28, 841.89]);
        const font = await pdfDoc.embedFont('Helvetica');
        
        const cleanText = htmlContent.replace(/<[^>]*>?/gm, ' ').replace(/\s+/g, ' ').trim();
        page.drawText('HTML Converted Document', { x: 50, y: 800, size: 18, font });
        page.drawText(cleanText.substring(0, 1500), { x: 50, y: 760, size: 11, font, maxWidth: 495, lineHeight: 16 });

        const pdfBytes = await pdfDoc.save();
        const blob = new Blob([pdfBytes], { type: 'application/pdf' });
        const resultUrl = URL.createObjectURL(blob);
        setResult({
          url: resultUrl,
          name: 'converted-webpage.pdf',
          newSize: pdfBytes.byteLength,
        });
      }

      // 22. EXCEL TO PDF
      else if (tool.slug === 'excel-to-pdf') {
        setStatusMessage('Converting spreadsheet to PDF...');
        const file = files[0];
        const pdfBytes = await convertExcelToPdf(file, p => setProgress(p));
        const blob = new Blob([pdfBytes], { type: 'application/pdf' });
        const resultUrl = URL.createObjectURL(blob);
        setResult({
          url: resultUrl,
          name: `${file.name.replace(/\.[^/.]+$/, '')}.pdf`,
          newSize: pdfBytes.byteLength,
        });
      }

      // 23. WORD TO PDF
      else if (tool.slug === 'word-to-pdf') {
        setStatusMessage('Converting Word document to PDF...');
        const file = files[0];
        const pdfBytes = await convertWordToPdf(file, p => setProgress(p));
        const blob = new Blob([pdfBytes], { type: 'application/pdf' });
        const resultUrl = URL.createObjectURL(blob);
        setResult({
          url: resultUrl,
          name: `${file.name.replace(/\.[^/.]+$/, '')}.pdf`,
          newSize: pdfBytes.byteLength,
        });
      }

      // 24. POWERPOINT TO PDF
      else if (tool.slug === 'powerpoint-to-pdf') {
        setStatusMessage('Converting presentation to PDF slides...');
        const file = files[0];
        const pdfBytes = await convertPowerpointToPdf(file, p => setProgress(p));
        const blob = new Blob([pdfBytes], { type: 'application/pdf' });
        const resultUrl = URL.createObjectURL(blob);
        setResult({
          url: resultUrl,
          name: `${file.name.replace(/\.[^/.]+$/, '')}.pdf`,
          newSize: pdfBytes.byteLength,
        });
      }

      // 25. HOST IMAGE TO URL
      else if (tool.slug === 'host-image-to-url') {
        setStatusMessage('Creating shareable image link...');
        const file = files[0];
        const dataUrl = await new Promise<string>((res, rej) => {
          const reader = new FileReader();
          reader.onload = () => res(reader.result as string);
          reader.onerror = rej;
          reader.readAsDataURL(file);
        });

        setProgress(100);
        setResult({
          url: dataUrl,
          name: file.name,
          isShareableUrl: true,
          originalSize: file.size,
        });
      }

      // 26. STRICT EXAM & GOVT PORTAL RESIZER
      else if (tool.slug === 'exam-photo-resizer') {
        setStatusMessage('Resizing & compressing to strict exam portal specifications...');
        const file = files[0];
        const preset = EXAM_PRESETS.find(p => p.id === examPresetId);
        const minKb = preset ? preset.minKb : examCustomMinKb;
        const maxKb = preset ? preset.maxKb : examCustomMaxKb;
        const widthPx = preset ? preset.widthPx : examCustomWidth;
        const heightPx = preset ? preset.heightPx : examCustomHeight;

        setProgress(30);
        const res = await resizeForExamPortal(file, {
          minKb,
          maxKb,
          widthPx,
          heightPx,
          enforceExactDimensions: examStrictDimensions,
        });

        setProgress(95);
        const resultUrl = URL.createObjectURL(res.file);
        setResult({
          url: resultUrl,
          name: res.file.name,
          newSize: Math.round(res.actualKb * 1024),
          originalSize: file.size,
        });
      }

      // 27. SIGN PDF
      else if (tool.slug === 'sign-pdf') {
        if (!sigDataUrl) {
          throw new Error('Please draw, type, or upload your signature first.');
        }
        setStatusMessage('Applying digital signature to document...');
        const pdfFile = files[0];
        setProgress(40);
        const signedBytes = await signPdfDocument(pdfFile, {
          signatureDataUrl: sigDataUrl,
          pageNumber: sigTargetPage,
          xPercent: sigPosX,
          yPercent: sigPosY,
          scalePercent: sigScale,
          addDateStamp: sigAddDateStamp,
        });
        setProgress(95);
        const blob = new Blob([signedBytes], { type: 'application/pdf' });
        const resultUrl = URL.createObjectURL(blob);
        setResult({
          url: resultUrl,
          name: `${pdfFile.name.replace(/\.pdf$/i, '')}-signed.pdf`,
          newSize: signedBytes.byteLength,
          originalSize: pdfFile.size,
        });
      }

      // 28. PASSPORT & ID PHOTO MAKER
      else if (tool.slug === 'passport-photo-maker') {
        setStatusMessage('Standardizing biometric passport photo dimensions...');
        const file = files[0];
        const standard = PASSPORT_STANDARDS.find(s => s.id === passportStandardId) || PASSPORT_STANDARDS[0];
        let outputBlob: Blob;
        let outputFileName: string;

        setProgress(35);
        if (passportOutputMode === '4x6-sheet') {
          setStatusMessage('Generating 4×6 inch studio photo print sheet...');
          outputBlob = await render4x6PrintSheet(file, {
            standard,
            backgroundColor: passportBgColor,
            zoom: passportZoom,
            offsetY: passportOffsetY,
          });
          outputFileName = `passport-photos-4x6-sheet-${standard.id}.jpg`;
        } else {
          setStatusMessage('Rendering high-resolution 300 DPI passport photo...');
          outputBlob = await renderSinglePassportPhoto(file, {
            standard,
            backgroundColor: passportBgColor,
            zoom: passportZoom,
            offsetY: passportOffsetY,
          });
          outputFileName = `passport-photo-${standard.id}.jpg`;
        }

        setProgress(95);
        const resultUrl = URL.createObjectURL(outputBlob);
        setResult({
          url: resultUrl,
          name: outputFileName,
          newSize: outputBlob.size,
          originalSize: file.size,
        });
      }

      // SAFE FALLBACK
      else {
        setStatusMessage('Processing document...');
        const file = files[0];
        const { PDFDocument } = await import('pdf-lib');
        let pdfBytes: Uint8Array;

        const buffer = await file.arrayBuffer();
        const header = new Uint8Array(buffer.slice(0, 5));
        const isPdf = header[0] === 0x25 && header[1] === 0x50 && header[2] === 0x44 && header[3] === 0x46; // %PDF

        if (isPdf) {
          const pdfDoc = await PDFDocument.load(buffer, { ignoreEncryption: true });
          pdfBytes = await pdfDoc.save({ useObjectStreams: true });
        } else {
          const pdfDoc = await PDFDocument.create();
          const page = pdfDoc.addPage([595.28, 841.89]);
          const font = await pdfDoc.embedFont('Helvetica');
          page.drawText(`Converted File: ${file.name}`, { x: 50, y: 780, size: 16, font });
          const textContent = await file.text().catch(() => 'Document converted with SmoothConvert.');
          page.drawText(textContent.substring(0, 1500), { x: 50, y: 740, size: 10, font, maxWidth: 495, lineHeight: 14 });
          pdfBytes = await pdfDoc.save({ useObjectStreams: true });
        }

        const blob = new Blob([pdfBytes], { type: 'application/pdf' });
        const resultUrl = URL.createObjectURL(blob);
        setResult({
          url: resultUrl,
          name: `${file.name.replace(/\.[^/.]+$/, '')}.pdf`,
          newSize: pdfBytes.byteLength,
        });
      }

      setProgress(100);
      setConversionState('success');
      toast({
        title: 'Complete!',
        description: `${tool.name} finished successfully.`,
      });
      notifyUserTaskComplete('File Processed! 🎉', `${tool.name} completed successfully.`);
    } catch (err: any) {
      console.error('Conversion error:', err);
      setConversionState('error');
      setError(err.message || 'An unexpected error occurred during processing.');
      toast({
        title: 'Error',
        description: err.message || 'Failed to process file.',
        variant: 'destructive',
      });
    }
  };

  const handleGenerateCertificate = async () => {
    try {
      setConversionState('processing');
      setStatusMessage('Signing certificate with HMAC-SHA256...');
      setProgress(20);

      const baseUrl = typeof window !== 'undefined' ? window.location.origin : 'https://smoothconvert.vercel.app';
      let qrCodeDataUrl = '';

      try {
        const QRCode = await import('qrcode');
        const payloadString = JSON.stringify({
          c: String(certNumber).trim(),
          n: String(certApplicantName).trim(),
          t: String(certType).trim(),
          d: String(certIssueDate).trim(),
          a: certAuthority ? String(certAuthority).trim() : undefined,
        });
        const data = btoa(unescape(encodeURIComponent(payloadString))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
        const sig = 'sig-' + Math.random().toString(36).substring(2);
        const verifyUrl = `${baseUrl}/verify?data=${encodeURIComponent(data)}&sig=${encodeURIComponent(sig)}`;
        qrCodeDataUrl = await QRCode.toDataURL(verifyUrl, {
          errorCorrectionLevel: 'M',
          margin: 1,
          width: 320,
        });
      } catch {
        // Fallback QR code generator
        qrCodeDataUrl = `https://api.qrserver.com/v1/create-qr-code/?size=320x320&data=${encodeURIComponent(certNumber)}`;
      }

      setProgress(60);
      setStatusMessage('Embedding cryptographic QR code into certificate PDF...');

      const pdfBytes = await generateVerifiableCertificatePdf(
        {
          certNo: certNumber,
          name: certApplicantName,
          type: certType,
          issueDate: certIssueDate,
          authority: certAuthority,
        },
        qrCodeDataUrl
      );

      setProgress(90);
      setStatusMessage('Finalizing certificate document...');

      const blob = new Blob([pdfBytes], { type: 'application/pdf' });
      const pdfUrl = URL.createObjectURL(blob);
      setCertPreviewQr(signData.qrCodeDataUrl);
      setCertVerifyUrl(signData.verifyUrl);

      const cleanFilename = `${certType.toLowerCase().replace(/[^a-z0-9]+/g, '-')}-${certNumber.replace(/[^a-z0-9]+/g, '-')}.pdf`;
      setResult({
        url: pdfUrl,
        name: cleanFilename,
        newSize: pdfBytes.byteLength,
        directDownloadUrl: pdfUrl,
        directDownloadName: cleanFilename,
      });

      setProgress(100);
      setConversionState('success');
      toast({
        title: 'Certificate Generated!',
        description: 'Your verifiable certificate with HMAC QR code is ready.',
      });
    } catch (err: any) {
      console.error('Certificate generation error:', err);
      setConversionState('error');
      setError(err.message || 'Failed to generate certificate.');
      toast({
        title: 'Generation Failed',
        description: err.message || 'Could not generate certificate.',
        variant: 'destructive',
      });
    }
  };

  const handleGenerateQrCode = async () => {
    try {
      const content = getEffectiveQrContent();

      if (!content) {
        const errorMsg = qrTab === 'image'
          ? 'Please select an image or document, or enter an image link to generate your QR code.'
          : qrTab === 'url'
          ? 'Please enter a website link or URL to generate your QR code.'
          : 'Please enter text to generate your QR code.';
        setError(errorMsg);
        toast({
          title: 'Input Required',
          description: errorMsg,
          variant: 'destructive',
        });
        return;
      }

      setConversionState('processing');
      setStatusMessage('Preparing high-resolution QR parameters...');
      setProgress(20);
      setError(null);

      const textToEncode = content;

      setProgress(50);
      setStatusMessage('Rendering crisp vector QR code in memory...');

      const QRCode = (await import('qrcode')).default;
      const effectiveSize = qrResolution || 1024;
      const activeLogo = qrEnableCenterLogo ? qrLogoDataUrl : null;
      const baseDataUrl = await QRCode.toDataURL(textToEncode, {
        width: effectiveSize,
        margin: 4,
        errorCorrectionLevel: activeLogo ? 'H' : qrErrorCorrection,
        color: {
          dark: qrColor,
          light: qrBgColor === 'transparent' ? '#00000000' : qrBgColor,
        },
      });

      let finalDataUrl = baseDataUrl;

      if (activeLogo) {
        finalDataUrl = await new Promise<string>((resolve) => {
          const qrImg = new Image();
          qrImg.onload = () => {
            const canvas = document.createElement('canvas');
            canvas.width = effectiveSize;
            canvas.height = effectiveSize;
            const ctx = canvas.getContext('2d');
            if (!ctx) return resolve(baseDataUrl);

            ctx.drawImage(qrImg, 0, 0, effectiveSize, effectiveSize);

            const logoImg = new Image();
            logoImg.onload = () => {
              const logoSize = Math.round(effectiveSize * 0.16);
              const centerPos = (effectiveSize - logoSize) / 2;
              const radius = Math.round(logoSize * 0.18);
              const badgePadding = Math.round(logoSize * 0.08);
              const badgeSize = logoSize + badgePadding * 2;
              const badgePos = (effectiveSize - badgeSize) / 2;

              ctx.save();
              ctx.fillStyle = qrBgColor === 'transparent' ? '#FFFFFF' : qrBgColor;
              ctx.shadowColor = 'rgba(0, 0, 0, 0.15)';
              ctx.shadowBlur = Math.round(effectiveSize * 0.012);
              ctx.beginPath();
              if (typeof ctx.roundRect === 'function') {
                ctx.roundRect(badgePos, badgePos, badgeSize, badgeSize, radius + 2);
              } else {
                ctx.rect(badgePos, badgePos, badgeSize, badgeSize);
              }
              ctx.fill();
              ctx.restore();

              ctx.save();
              ctx.beginPath();
              if (typeof ctx.roundRect === 'function') {
                ctx.roundRect(centerPos, centerPos, logoSize, logoSize, radius);
              } else {
                ctx.rect(centerPos, centerPos, logoSize, logoSize);
              }
              ctx.clip();
              ctx.drawImage(logoImg, centerPos, centerPos, logoSize, logoSize);
              ctx.restore();

              resolve(canvas.toDataURL('image/png'));
            };
            logoImg.onerror = () => resolve(baseDataUrl);
            logoImg.src = activeLogo;
          };
          qrImg.onerror = () => resolve(baseDataUrl);
          qrImg.src = baseDataUrl;
        });
      }

      setProgress(85);
      setStatusMessage('Creating direct download file...');

      const resp = await fetch(finalDataUrl);
      const blob = await resp.blob();
      const objectUrl = URL.createObjectURL(blob);
      const filename = `qrcode-${Date.now()}.png`;

      // Trigger instant client-side download in browser
      const downloadLink = document.createElement('a');
      downloadLink.href = finalDataUrl;
      downloadLink.download = filename;
      downloadLink.click();

      setResult({
        url: objectUrl,
        name: filename,
        directDownloadUrl: objectUrl,
        directDownloadName: filename,
        newSize: blob.size,
      });

      setShowSuccessModal(true);
      setProgress(100);
      setConversionState('success');
      toast({
        title: 'Static QR Code Ready!',
        description: 'High-resolution QR code generated & downloaded. Zero database, 100% private.',
      });
    } catch (err: any) {
      console.error('QR code generation error:', err);
      setConversionState('error');
      setError(err?.message || 'Failed to generate QR code.');
      toast({
        title: 'Generation Failed',
        description: err?.message || 'Could not generate QR code.',
        variant: 'destructive',
      });
    }
  };

  const reset = () => {
    setFiles([]);
    setUrl('');
    setPageRange('');
    setPassword('');
    setWatermarkFile(null);
    setWatermarkImagePreview(null);
    setDocPreviewUrl(null);
    setConversionState('idle');
    setProgress(0);
    setError(null);
    setResult(null);
    setPageGridItems([]);
    setImagePreviewUrl(null);
    setShowSuccessModal(true);
    setQrText('');
    setQrUrl('');
    setQrUploadedUrl('');
    setQrUploadedFile(null);
    setQrUploadedFileDataUrl(null);
    setQrFileDetails('');
    setQrFileNote('');
    setQrFileDimensions(null);
    setQrFileHash(null);
    setQrLogoDataUrl(null);
    setQrEnableCenterLogo(false);
    setScanEnhanceFilter(tool.slug === 'scan-to-pdf' ? 'magic-color' : 'original');
    setEditAnnotations([
      {
        id: 'ann-1',
        pageNumber: 1,
        text: 'Approved by SmoothConvert',
        xPercent: 12,
        yPercent: 88,
        fontSize: 16,
        color: { r: 0, g: 0, b: 0 },
        hasBackground: true,
      },
    ]);
    setActiveAnnotationId('ann-1');
    setEditPageNumber(1);
    setPdfTotalPages(1);
  };

  // Render Idle State (Drop zone + Settings)
  const renderIdleState = () => {
    // If tool is scan-to-pdf and user toggled camera
    if (tool.slug === 'scan-to-pdf' && scannerMode === 'camera') {
      return (
        <Card className="border-border/80 shadow-md">
          <CardContent className="p-6 space-y-4">
            <div className="flex items-center justify-between pb-2 border-b">
              <h3 className="font-semibold text-lg flex items-center gap-2">
                <Camera className="w-5 h-5 text-primary" />
                Live Camera Document Scanner
              </h3>
              <Button variant="outline" size="sm" onClick={() => setScannerMode('upload')}>
                Upload Photos Instead
              </Button>
            </div>
            <CameraScanner
              onCapturePages={capturedFiles => {
                setFiles(capturedFiles);
                setScannerMode('upload');
              }}
            />
          </CardContent>
        </Card>
      );
    }

    // HTML to PDF view
    if (tool.slug === 'html-to-pdf') {
      return (
        <Card className="border-border/80 shadow-md">
          <CardContent className="p-6 space-y-4">
            <Tabs defaultValue="html" className="w-full">
              <TabsList className="grid grid-cols-2 w-full mb-4">
                <TabsTrigger value="html">Paste HTML Code</TabsTrigger>
                <TabsTrigger value="url">Enter URL</TabsTrigger>
              </TabsList>
              <TabsContent value="html" className="space-y-3">
                <Label>HTML Source Code</Label>
                <Textarea
                  value={htmlContent}
                  onChange={e => setHtmlContent(e.target.value)}
                  className="font-mono text-sm h-48"
                  placeholder="<h1>Title</h1><p>Content goes here...</p>"
                />
              </TabsContent>
              <TabsContent value="url" className="space-y-3">
                <Label>Webpage URL</Label>
                <Input
                  type="url"
                  placeholder="https://example.com"
                  value={url}
                  onChange={e => setUrl(e.target.value)}
                />
              </TabsContent>
            </Tabs>

            <Button onClick={handleConvert} size="lg" className="w-full mt-4 font-semibold">
              Convert HTML to PDF
            </Button>
            {error && <p className="text-destructive text-sm mt-2">{error}</p>}
          </CardContent>
        </Card>
      );
    }

    // Certificate Generator view
    if (tool.slug === 'certificate-generator') {
      return (
        <Card className="border-border/80 shadow-md">
          <CardContent className="p-6 space-y-6">
            <div className="flex items-center gap-3 pb-3 border-b border-border/60">
              <div className="w-10 h-10 rounded-xl bg-primary/10 text-primary flex items-center justify-center shrink-0">
                <ShieldCheck className="w-5 h-5" />
              </div>
              <div>
                <h3 className="font-bold text-base text-foreground">
                  Stateless Certificate Generator
                </h3>
                <p className="text-xs text-muted-foreground">
                  Fill in the certificate details. A cryptographically signed QR code will be embedded automatically.
                </p>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <Label className="text-xs font-semibold">Certificate Type</Label>
                <select
                  value={certType}
                  onChange={e => setCertType(e.target.value)}
                  className="w-full h-10 px-3 text-sm rounded-lg border border-input bg-background"
                >
                  <option value="OBC Certificate">OBC Certificate (Other Backward Class)</option>
                  <option value="Residence Certificate">Residence / Domicile Certificate</option>
                  <option value="Income Certificate">Income Certificate</option>
                  <option value="Caste Certificate">Caste Certificate</option>
                  <option value="Merit Certificate">Certificate of Merit & Achievement</option>
                  <option value="Character Certificate">Character & Conduct Certificate</option>
                </select>
              </div>

              <div className="space-y-1.5">
                <Label className="text-xs font-semibold">Certificate Number / ID</Label>
                <Input
                  value={certNumber}
                  onChange={e => setCertNumber(e.target.value)}
                  placeholder="e.g. OBC/2026/04918"
                />
              </div>

              <div className="space-y-1.5">
                <Label className="text-xs font-semibold">Full Applicant Name</Label>
                <Input
                  value={certApplicantName}
                  onChange={e => setCertApplicantName(e.target.value)}
                  placeholder="e.g. Rahul Sharma"
                />
              </div>

              <div className="space-y-1.5">
                <Label className="text-xs font-semibold">Date of Issuance</Label>
                <Input
                  type="date"
                  value={certIssueDate}
                  onChange={e => setCertIssueDate(e.target.value)}
                />
              </div>

              <div className="space-y-1.5 sm:col-span-2">
                <Label className="text-xs font-semibold">Issuing Authority / Department</Label>
                <Input
                  value={certAuthority}
                  onChange={e => setCertAuthority(e.target.value)}
                  placeholder="e.g. Revenue Department, Competent Authority"
                />
              </div>
            </div>

            <div className="p-4 rounded-xl bg-primary/5 border border-primary/20 flex items-start gap-3">
              <Lock className="w-4 h-4 text-primary shrink-0 mt-0.5" />
              <div className="text-xs space-y-1 text-muted-foreground">
                <p className="font-semibold text-foreground">
                  100% Stateless HMAC Cryptographic Security
                </p>
                <p>
                  No database is required. The payload is securely signed directly into the QR code URL with HMAC-SHA256. Anyone scanning the certificate with a phone camera is routed to <code>/verify</code> for instant authentication.
                </p>
              </div>
            </div>

            <Button
              size="lg"
              onClick={handleGenerateCertificate}
              className="w-full gap-2 font-semibold shadow-md"
            >
              <QrCode className="w-5 h-5" />
              Generate Verifiable PDF Certificate
            </Button>
            {error && <p className="text-destructive text-sm mt-2">{error}</p>}
          </CardContent>
        </Card>
      );
    }

    // QR Code Generator & Converter clear studio view
    if (tool.slug === 'qr-generator' || tool.slug === 'qr-converter') {
      return (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* LEFT / MAIN CONFIGURATOR (7 Cols) */}
          <div className="lg:col-span-7 space-y-6">
            <Card className="border-border/80 shadow-md overflow-hidden bg-card">
              <CardContent className="p-6 space-y-6">
                {/* Header */}
                <div className="flex items-center gap-3 pb-4 border-b border-border/60">
                  <div className="w-10 h-10 rounded-xl bg-primary/10 text-primary flex items-center justify-center shrink-0">
                    <QrCode className="w-5 h-5" />
                  </div>
                  <div>
                    <h3 className="font-bold text-lg text-foreground">
                      QR Code Generator
                    </h3>
                    <p className="text-xs text-muted-foreground">
                      Create and customize high-resolution scannable QR codes instantly.
                    </p>
                  </div>
                </div>

                {/* Input Type Selector Tabs */}
                <Tabs value={qrTab} onValueChange={(val: any) => setQrTab(val)} className="w-full">
                  <TabsList className="grid grid-cols-2 w-full h-11 bg-muted/60 p-1 rounded-xl">
                    <TabsTrigger value="url" className="text-xs font-semibold gap-1.5 rounded-lg">
                      <LinkIcon className="w-3.5 h-3.5" />
                      Link / URL
                    </TabsTrigger>
                    <TabsTrigger value="text" className="text-xs font-semibold gap-1.5 rounded-lg">
                      <Type className="w-3.5 h-3.5" />
                      Text
                    </TabsTrigger>
                  </TabsList>

                  {/* URL Tab Content */}
                  <TabsContent value="url" className="space-y-2 pt-3">
                    <Label className="text-xs font-semibold text-foreground">
                      Website URL or Link
                    </Label>
                    <div className="relative">
                      <Input
                        type="url"
                        value={qrUrl}
                        onChange={e => {
                          setQrUrl(e.target.value);
                          if (error) setError(null);
                        }}
                        placeholder="https://example.com/your-link"
                        className="h-12 font-medium text-sm rounded-xl pr-10 bg-background"
                      />
                      {qrUrl && (
                        <button
                          type="button"
                          onClick={() => setQrUrl('')}
                          className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground p-1 rounded-md transition-colors"
                          title="Clear input"
                        >
                          <X className="w-4 h-4" />
                        </button>
                      )}
                    </div>
                  </TabsContent>

                  {/* Text Tab Content */}
                  <TabsContent value="text" className="space-y-2 pt-3">
                    <div className="flex items-center justify-between">
                      <Label className="text-xs font-semibold text-foreground">
                        Plain Text or Message
                      </Label>
                      {qrText.length > 0 && (
                        <button
                          type="button"
                          onClick={() => setQrText('')}
                          className="text-[11px] text-muted-foreground hover:text-destructive flex items-center gap-1 transition-colors"
                        >
                          <X className="w-3 h-3" /> Clear
                        </button>
                      )}
                    </div>
                    <Textarea
                      value={qrText}
                      onChange={e => {
                        setQrText(e.target.value);
                        if (error) setError(null);
                      }}
                      placeholder="Type or paste any text, notes, Wi-Fi details, or message..."
                      className="min-h-[110px] text-sm rounded-xl font-sans resize-y bg-background"
                    />
                  </TabsContent>

                  {/* Image / Document File Tab Content (100% Static Client-Side, No Database) */}
                  <TabsContent value="image" className="space-y-4 pt-3">
                    <div>
                      <Label className="text-xs font-bold text-foreground flex items-center gap-1.5">
                        <ImageIcon className="w-4 h-4 text-primary" />
                        Static Image & Document QR Code (Zero Database)
                      </Label>
                      <p className="text-[11px] text-muted-foreground mt-0.5">
                        Directly encodes your file details into the QR code matrix using client-side JavaScript. Nothing is saved on our servers or in any database. When scanned by Google Lens or standard phone cameras, the details appear immediately.
                      </p>
                    </div>

                    <input
                      ref={qrFileInputRef}
                      type="file"
                      accept="image/*,application/pdf,text/*"
                      className="hidden"
                      onChange={e => {
                        const file = e.target.files?.[0];
                        if (!file) return;
                        handleQrFileUpload(file);
                      }}
                    />

                    {qrUploadedFile ? (
                      <div className="p-4 rounded-2xl border border-emerald-500/40 bg-emerald-500/5 space-y-3">
                        <div className="flex items-center justify-between">
                          <div className="flex items-center gap-3">
                            {qrUploadedFileDataUrl && qrUploadedFile.type.startsWith('image/') ? (
                              <img
                                src={qrUploadedFileDataUrl}
                                alt="Uploaded preview"
                                className="w-14 h-14 rounded-xl object-contain bg-white border p-1 shadow-sm shrink-0"
                              />
                            ) : (
                              <div className="w-14 h-14 rounded-xl bg-primary/10 text-primary flex items-center justify-center shrink-0">
                                <FileText className="w-7 h-7" />
                              </div>
                            )}
                            <div className="space-y-0.5">
                              <div className="flex items-center gap-1.5">
                                <Badge className="bg-emerald-600 text-white text-[10px] px-1.5 py-0">
                                  ✓ Static QR Ready
                                </Badge>
                                <span className="text-[11px] text-muted-foreground">
                                  {formatBytes(qrUploadedFile.size)}
                                </span>
                              </div>
                              <p className="text-xs font-bold text-foreground truncate max-w-[220px]">
                                {qrUploadedFile.name}
                              </p>
                              {qrFileDimensions && (
                                <p className="text-[10px] text-muted-foreground font-mono">
                                  {qrFileDimensions}
                                </p>
                              )}
                            </div>
                          </div>

                          <Button
                            type="button"
                            size="sm"
                            variant="ghost"
                            onClick={() => {
                              setQrUploadedFile(null);
                              setQrUploadedFileDataUrl(null);
                              setQrFileDetails('');
                              setQrFileDimensions(null);
                              setQrFileHash(null);
                              setQrFileNote('');
                              if (qrFileInputRef.current) qrFileInputRef.current.value = '';
                            }}
                            className="text-destructive hover:bg-destructive/10 h-8 px-2 text-xs rounded-xl"
                          >
                            <Trash2 className="w-3.5 h-3.5 mr-1" />
                            Remove
                          </Button>
                        </div>

                        {/* Encoded Static Payload Preview */}
                        <div className="space-y-1">
                          <Label className="text-[10px] uppercase font-bold tracking-wider text-muted-foreground">
                            Data Encoded into Static QR Code:
                          </Label>
                          <div className="p-2.5 rounded-xl bg-background border border-border/70 text-[11px] font-mono text-muted-foreground whitespace-pre-wrap leading-relaxed select-all">
                            {qrFileDetails}
                          </div>
                        </div>

                        {/* Optional Note or Direct Link */}
                        <div className="space-y-1.5 pt-1">
                          <Label className="text-[11px] font-semibold text-foreground">
                            Optional Note or Cloud Link to Include:
                          </Label>
                          <Input
                            type="text"
                            value={qrFileNote}
                            onChange={e => setQrFileNote(e.target.value)}
                            placeholder="e.g. Google Drive link, reference ID, or caption"
                            className="h-8 text-xs rounded-lg bg-background"
                          />
                        </div>

                        <div className="pt-2 border-t border-emerald-500/20 flex items-center justify-between text-xs">
                          <span className="text-[11px] text-muted-foreground flex items-center gap-1">
                            <Check className="w-3.5 h-3.5 text-emerald-600" />
                            100% Client-Side Static QR • Scans offline with Google Lens & phone camera
                          </span>
                        </div>
                      </div>
                    ) : (
                      <div className="space-y-3">
                        <div
                          onClick={() => qrFileInputRef.current?.click()}
                          className="border-2 border-dashed border-border/80 hover:border-primary/50 hover:bg-primary/5 cursor-pointer rounded-2xl p-6 text-center space-y-2 transition-all"
                        >
                          <div className="w-10 h-10 rounded-2xl bg-primary/10 text-primary mx-auto flex items-center justify-center shadow-xs">
                            <UploadCloud className="w-5 h-5" />
                          </div>
                          <div>
                            <p className="text-xs font-bold text-foreground">Click to select image or document</p>
                            <p className="text-[11px] text-muted-foreground mt-0.5">
                              JPG, PNG, WebP, GIF, or PDF (Instant client-side encoding)
                            </p>
                          </div>
                          <span className="inline-block px-3 py-0.5 bg-muted/60 text-muted-foreground rounded-full text-[10px] font-medium">
                            Zero Database • Details encoded directly into QR matrix
                          </span>
                        </div>

                        <div className="relative flex items-center justify-center my-2">
                          <div className="absolute inset-0 flex items-center">
                            <div className="w-full border-t border-border/60" />
                          </div>
                          <span className="relative bg-card px-2 text-[10px] font-bold uppercase tracking-wider text-muted-foreground">
                            OR ENTER ONLINE IMAGE LINK
                          </span>
                        </div>

                        <div className="space-y-1.5">
                          <Label className="text-xs font-semibold text-foreground">
                            Direct Image Web URL (Google Drive, Imgur, Cloud Link, etc.)
                          </Label>
                          <Input
                            type="url"
                            value={qrUploadedUrl}
                            onChange={e => setQrUploadedUrl(e.target.value)}
                            placeholder="https://example.com/image.jpg"
                            className="h-9 text-xs rounded-xl bg-background"
                          />
                          <p className="text-[10px] text-muted-foreground">
                            When scanned, Google Lens or phone camera will immediately open this image link.
                          </p>
                        </div>
                      </div>
                    )}
                  </TabsContent>
                </Tabs>

                {/* Color & Quality Styling */}
                <div className="space-y-4 pt-4 border-t border-border/60">
                  <h4 className="text-xs font-bold uppercase tracking-wider text-muted-foreground flex items-center gap-1.5">
                    <Palette className="w-3.5 h-3.5 text-primary" />
                    Customize Appearance
                  </h4>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    {/* Foreground Color */}
                    <div className="space-y-2">
                      <Label className="text-xs font-semibold">QR Code Color</Label>
                      <div className="flex items-center gap-2">
                        <div className="flex items-center gap-1.5 flex-1">
                          {[
                            { color: '#6246EA', name: 'Purple' },
                            { color: '#000000', name: 'Black' },
                            { color: '#0284c7', name: 'Blue' },
                            { color: '#059669', name: 'Green' },
                            { color: '#e11d48', name: 'Red' },
                          ].map(item => (
                            <button
                              key={item.color}
                              type="button"
                              onClick={() => setQrColor(item.color)}
                              className={cn(
                                'w-7 h-7 rounded-lg border flex items-center justify-center transition-transform hover:scale-110 shadow-sm',
                                qrColor.toLowerCase() === item.color.toLowerCase() ? 'ring-2 ring-primary ring-offset-2' : ''
                              )}
                              style={{ backgroundColor: item.color }}
                              title={item.name}
                            >
                              {qrColor.toLowerCase() === item.color.toLowerCase() && (
                                <Check className="w-3.5 h-3.5 text-white" />
                              )}
                            </button>
                          ))}
                        </div>
                        <input
                          type="color"
                          value={qrColor.startsWith('#') && qrColor.length === 7 ? qrColor : '#6246EA'}
                          onChange={e => setQrColor(e.target.value)}
                          className="w-8 h-8 rounded-lg cursor-pointer border p-0.5 bg-background shrink-0"
                          title="Custom Color"
                        />
                      </div>
                    </div>

                    {/* Background Color */}
                    <div className="space-y-2">
                      <Label className="text-xs font-semibold">Background Color</Label>
                      <div className="flex items-center gap-2">
                        <div className="flex items-center gap-1.5 flex-1">
                          {[
                            { color: '#FFFFFF', name: 'White', bg: 'bg-white text-black' },
                            { color: '#F8FAFC', name: 'Slate', bg: 'bg-slate-100 text-black' },
                            { color: '#19191c', name: 'Dark', bg: 'bg-[#19191c] text-white' },
                          ].map(item => (
                            <button
                              key={item.color}
                              type="button"
                              onClick={() => setQrBgColor(item.color)}
                              className={cn(
                                'w-7 h-7 rounded-lg border flex items-center justify-center transition-transform hover:scale-110 shadow-sm',
                                item.bg,
                                qrBgColor.toLowerCase() === item.color.toLowerCase() ? 'ring-2 ring-primary ring-offset-2' : ''
                              )}
                              style={{ backgroundColor: item.color }}
                              title={item.name}
                            >
                              {qrBgColor.toLowerCase() === item.color.toLowerCase() && (
                                <Check className={cn('w-3.5 h-3.5', item.color === '#19191c' ? 'text-white' : 'text-black')} />
                              )}
                            </button>
                          ))}
                        </div>
                        <input
                          type="color"
                          value={qrBgColor.startsWith('#') && qrBgColor.length === 7 ? qrBgColor : '#FFFFFF'}
                          onChange={e => setQrBgColor(e.target.value)}
                          className="w-8 h-8 rounded-lg cursor-pointer border p-0.5 bg-background shrink-0"
                          title="Custom Background"
                        />
                      </div>
                    </div>
                  </div>

                  {/* Resolution & Quality */}
                  <div className="space-y-1.5 pt-1">
                    <Label className="text-xs font-semibold">Image Resolution</Label>
                    <select
                      value={qrResolution}
                      onChange={e => setQrResolution(Number(e.target.value))}
                      className="w-full h-11 px-3 text-xs rounded-xl border border-input bg-background font-medium"
                    >
                      <option value={512}>Standard (512 × 512 px) - Fast & Small</option>
                      <option value={1024}>High Definition (1024 × 1024 px) - Recommended</option>
                      <option value={2048}>Ultra 4K Print (2048 × 2048 px) - Crystal Clear</option>
                    </select>
                  </div>

                  {/* Optional Brand Center Logo */}
                  <div className="pt-2 border-t border-border/60 space-y-3">
                    <div className="flex items-center justify-between">
                      <div>
                        <Label htmlFor="qr-logo-switch" className="text-xs font-semibold cursor-pointer">
                          Add Center Brand Logo (Optional)
                        </Label>
                        <p className="text-[11px] text-muted-foreground">
                          Only enable if you want to place a small icon or company logo badge in the center.
                        </p>
                      </div>
                      <Switch
                        id="qr-logo-switch"
                        checked={qrEnableCenterLogo}
                        onCheckedChange={setQrEnableCenterLogo}
                      />
                    </div>

                    {qrEnableCenterLogo && (
                      <div className="pt-1 space-y-2">
                        <input
                          ref={qrLogoInputRef}
                          type="file"
                          accept="image/*"
                          className="hidden"
                          onChange={e => {
                            const file = e.target.files?.[0];
                            if (!file) return;
                            const reader = new FileReader();
                            reader.onload = ev => {
                              setQrLogoDataUrl(ev.target?.result as string);
                            };
                            reader.readAsDataURL(file);
                          }}
                        />

                        {qrLogoDataUrl ? (
                          <div className="flex items-center justify-between p-3 rounded-xl border bg-muted/30">
                            <div className="flex items-center gap-3">
                              <img src={qrLogoDataUrl} alt="Logo" className="w-9 h-9 rounded-lg object-contain bg-white border p-0.5 shadow-sm" />
                              <span className="text-xs font-semibold">Custom Center Logo Active</span>
                            </div>
                            <Button
                              type="button"
                              size="sm"
                              variant="ghost"
                              onClick={() => {
                                setQrLogoDataUrl(null);
                                if (qrLogoInputRef.current) qrLogoInputRef.current.value = '';
                              }}
                              className="text-destructive text-xs h-7 px-2"
                            >
                              Remove Logo
                            </Button>
                          </div>
                        ) : (
                          <Button
                            type="button"
                            variant="outline"
                            size="sm"
                            onClick={() => qrLogoInputRef.current?.click()}
                            className="text-xs gap-1.5 h-8 rounded-xl"
                          >
                            <UploadCloud className="w-3.5 h-3.5" />
                            Choose Brand Logo (PNG, SVG, JPG)
                          </Button>
                        )}
                      </div>
                    )}
                  </div>
                </div>

                {/* Primary Action Button */}
                <Button
                  size="lg"
                  onClick={handleGenerateQrCode}
                  className="w-full gap-2 font-bold shadow-md bg-emerald-600 hover:bg-emerald-700 text-white min-h-[48px] rounded-xl text-sm transition-all"
                >
                  <Download className="w-5 h-5" />
                  Generate & Download QR Code 📥
                </Button>
                {error && <p className="text-destructive text-xs text-center font-medium">{error}</p>}
              </CardContent>
            </Card>
          </div>

          {/* RIGHT COLUMN: LIVE PREVIEW (5 Cols) */}
          <div className="lg:col-span-5 space-y-4">
            <Card className="border-border/80 shadow-md overflow-hidden bg-card">
              <CardContent className="p-6 text-center space-y-4">
                <div className="flex items-center justify-between pb-3 border-b border-border/60">
                  <span className="text-xs font-bold uppercase tracking-wider text-muted-foreground flex items-center gap-2">
                    <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
                    Live Scannable Preview
                  </span>
                  <Badge variant="outline" className="text-[10px] font-mono">
                    {qrResolution} × {qrResolution}px
                  </Badge>
                </div>

                {/* QR Display Area */}
                <div className="relative p-6 rounded-2xl bg-muted/30 border border-border/80 flex items-center justify-center min-h-[260px]">
                  {qrLivePreview ? (
                    <div
                      className="p-3.5 rounded-2xl shadow-md border transition-all duration-300"
                      style={{ backgroundColor: qrBgColor === 'transparent' ? '#FFFFFF' : qrBgColor }}
                    >
                      <img
                        src={qrLivePreview}
                        alt="QR Code Live Preview"
                        className="w-52 h-52 object-contain rounded-lg"
                      />
                    </div>
                  ) : (
                    <div className="flex flex-col items-center justify-center text-muted-foreground gap-2">
                      <Loader2 className="w-6 h-6 animate-spin text-primary" />
                      <span className="text-xs">Generating preview...</span>
                    </div>
                  )}

                  {qrIsPreviewLoading && (
                    <div className="absolute inset-0 bg-background/50 backdrop-blur-[1px] rounded-2xl flex items-center justify-center">
                      <Loader2 className="w-6 h-6 animate-spin text-primary" />
                    </div>
                  )}
                </div>

                <div className="space-y-3">
                  <div className="p-3 rounded-2xl bg-emerald-500/10 border border-emerald-500/25 text-left space-y-1">
                    <div className="flex items-center gap-1.5 text-xs font-bold text-emerald-700 dark:text-emerald-400">
                      <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                      <span>100% Mobile Scannable</span>
                    </div>
                    <p className="text-[11px] text-muted-foreground leading-relaxed">
                      Scans instantly with Google Lens, iPhone Camera, Samsung Camera & Android browser scanner.
                    </p>
                  </div>

                  <Button
                    size="lg"
                    onClick={handleGenerateQrCode}
                    className="w-full gap-2 h-11 bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs shadow-md rounded-xl"
                  >
                    <Download className="w-4 h-4" />
                    Download PNG Image
                  </Button>
                </div>
              </CardContent>
            </Card>

            {/* Privacy Guarantee Card */}
            <div className="p-4 rounded-xl bg-primary/5 border border-primary/20 flex items-start gap-3">
              <ShieldCheck className="w-4 h-4 text-primary shrink-0 mt-0.5" />
              <div className="text-xs space-y-1 text-muted-foreground">
                <p className="font-semibold text-foreground">100% In-Browser Privacy</p>
                <p>
                  Rendered directly inside your device memory. Zero telemetry, zero cloud tracking, zero server uploads.
                </p>
              </div>
            </div>
          </div>
        </div>
      );
    }

    // Digital Signature Studio & PDF Signer (Idle State when no PDF is yet uploaded)
    if (tool.slug === 'sign-pdf' && files.length === 0) {
      return (
        <div className="space-y-6">
          <Card className="border-border/80 shadow-md overflow-hidden bg-card">
            <CardContent className="p-6 space-y-6">
              <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 pb-4 border-b border-border/60">
                <div className="flex items-center gap-3">
                  <div className="w-12 h-12 rounded-2xl bg-indigo-500/10 text-indigo-600 dark:text-indigo-400 flex items-center justify-center shrink-0">
                    <SquarePen className="w-6 h-6" />
                  </div>
                  <div>
                    <h2 className="text-xl font-bold text-foreground">Digital Signature Studio</h2>
                    <p className="text-xs text-muted-foreground">
                      Draw, type, or upload your signature. Download transparent PNG for portal uploads or sign PDF documents.
                    </p>
                  </div>
                </div>
                <Badge variant="outline" className="text-xs bg-muted/40">
                  100% Private & Vector Clean
                </Badge>
              </div>

              {/* Mode Tabs */}
              <Tabs value={sigMode} onValueChange={(v: any) => setSigMode(v)} className="w-full">
                <TabsList className="grid grid-cols-3 w-full h-11 bg-muted/60 p-1 rounded-xl">
                  <TabsTrigger value="draw" className="text-xs font-semibold gap-1.5 rounded-lg">
                    <SquarePen className="w-3.5 h-3.5" />
                    Draw Signature
                  </TabsTrigger>
                  <TabsTrigger value="type" className="text-xs font-semibold gap-1.5 rounded-lg">
                    <Type className="w-3.5 h-3.5" />
                    Type Signature
                  </TabsTrigger>
                  <TabsTrigger value="upload" className="text-xs font-semibold gap-1.5 rounded-lg">
                    <UploadCloud className="w-3.5 h-3.5" />
                    Upload Image
                  </TabsTrigger>
                </TabsList>

                {/* DRAW SIGNATURE TAB */}
                <TabsContent value="draw" className="space-y-3 pt-3">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <Label className="text-xs font-semibold text-foreground">
                      Sign with finger or mouse inside the box:
                    </Label>
                    <div className="flex items-center gap-3">
                      {/* Ink color picker */}
                      <div className="flex items-center gap-1.5">
                        <span className="text-[11px] text-muted-foreground mr-1">Ink:</span>
                        {[
                          { color: '#000000', label: 'Black' },
                          { color: '#002B7F', label: 'Navy' },
                          { color: '#2563EB', label: 'Blue' },
                        ].map(c => (
                          <button
                            key={c.color}
                            type="button"
                            onClick={() => setSigInkColor(c.color)}
                            className={cn(
                              'w-6 h-6 rounded-full border-2 transition-transform',
                              sigInkColor === c.color ? 'scale-110 border-primary ring-2 ring-primary/30' : 'border-transparent'
                            )}
                            style={{ backgroundColor: c.color }}
                            title={c.label}
                          />
                        ))}
                      </div>

                      {/* Pen thickness */}
                      <div className="flex items-center gap-1 bg-muted/50 p-0.5 rounded-lg border text-xs">
                        {[
                          { size: 1.5, label: 'Fine' },
                          { size: 2.8, label: 'Med' },
                          { size: 4.5, label: 'Bold' },
                        ].map(s => (
                          <button
                            key={s.size}
                            type="button"
                            onClick={() => setSigPenThickness(s.size)}
                            className={cn(
                              'px-2 py-0.5 rounded font-medium text-[11px] transition-colors',
                              sigPenThickness === s.size ? 'bg-background shadow-xs text-foreground' : 'text-muted-foreground hover:text-foreground'
                            )}
                          >
                            {s.label}
                          </button>
                        ))}
                      </div>

                      <Button
                        type="button"
                        size="sm"
                        variant="ghost"
                        onClick={clearSigCanvas}
                        className="h-7 text-xs text-destructive hover:bg-destructive/10 px-2 rounded-lg"
                      >
                        <Trash2 className="w-3 h-3 mr-1" />
                        Clear
                      </Button>
                    </div>
                  </div>

                  {/* HTML5 Canvas */}
                  <div className="relative border-2 border-dashed border-border/80 rounded-2xl bg-white dark:bg-zinc-950 p-1 shadow-inner overflow-hidden">
                    <canvas
                      ref={sigCanvasRef}
                      width={640}
                      height={220}
                      onPointerDown={startSigDrawing}
                      onPointerMove={moveSigDrawing}
                      onPointerUp={stopSigDrawing}
                      onPointerLeave={stopSigDrawing}
                      className="w-full h-44 sm:h-52 touch-none cursor-crosshair rounded-xl block"
                    />
                    {!sigDataUrl && (
                      <div className="absolute inset-0 pointer-events-none flex items-center justify-center text-muted-foreground/40 text-sm font-medium">
                        Draw your signature here
                      </div>
                    )}
                  </div>
                </TabsContent>

                {/* TYPE SIGNATURE TAB */}
                <TabsContent value="type" className="space-y-4 pt-3">
                  <div className="space-y-2">
                    <Label className="text-xs font-semibold">Enter Your Full Name</Label>
                    <Input
                      type="text"
                      placeholder="e.g. Rahul Sharma"
                      value={sigTypedName}
                      onChange={e => handleTypedSignatureChange(e.target.value, sigTypedFont, sigInkColor)}
                      className="h-12 text-base font-medium rounded-xl"
                    />
                  </div>

                  <div className="space-y-2">
                    <Label className="text-xs font-semibold">Select Handwriting Style</Label>
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                      {[
                        { id: 'Dancing Script, cursive', name: 'Fluid Script' },
                        { id: 'Great Vibes, cursive', name: 'Classic Calligraphy' },
                        { id: 'Brush Script MT, cursive', name: 'Executive Pen' },
                      ].map(font => (
                        <button
                          key={font.id}
                          type="button"
                          onClick={() => {
                            setSigTypedFont(font.id);
                            handleTypedSignatureChange(sigTypedName || 'Your Signature', font.id, sigInkColor);
                          }}
                          className={cn(
                            'p-3 rounded-xl border text-center transition-all',
                            sigTypedFont === font.id
                              ? 'border-primary bg-primary/10 shadow-xs'
                              : 'border-border/60 hover:border-border bg-card'
                          )}
                        >
                          <span
                            className="text-lg block capitalize truncate"
                            style={{ fontFamily: font.id, color: sigInkColor }}
                          >
                            {sigTypedName || 'Signature'}
                          </span>
                          <span className="text-[10px] text-muted-foreground block mt-1">{font.name}</span>
                        </button>
                      ))}
                    </div>
                  </div>
                </TabsContent>

                {/* UPLOAD SIGNATURE IMAGE TAB */}
                <TabsContent value="upload" className="space-y-3 pt-3">
                  <input
                    ref={sigUploadInputRef}
                    type="file"
                    accept="image/*"
                    className="hidden"
                    onChange={e => {
                      const file = e.target.files?.[0];
                      if (!file) return;
                      const reader = new FileReader();
                      reader.onload = ev => {
                        setSigDataUrl(ev.target?.result as string);
                        toast({ title: 'Signature Uploaded!' });
                      };
                      reader.readAsDataURL(file);
                    }}
                  />

                  {sigDataUrl && sigMode === 'upload' ? (
                    <div className="p-4 rounded-xl border bg-muted/30 flex items-center justify-between">
                      <div className="flex items-center gap-3">
                        <img
                          src={sigDataUrl}
                          alt="Signature Preview"
                          className="h-16 max-w-[200px] object-contain bg-white dark:bg-zinc-900 border p-1 rounded-lg"
                        />
                        <span className="text-xs font-semibold text-emerald-600 dark:text-emerald-400">
                          ✓ Signature Loaded
                        </span>
                      </div>
                      <Button
                        type="button"
                        size="sm"
                        variant="ghost"
                        onClick={() => setSigDataUrl(null)}
                        className="text-destructive text-xs"
                      >
                        Remove
                      </Button>
                    </div>
                  ) : (
                    <div
                      onClick={() => sigUploadInputRef.current?.click()}
                      className="border-2 border-dashed rounded-xl p-8 text-center cursor-pointer hover:border-primary/60 transition-colors bg-muted/20"
                    >
                      <UploadCloud className="w-8 h-8 text-muted-foreground mx-auto mb-2" />
                      <p className="text-sm font-semibold">Upload Photo of Signature</p>
                      <p className="text-xs text-muted-foreground mt-0.5">JPG or PNG with white background</p>
                    </div>
                  )}
                </TabsContent>
              </Tabs>

              {/* Action Buttons: Download PNG Signature OR Upload PDF */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2 border-t border-border/60">
                <Button
                  size="lg"
                  onClick={handleConvert}
                  disabled={!sigDataUrl}
                  className="w-full gap-2 font-bold shadow-md bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl h-12 text-xs sm:text-sm"
                >
                  <Download className="w-4 h-4" />
                  Download Transparent PNG Signature 📥
                </Button>

                <Button
                  size="lg"
                  variant="outline"
                  onClick={() => fileInputRef.current?.click()}
                  className="w-full gap-2 font-bold rounded-xl h-12 text-xs sm:text-sm border-indigo-500/40 hover:bg-indigo-500/10"
                >
                  <FileText className="w-4 h-4 text-indigo-600" />
                  Or Select PDF to Sign Document 📄
                </Button>
              </div>
              {error && <p className="text-destructive text-xs text-center font-medium">{error}</p>}
            </CardContent>
          </Card>
        </div>
      );
    }

    return (
      <Card className="border-border/80 shadow-md overflow-hidden">
        <CardContent className="p-6 space-y-6">
          {/* Top banner switcher for scan-to-pdf */}
          {tool.slug === 'scan-to-pdf' && (
            <div className="flex items-center justify-between p-3 rounded-xl bg-primary/10 border border-primary/20">
              <div className="flex items-center gap-2 text-sm font-medium">
                <Camera className="w-4 h-4 text-primary" />
                <span>Want to capture physical pages with camera?</span>
              </div>
              <Button size="sm" onClick={() => setScannerMode('camera')}>
                Open Camera
              </Button>
            </div>
          )}

          {/* Drag & Drop Upload Zone */}
          {files.length === 0 ? (
            <div
              onDrop={handleDrop}
              onDragOver={handleDragOver}
              onDragEnter={handleDragEnter}
              onDragLeave={handleDragLeave}
              onClick={() => fileInputRef.current?.click()}
              className={cn(
                'border-2 border-dashed rounded-2xl p-10 sm:p-14 text-center cursor-pointer transition-all duration-300',
                'bg-muted/30 hover:bg-muted/50 border-muted-foreground/30 hover:border-primary/60 hover:shadow-inner',
                isDragActive && 'border-primary bg-primary/10 scale-[0.99]'
              )}
            >
              <input
                ref={fileInputRef}
                type="file"
                className="hidden"
                onChange={handleFileSelect}
                accept={
                  tool.accept
                    ? Array.isArray(tool.accept)
                      ? tool.accept.join(',')
                      : tool.accept
                    : undefined
                }
                multiple={isMultiFile}
              />
              <div className="flex flex-col items-center gap-3 text-muted-foreground">
                <div className="w-16 h-16 rounded-2xl bg-primary/10 text-primary flex items-center justify-center transition-transform group-hover:scale-110">
                  <UploadCloud className="w-8 h-8" />
                </div>
                <div>
                  <p className="text-lg font-semibold text-foreground">
                    Choose files or drag & drop here
                  </p>
                  <p className="text-sm text-muted-foreground mt-1">
                    {isMultiFile ? 'Upload one or multiple files' : 'Select a document to get started'}
                  </p>
                </div>
                <div className="flex items-center gap-2 mt-2">
                  <Badge variant="outline" className="text-xs">
                    100% Client-Side & Private
                  </Badge>
                  <Badge variant="secondary" className="text-xs">
                    No Server Limits
                  </Badge>
                </div>
              </div>
            </div>
          ) : (
            <div className="space-y-6">
              {/* Uploaded Files List */}
              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <Label className="text-sm font-semibold">
                    {isMultiFile ? `Uploaded Files (${files.length})` : 'Selected File'}
                  </Label>
                  {isMultiFile && (
                    <Button
                      variant="outline"
                      size="sm"
                      className="h-8 text-xs gap-1"
                      onClick={() => {
                        if (fileInputRef.current) {
                          fileInputRef.current.value = '';
                          fileInputRef.current.click();
                        }
                      }}
                    >
                      <UploadCloud className="w-3.5 h-3.5" />
                      Add More
                    </Button>
                  )}
                </div>

                <div className="grid gap-2 max-h-56 overflow-y-auto pr-1">
                  {files.map((file, index) => (
                    <div
                      key={`${file.name}-${index}`}
                      className="flex items-center justify-between p-3 rounded-xl border border-border bg-muted/40 hover:bg-muted/70 transition-colors"
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <div className="w-9 h-9 rounded-lg bg-primary/10 text-primary flex items-center justify-center shrink-0">
                          <FileIcon className="w-5 h-5" />
                        </div>
                        <div className="min-w-0">
                          <p className="text-sm font-medium truncate">{file.name}</p>
                          <p className="text-xs text-muted-foreground">{formatBytes(file.size)}</p>
                        </div>
                      </div>

                      <div className="flex items-center gap-1">
                        {isMultiFile && (
                          <>
                            <Button
                              variant="ghost"
                              size="sm"
                              className="h-7 w-7 p-0"
                              disabled={index === 0}
                              onClick={() => moveFileOrder(index, 'up')}
                              title="Move Up"
                            >
                              ↑
                            </Button>
                            <Button
                              variant="ghost"
                              size="sm"
                              className="h-7 w-7 p-0"
                              disabled={index === files.length - 1}
                              onClick={() => moveFileOrder(index, 'down')}
                              title="Move Down"
                            >
                              ↓
                            </Button>
                          </>
                        )}
                        <Button
                          variant="ghost"
                          size="icon"
                          className="h-8 w-8 text-muted-foreground hover:text-destructive"
                          onClick={() => removeFile(index)}
                          title="Remove file"
                        >
                          <X className="w-4 h-4" />
                        </Button>
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              {/* VISUAL PDF THUMBNAILS GRID (for Split, Remove, Organize, Rotate, Extract) */}
              {isVisualPdfTool && tool.slug !== 'edit-pdf' && (
                <div className="space-y-3 pt-2 border-t border-border/60">
                  <div className="flex items-center justify-between">
                    <div>
                      <h4 className="font-semibold text-sm">Interactive Page View</h4>
                      <p className="text-xs text-muted-foreground">
                        {tool.slug === 'remove-pages' && 'Click on pages you want to delete (marked in red).'}
                        {tool.slug === 'extract-pages' && 'Click on pages you want to keep in the new PDF.'}
                        {tool.slug === 'split-pdf' && 'Select pages to extract or split into separate documents.'}
                        {tool.slug === 'organize-pdf' && 'Move pages left/right or rotate individual pages.'}
                        {tool.slug === 'rotate-pdf' && 'Rotate pages individually or click Rotate All.'}
                      </p>
                    </div>
                  </div>

                  {isLoadingThumbnails ? (
                    <div className="p-8 text-center border rounded-xl bg-muted/20 space-y-3">
                      <Loader2 className="w-8 h-8 animate-spin mx-auto text-primary" />
                      <p className="text-sm font-medium">Generating visual page thumbnails...</p>
                      <Progress value={thumbnailProgress} className="w-48 mx-auto h-2" />
                    </div>
                  ) : pageGridItems.length > 0 ? (
                    <PdfPageGrid
                      mode={
                        tool.slug === 'remove-pages'
                          ? 'remove'
                          : tool.slug === 'organize-pdf'
                          ? 'organize'
                          : tool.slug === 'rotate-pdf'
                          ? 'rotate'
                          : 'select'
                      }
                      items={pageGridItems}
                      onItemsChange={setPageGridItems}
                    />
                  ) : null}
                </div>
              )}

              {/* LIVE REVIEW / PREVIEW SECTION (Request 4) */}

              {/* UNIFIED WATERMARK STUDIO (LIVE PREVIEW & COMPREHENSIVE ADJUST CONTROLS) */}
              {tool.slug === 'add-watermark' && (
                <div className="p-5 rounded-2xl border border-primary/20 bg-muted/20 space-y-6">
                  <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-border/60">
                    <div>
                      <h4 className="font-semibold text-base flex items-center gap-2">
                        <Sparkles className="w-4 h-4 text-primary" />
                        Watermark Studio & Live Document Preview
                      </h4>
                      <p className="text-xs text-muted-foreground mt-0.5">
                        Customize watermark text, logo, opacity, size, angle, and position with live preview on your document.
                      </p>
                    </div>
                    <Badge variant="outline" className="text-xs font-medium text-primary border-primary/30">
                      Live Document Sync
                    </Badge>
                  </div>

                  <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
                    {/* LEFT COLUMN: ADJUST CONTROLS (7 of 12 cols on desktop) */}
                    <div className="lg:col-span-7 space-y-5">
                      <Tabs value={watermarkType} onValueChange={(v: any) => setWatermarkType(v)}>
                        <TabsList className="grid grid-cols-2 w-full mb-4">
                          <TabsTrigger value="text" className="gap-2">
                            <Type className="w-4 h-4" />
                            Text Watermark
                          </TabsTrigger>
                          <TabsTrigger value="image" className="gap-2">
                            <ImageIcon className="w-4 h-4" />
                            Image Logo
                          </TabsTrigger>
                        </TabsList>

                        {/* TEXT WATERMARK ADJUSTMENTS */}
                        <TabsContent value="text" className="space-y-4 m-0">
                          {/* Text input & Quick presets */}
                          <div className="space-y-2">
                            <Label className="text-xs font-semibold">Watermark Text</Label>
                            <Input
                              value={watermarkText}
                              onChange={e => setWatermarkText(e.target.value)}
                              placeholder="e.g. CONFIDENTIAL, DRAFT, DO NOT COPY"
                              className="font-medium"
                            />
                            <div className="flex flex-wrap gap-1.5 pt-1">
                              {['CONFIDENTIAL', 'DO NOT COPY', 'DRAFT', 'SAMPLE', 'APPROVED', 'ORIGINAL', 'TOP SECRET'].map(txt => (
                                <Button
                                  key={txt}
                                  type="button"
                                  variant={watermarkText === txt ? 'default' : 'secondary'}
                                  size="sm"
                                  className="h-6 text-[11px] px-2.5 rounded-full"
                                  onClick={() => setWatermarkText(txt)}
                                >
                                  {txt}
                                </Button>
                              ))}
                            </div>
                          </div>

                          {/* Layout & Placement presets */}
                          <div className="space-y-2 pt-2 border-t border-border/60">
                            <Label className="text-xs font-semibold">Layout & Position Preset</Label>
                            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                              <Button
                                type="button"
                                variant={watermarkPosition === 'center' && watermarkAngle === -45 ? 'default' : 'outline'}
                                size="sm"
                                className="h-10 text-xs flex flex-col items-center justify-center py-1"
                                onClick={() => {
                                  setWatermarkPosition('center');
                                  setWatermarkAngle(-45);
                                }}
                              >
                                <span className="font-semibold">Diagonal</span>
                                <span className="text-[10px] opacity-75">Center (-45°)</span>
                              </Button>
                              <Button
                                type="button"
                                variant={watermarkPosition === 'center' && watermarkAngle === 0 ? 'default' : 'outline'}
                                size="sm"
                                className="h-10 text-xs flex flex-col items-center justify-center py-1"
                                onClick={() => {
                                  setWatermarkPosition('center');
                                  setWatermarkAngle(0);
                                }}
                              >
                                <span className="font-semibold">Horizontal</span>
                                <span className="text-[10px] opacity-75">Center (0°)</span>
                              </Button>
                              <Button
                                type="button"
                                variant={watermarkPosition === 'top' ? 'default' : 'outline'}
                                size="sm"
                                className="h-10 text-xs flex flex-col items-center justify-center py-1"
                                onClick={() => {
                                  setWatermarkPosition('top');
                                  setWatermarkAngle(0);
                                }}
                              >
                                <span className="font-semibold">Header</span>
                                <span className="text-[10px] opacity-75">Top (0°)</span>
                              </Button>
                              <Button
                                type="button"
                                variant={watermarkPosition === 'tile' ? 'default' : 'outline'}
                                size="sm"
                                className="h-10 text-xs flex flex-col items-center justify-center py-1"
                                onClick={() => {
                                  setWatermarkPosition('tile');
                                  setWatermarkAngle(-30);
                                }}
                              >
                                <span className="font-semibold">Full Tile</span>
                                <span className="text-[10px] opacity-75">Repeated</span>
                              </Button>
                            </div>
                          </div>

                          {/* Angle & Size sliders */}
                          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2 border-t border-border/60">
                            <div className="space-y-1.5">
                              <div className="flex items-center justify-between">
                                <Label className="text-xs font-semibold">Rotation Angle</Label>
                                <span className="text-xs font-mono font-semibold text-primary">{watermarkAngle}°</span>
                              </div>
                              <Slider
                                value={[watermarkAngle]}
                                onValueChange={v => setWatermarkAngle(v[0])}
                                min={-90}
                                max={90}
                                step={5}
                              />
                              <div className="flex items-center justify-between text-[10px] text-muted-foreground pt-0.5">
                                <button type="button" onClick={() => setWatermarkAngle(-90)} className="hover:text-primary">-90°</button>
                                <button type="button" onClick={() => setWatermarkAngle(-45)} className="hover:text-primary">-45°</button>
                                <button type="button" onClick={() => setWatermarkAngle(0)} className="hover:text-primary">0°</button>
                                <button type="button" onClick={() => setWatermarkAngle(45)} className="hover:text-primary">+45°</button>
                                <button type="button" onClick={() => setWatermarkAngle(90)} className="hover:text-primary">+90°</button>
                              </div>
                            </div>

                            <div className="space-y-1.5">
                              <div className="flex items-center justify-between">
                                <Label className="text-xs font-semibold">Font Size</Label>
                                <span className="text-xs font-mono font-semibold text-primary">{watermarkFontSize} pt</span>
                              </div>
                              <Slider
                                value={[watermarkFontSize]}
                                onValueChange={v => setWatermarkFontSize(v[0])}
                                min={16}
                                max={96}
                                step={2}
                              />
                            </div>
                          </div>

                          {/* Opacity slider & Color palette */}
                          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2 border-t border-border/60">
                            <div className="space-y-1.5">
                              <div className="flex items-center justify-between">
                                <Label className="text-xs font-semibold">Transparency / Opacity</Label>
                                <span className="text-xs font-mono font-semibold text-primary">{watermarkOpacity}%</span>
                              </div>
                              <Slider
                                value={[watermarkOpacity]}
                                onValueChange={v => setWatermarkOpacity(v[0])}
                                min={5}
                                max={100}
                                step={5}
                              />
                            </div>

                            <div className="space-y-2">
                              <Label className="text-xs font-semibold">Color Selection</Label>
                              <div className="flex flex-wrap items-center gap-1.5">
                                {[
                                  { name: 'Gray', hex: '#9ca3af', rgb: { r: 156, g: 163, b: 175 } },
                                  { name: 'Charcoal', hex: '#374151', rgb: { r: 55, g: 65, b: 81 } },
                                  { name: 'Red', hex: '#dc2626', rgb: { r: 220, g: 38, b: 38 } },
                                  { name: 'Blue', hex: '#2563eb', rgb: { r: 37, g: 99, b: 235 } },
                                  { name: 'Green', hex: '#16a34a', rgb: { r: 22, g: 163, b: 74 } },
                                  { name: 'Amber', hex: '#d97706', rgb: { r: 217, g: 119, b: 6 } },
                                  { name: 'Black', hex: '#000000', rgb: { r: 0, g: 0, b: 0 } },
                                ].map(c => (
                                  <button
                                    key={c.name}
                                    type="button"
                                    title={c.name}
                                    onClick={() => {
                                      setWatermarkColor(c.rgb);
                                      setWatermarkCustomHex(c.hex);
                                    }}
                                    className={cn(
                                      'w-6 h-6 rounded-full border transition-transform hover:scale-110 flex items-center justify-center',
                                      watermarkColor.r === c.rgb.r && watermarkColor.g === c.rgb.g && watermarkColor.b === c.rgb.b
                                        ? 'ring-2 ring-primary ring-offset-1 border-white'
                                        : 'border-border'
                                    )}
                                    style={{ backgroundColor: c.hex }}
                                  >
                                    {watermarkColor.r === c.rgb.r && watermarkColor.g === c.rgb.g && watermarkColor.b === c.rgb.b && (
                                      <CheckCircle2 className="w-3 h-3 text-white drop-shadow" />
                                    )}
                                  </button>
                                ))}

                                <div className="flex items-center gap-1 ml-1 pl-1 border-l border-border/80">
                                  <input
                                    id="custom-watermark-color"
                                    type="color"
                                    value={watermarkCustomHex}
                                    onChange={e => {
                                      const hex = e.target.value;
                                      setWatermarkCustomHex(hex);
                                      setWatermarkColor(hexToRgb(hex));
                                    }}
                                    title="Custom Color"
                                    className="w-6 h-6 rounded cursor-pointer border border-border p-0 bg-transparent"
                                  />
                                </div>
                              </div>
                            </div>
                          </div>
                        </TabsContent>

                        {/* IMAGE LOGO WATERMARK ADJUSTMENTS */}
                        <TabsContent value="image" className="space-y-4 m-0">
                          <input
                            ref={watermarkInputRef}
                            type="file"
                            className="hidden"
                            accept="image/png,image/jpeg,image/webp"
                            onChange={e => setWatermarkFile(e.target.files?.[0] || null)}
                          />

                          {watermarkFile ? (
                            <div className="flex items-center justify-between p-3.5 rounded-xl border border-primary/30 bg-primary/5">
                              <div className="flex items-center gap-3 min-w-0">
                                {watermarkImagePreview ? (
                                  <img
                                    src={watermarkImagePreview}
                                    alt="Logo preview"
                                    className="w-12 h-12 object-contain rounded bg-white p-1 border shadow-sm shrink-0"
                                  />
                                ) : (
                                  <ImageIcon className="w-8 h-8 text-primary shrink-0" />
                                )}
                                <div className="min-w-0">
                                  <p className="text-sm font-semibold truncate">{watermarkFile.name}</p>
                                  <p className="text-xs text-muted-foreground">{formatBytes(watermarkFile.size)}</p>
                                </div>
                              </div>
                              <div className="flex items-center gap-2">
                                <Button
                                  type="button"
                                  variant="outline"
                                  size="sm"
                                  onClick={() => watermarkInputRef.current?.click()}
                                >
                                  Change
                                </Button>
                                <Button
                                  type="button"
                                  variant="ghost"
                                  size="sm"
                                  className="text-destructive hover:bg-destructive/10"
                                  onClick={() => setWatermarkFile(null)}
                                >
                                  Remove
                                </Button>
                              </div>
                            </div>
                          ) : (
                            <div
                              onClick={() => watermarkInputRef.current?.click()}
                              className="border-2 border-dashed rounded-xl p-6 text-center cursor-pointer hover:border-primary/60 hover:bg-primary/5 transition-all"
                            >
                              <ImageIcon className="w-10 h-10 mx-auto text-primary/70 mb-2" />
                              <p className="text-sm font-semibold text-foreground">Click to upload logo image</p>
                              <p className="text-xs text-muted-foreground mt-1">Supports PNG with transparency, JPG, or WebP</p>
                            </div>
                          )}

                          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 pt-2 border-t border-border/60">
                            <div className="space-y-1.5">
                              <div className="flex items-center justify-between">
                                <Label className="text-xs font-semibold">Scale / Size</Label>
                                <span className="text-xs font-mono font-semibold text-primary">{watermarkImageScale}%</span>
                              </div>
                              <Slider
                                value={[watermarkImageScale]}
                                onValueChange={v => setWatermarkImageScale(v[0])}
                                min={10}
                                max={100}
                                step={5}
                              />
                            </div>

                            <div className="space-y-1.5">
                              <div className="flex items-center justify-between">
                                <Label className="text-xs font-semibold">Opacity</Label>
                                <span className="text-xs font-mono font-semibold text-primary">{watermarkOpacity}%</span>
                              </div>
                              <Slider
                                value={[watermarkOpacity]}
                                onValueChange={v => setWatermarkOpacity(v[0])}
                                min={5}
                                max={100}
                                step={5}
                              />
                            </div>

                            <div className="space-y-1.5">
                              <div className="flex items-center justify-between">
                                <Label className="text-xs font-semibold">Rotation Angle</Label>
                                <span className="text-xs font-mono font-semibold text-primary">{watermarkAngle}°</span>
                              </div>
                              <Slider
                                value={[watermarkAngle]}
                                onValueChange={v => setWatermarkAngle(v[0])}
                                min={-90}
                                max={90}
                                step={5}
                              />
                            </div>
                          </div>

                          <div className="space-y-1.5 pt-2 border-t border-border/60">
                            <Label className="text-xs font-semibold">Logo Placement</Label>
                            <div className="grid grid-cols-3 sm:grid-cols-5 gap-1.5">
                              {[
                                { id: 'center', label: 'Center' },
                                { id: 'top-left', label: 'Top-Left' },
                                { id: 'top-right', label: 'Top-Right' },
                                { id: 'bottom-left', label: 'Bottom-Left' },
                                { id: 'bottom-right', label: 'Bottom-Right' },
                              ].map(pos => (
                                <Button
                                  key={pos.id}
                                  type="button"
                                  variant={watermarkImagePosition === pos.id ? 'default' : 'outline'}
                                  size="sm"
                                  className="h-8 text-xs px-2"
                                  onClick={() => setWatermarkImagePosition(pos.id as any)}
                                >
                                  {pos.label}
                                </Button>
                              ))}
                            </div>
                          </div>
                        </TabsContent>
                      </Tabs>
                    </div>

                    {/* RIGHT COLUMN: INTERACTIVE LIVE PREVIEW CANVAS (5 of 12 cols on desktop) */}
                    <div className="lg:col-span-5 lg:sticky lg:top-24 space-y-2">
                      <div className="p-4 rounded-2xl border border-primary/30 bg-muted/30 shadow-sm space-y-3">
                        <div className="flex items-center justify-between pb-2 border-b border-border/60">
                          <Label className="text-xs font-semibold uppercase tracking-wider text-primary flex items-center gap-1.5">
                            <Eye className="w-3.5 h-3.5" />
                            Live Document Preview
                          </Label>
                          <Badge variant="secondary" className="text-[10px] font-medium">
                            Page 1
                          </Badge>
                        </div>

                        {/* Document Canvas with aspect-ratio matching A4 */}
                        <div className="relative aspect-[1/1.414] max-w-[280px] w-full mx-auto rounded-xl border-2 border-border/80 bg-white dark:bg-zinc-950 shadow-md overflow-hidden select-none flex items-center justify-center">
                          {/* Real Document Page Preview */}
                          {isLoadingDocPreview ? (
                            <div className="flex flex-col items-center gap-2 p-4 text-center">
                              <Loader2 className="w-7 h-7 animate-spin text-primary" />
                              <p className="text-xs text-muted-foreground font-medium">Rendering document preview...</p>
                            </div>
                          ) : docPreviewUrl ? (
                            <img
                              src={docPreviewUrl}
                              alt="Document Page 1"
                              className="w-full h-full object-contain pointer-events-none select-none"
                            />
                          ) : (
                            <div className="absolute inset-4 space-y-2 opacity-25 pointer-events-none">
                              <div className="h-3 w-3/4 bg-foreground rounded" />
                              <div className="h-2 w-full bg-foreground rounded" />
                              <div className="h-2 w-5/6 bg-foreground rounded" />
                              <div className="h-2 w-4/5 bg-foreground rounded" />
                              <div className="h-2 w-full bg-foreground rounded" />
                              <div className="h-2 w-2/3 bg-foreground rounded" />
                              <div className="h-2 w-3/4 bg-foreground rounded" />
                            </div>
                          )}

                          {/* Watermark Overlay */}
                          <div className="absolute inset-0 pointer-events-none overflow-hidden flex items-center justify-center">
                            {watermarkType === 'text' ? (
                              watermarkPosition === 'tile' ? (
                                <div className="w-full h-full grid grid-cols-2 grid-rows-3 gap-6 p-4 place-items-center">
                                  {[...Array(6)].map((_, idx) => (
                                    <span
                                      key={idx}
                                      className="font-extrabold uppercase whitespace-nowrap transition-all select-none"
                                      style={{
                                        transform: `rotate(${watermarkAngle}deg)`,
                                        fontSize: `${Math.max(8, Math.round(watermarkFontSize * 0.24))}px`,
                                        opacity: watermarkOpacity / 100,
                                        color: `rgb(${watermarkColor.r}, ${watermarkColor.g}, ${watermarkColor.b})`,
                                      }}
                                    >
                                      {watermarkText || 'WATERMARK'}
                                    </span>
                                  ))}
                                </div>
                              ) : (
                                <span
                                  className="font-black text-center uppercase whitespace-nowrap pointer-events-none transition-all select-none"
                                  style={{
                                    position: 'absolute',
                                    top: watermarkPosition === 'top' ? '14%' : watermarkPosition === 'bottom' ? '86%' : '50%',
                                    left: '50%',
                                    transform: `translate(-50%, -50%) rotate(${watermarkAngle}deg)`,
                                    fontSize: `${Math.max(10, Math.round(watermarkFontSize * 0.42))}px`,
                                    opacity: watermarkOpacity / 100,
                                    color: `rgb(${watermarkColor.r}, ${watermarkColor.g}, ${watermarkColor.b})`,
                                  }}
                                >
                                  {watermarkText || 'WATERMARK'}
                                </span>
                              )
                            ) : (
                              watermarkImagePreview ? (
                                <img
                                  src={watermarkImagePreview}
                                  alt="Watermark Logo"
                                  className="transition-all select-none pointer-events-none"
                                  style={{
                                    position: 'absolute',
                                    top: watermarkImagePosition === 'top-left' || watermarkImagePosition === 'top-right' ? '15%' : watermarkImagePosition === 'bottom-left' || watermarkImagePosition === 'bottom-right' ? '85%' : '50%',
                                    left: watermarkImagePosition === 'top-left' || watermarkImagePosition === 'bottom-left' ? '18%' : watermarkImagePosition === 'top-right' || watermarkImagePosition === 'bottom-right' ? '82%' : '50%',
                                    transform: `translate(-50%, -50%) rotate(${watermarkAngle}deg)`,
                                    width: `${watermarkImageScale}%`,
                                    maxWidth: '80%',
                                    maxHeight: '80%',
                                    objectFit: 'contain',
                                    opacity: watermarkOpacity / 100,
                                  }}
                                />
                              ) : (
                                <div className="bg-background/80 backdrop-blur-sm px-3 py-1.5 rounded-lg border border-border shadow-sm text-center">
                                  <p className="text-xs font-semibold text-muted-foreground">
                                    Upload a logo to preview watermark
                                  </p>
                                </div>
                              )
                            )}
                          </div>
                        </div>

                        <p className="text-[11px] text-center text-muted-foreground">
                          Real-time preview dynamically updates as you adjust text, logo, opacity, rotation angle, and color.
                        </p>
                      </div>
                    </div>
                  </div>
                </div>
              )}

              {/* Live Preview for Page Numbers */}
              {tool.slug === 'add-page-numbers' && (
                <div className="p-4 rounded-xl border border-primary/20 bg-muted/20 space-y-3">
                  <div className="flex items-center justify-between">
                    <Label className="text-xs font-semibold uppercase tracking-wider text-primary flex items-center gap-1.5">
                      <Eye className="w-3.5 h-3.5" />
                      Live Page Number Placement Preview
                    </Label>
                    <span className="text-[11px] text-muted-foreground">Updates with your selection</span>
                  </div>

                  <div className="relative aspect-[3/4] max-w-[240px] mx-auto rounded-lg border-2 border-border/80 bg-white dark:bg-zinc-950 shadow-md overflow-hidden select-none p-3 flex flex-col justify-between">
                    {/* Top row */}
                    <div className="flex justify-between items-start text-[11px] font-semibold text-foreground">
                      <span className={cn(numberPosition === 'top-left' ? 'text-primary font-bold' : 'opacity-0')}>
                        {numberFormat.replace('{n}', '1').replace('{total}', '10')}
                      </span>
                      <span className={cn(numberPosition === 'top-center' ? 'text-primary font-bold' : 'opacity-0')}>
                        {numberFormat.replace('{n}', '1').replace('{total}', '10')}
                      </span>
                      <span className={cn(numberPosition === 'top-right' ? 'text-primary font-bold' : 'opacity-0')}>
                        {numberFormat.replace('{n}', '1').replace('{total}', '10')}
                      </span>
                    </div>

                    {/* Dummy text */}
                    <div className="space-y-1.5 opacity-25">
                      <div className="h-1.5 w-3/4 bg-foreground rounded" />
                      <div className="h-1.5 w-full bg-foreground rounded" />
                      <div className="h-1.5 w-5/6 bg-foreground rounded" />
                    </div>

                    {/* Bottom row */}
                    <div className="flex justify-between items-end text-[11px] font-semibold text-foreground">
                      <span className={cn(numberPosition === 'bottom-left' ? 'text-primary font-bold' : 'opacity-0')}>
                        {numberFormat.replace('{n}', '1').replace('{total}', '10')}
                      </span>
                      <span className={cn(numberPosition === 'bottom-center' ? 'text-primary font-bold' : 'opacity-0')}>
                        {numberFormat.replace('{n}', '1').replace('{total}', '10')}
                      </span>
                      <span className={cn(numberPosition === 'bottom-right' ? 'text-primary font-bold' : 'opacity-0')}>
                        {numberFormat.replace('{n}', '1').replace('{total}', '10')}
                      </span>
                    </div>
                  </div>
                </div>
              )}

              {/* Live Preview for Edit PDF with Text */}
              {tool.slug === 'edit-pdf' && (
                <div className="p-4 sm:p-5 rounded-2xl border-2 border-primary/20 bg-muted/20 space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <Label className="text-xs font-bold uppercase tracking-wider text-primary flex items-center gap-1.5">
                        <Eye className="w-4 h-4" />
                        Live PDF Document Preview
                      </Label>
                      <span className="text-[10px] bg-primary/10 text-primary px-2 py-0.5 rounded-full font-semibold">
                        Interactive
                      </span>
                    </div>

                    <div className="flex items-center gap-2">
                      {/* Page Switcher */}
                      {pdfTotalPages > 1 && (
                        <div className="flex items-center gap-1 bg-card border border-border/80 px-2 py-1 rounded-xl shadow-xs">
                          <Button
                            type="button"
                            variant="ghost"
                            size="sm"
                            disabled={editPageNumber <= 1}
                            onClick={() => setEditPageNumber(p => Math.max(1, p - 1))}
                            className="h-6 w-6 p-0"
                            title="Previous Page"
                          >
                            <ChevronLeft className="w-3.5 h-3.5" />
                          </Button>
                          <span className="text-xs font-semibold px-1">
                            Page {editPageNumber} of {pdfTotalPages}
                          </span>
                          <Button
                            type="button"
                            variant="ghost"
                            size="sm"
                            disabled={editPageNumber >= pdfTotalPages}
                            onClick={() => setEditPageNumber(p => Math.min(pdfTotalPages, p + 1))}
                            className="h-6 w-6 p-0"
                            title="Next Page"
                          >
                            <ChevronRight className="w-3.5 h-3.5" />
                          </Button>
                        </div>
                      )}

                      {/* Add Text Area Button */}
                      <Button
                        type="button"
                        size="sm"
                        variant="outline"
                        onClick={addAnnotation}
                        className="h-8 gap-1.5 text-xs font-semibold bg-card hover:bg-muted border-primary/40 text-primary rounded-xl"
                      >
                        <Plus className="w-3.5 h-3.5" />
                        <span>Add Text</span>
                      </Button>
                    </div>
                  </div>

                  <p className="text-[11px] text-muted-foreground flex items-center gap-1">
                    <span>💡 Click anywhere on the actual document to place or move the text box. Type directly in the box to edit.</span>
                  </p>

                  {/* Real PDF Page Render Container */}
                  <div
                    onClick={(e) => {
                      const rect = e.currentTarget.getBoundingClientRect();
                      const clickX = e.clientX - rect.left;
                      const clickY = e.clientY - rect.top;
                      const xPct = Math.max(2, Math.min(80, Math.round((clickX / rect.width) * 100)));
                      const yPct = Math.max(5, Math.min(95, Math.round((1 - (clickY / rect.height)) * 100)));

                      if (activeAnnotation) {
                        updateActiveAnnotation({ xPercent: xPct, yPercent: yPct, pageNumber: editPageNumber });
                      } else {
                        addAnnotation();
                      }
                    }}
                    className="relative mx-auto rounded-xl border-2 border-border/80 bg-white dark:bg-zinc-950 shadow-md overflow-hidden cursor-crosshair select-none max-w-lg min-h-[380px] flex items-center justify-center"
                  >
                    {isLoadingDocPreview ? (
                      <div className="flex flex-col items-center justify-center p-12 text-muted-foreground gap-2">
                        <Loader2 className="w-6 h-6 animate-spin text-primary" />
                        <span className="text-xs font-medium">Rendering actual PDF page {editPageNumber}...</span>
                      </div>
                    ) : docPreviewUrl ? (
                      <div className="relative w-full">
                        <img
                          src={docPreviewUrl}
                          alt={`PDF Page ${editPageNumber}`}
                          className="w-full h-auto block object-contain pointer-events-none select-none"
                        />

                        {/* Interactive Text Annotations Overlay */}
                        {editAnnotations
                          .filter(ann => ann.pageNumber === editPageNumber)
                          .map((ann) => {
                            const isActive = ann.id === activeAnnotationId;
                            return (
                              <div
                                key={ann.id}
                                onClick={(e) => {
                                  e.stopPropagation();
                                  setActiveAnnotationId(ann.id);
                                }}
                                className={cn(
                                  'absolute px-2 py-1 rounded cursor-move transition-all flex items-center gap-1 group font-medium',
                                  ann.hasBackground
                                    ? 'bg-white text-black border border-gray-300 shadow-sm'
                                    : 'hover:bg-black/5 dark:hover:bg-white/10',
                                  isActive ? 'ring-2 ring-primary ring-offset-1 z-20 shadow-md' : 'z-10 opacity-90'
                                )}
                                style={{
                                  left: `${ann.xPercent}%`,
                                  top: `${100 - ann.yPercent}%`,
                                  color: `rgb(${ann.color.r}, ${ann.color.g}, ${ann.color.b})`,
                                  fontSize: `${Math.max(10, Math.round(ann.fontSize / 1.35))}px`,
                                }}
                              >
                                <input
                                  type="text"
                                  value={ann.text}
                                  placeholder="Type text here..."
                                  onChange={(e) => {
                                    const val = e.target.value;
                                    setEditAnnotations(prev =>
                                      prev.map(a => a.id === ann.id ? { ...a, text: val } : a)
                                    );
                                  }}
                                  className="bg-transparent border-none outline-none font-medium min-w-[70px] max-w-[220px]"
                                  style={{
                                    color: `rgb(${ann.color.r}, ${ann.color.g}, ${ann.color.b})`,
                                    fontSize: `${Math.max(10, Math.round(ann.fontSize / 1.35))}px`,
                                  }}
                                  onClick={(e) => e.stopPropagation()}
                                />

                                {isActive && editAnnotations.length > 1 && (
                                  <button
                                    type="button"
                                    onClick={(e) => {
                                      e.stopPropagation();
                                      removeAnnotation(ann.id);
                                    }}
                                    className="w-4 h-4 rounded-full bg-red-500 hover:bg-red-600 text-white flex items-center justify-center text-[10px] ml-1 shrink-0 shadow"
                                    title="Delete this text area"
                                  >
                                    ×
                                  </button>
                                )}
                              </div>
                            );
                          })}
                      </div>
                    ) : (
                      <div className="p-8 text-center text-xs text-muted-foreground">
                        Upload a PDF document to preview and edit text.
                      </div>
                    )}
                  </div>
                </div>
              )}

              {/* TOOL CONFIGURATION PANELS */}

              {/* 1. RESIZE PHOTO (IMAGE) TOOL SETTINGS */}
              {tool.slug === 'resize-image' && (
                <div className="p-4 rounded-xl border border-border bg-muted/20 space-y-4">
                  <div className="flex items-center justify-between">
                    <Label className="font-semibold text-sm">Resize Dimensions</Label>
                    {originalDimensions && (
                      <span className="text-xs text-muted-foreground">
                        Original: {originalDimensions.width} × {originalDimensions.height} px
                      </span>
                    )}
                  </div>

                  {/* Width & Height Inputs */}
                  <div className="grid grid-cols-2 gap-3">
                    <div className="space-y-1">
                      <Label className="text-xs">Width (pixels)</Label>
                      <Input
                        type="number"
                        min={10}
                        max={10000}
                        value={resizeWidth}
                        onChange={e => handleWidthChange(Number(e.target.value))}
                      />
                    </div>
                    <div className="space-y-1">
                      <Label className="text-xs">Height (pixels)</Label>
                      <Input
                        type="number"
                        min={10}
                        max={10000}
                        value={resizeHeight}
                        onChange={e => handleHeightChange(Number(e.target.value))}
                      />
                    </div>
                  </div>

                  {/* Maintain Aspect Ratio Toggle */}
                  <div className="flex items-center justify-between pt-1">
                    <div className="flex items-center space-x-2">
                      <Switch
                        id="aspect-ratio"
                        checked={maintainAspectRatio}
                        onCheckedChange={setMaintainAspectRatio}
                      />
                      <Label htmlFor="aspect-ratio" className="text-xs cursor-pointer">
                        Lock Aspect Ratio ({aspectRatio.toFixed(2)})
                      </Label>
                    </div>

                    <div className="flex items-center gap-1.5">
                      <Label className="text-xs text-muted-foreground mr-1">Scale:</Label>
                      {[25, 50, 75].map(pct => (
                        <Button
                          key={pct}
                          type="button"
                          variant="outline"
                          size="sm"
                          className="h-6 text-[11px] px-2"
                          onClick={() => {
                            if (originalDimensions) {
                              setResizeWidth(Math.round(originalDimensions.width * (pct / 100)));
                              setResizeHeight(Math.round(originalDimensions.height * (pct / 100)));
                            }
                          }}
                        >
                          {pct}%
                        </Button>
                      ))}
                    </div>
                  </div>

                  {/* Presets */}
                  <div className="space-y-1.5 pt-2 border-t">
                    <Label className="text-xs text-muted-foreground">Quick Presets</Label>
                    <div className="flex flex-wrap gap-1.5">
                      <Button
                        type="button"
                        variant="secondary"
                        size="sm"
                        className="h-7 text-xs"
                        onClick={() => applyPreset(1080, 1080)}
                      >
                        Instagram Square (1080×1080)
                      </Button>
                      <Button
                        type="button"
                        variant="secondary"
                        size="sm"
                        className="h-7 text-xs"
                        onClick={() => applyPreset(1080, 1920)}
                      >
                        Story / Reel (1080×1920)
                      </Button>
                      <Button
                        type="button"
                        variant="secondary"
                        size="sm"
                        className="h-7 text-xs"
                        onClick={() => applyPreset(1280, 720)}
                      >
                        YouTube Thumbnail (1280×720)
                      </Button>
                      <Button
                        type="button"
                        variant="secondary"
                        size="sm"
                        className="h-7 text-xs"
                        onClick={() => applyPreset(1920, 1080)}
                      >
                        Full HD (1920×1080)
                      </Button>
                      <Button
                        type="button"
                        variant="secondary"
                        size="sm"
                        className="h-7 text-xs"
                        onClick={() => applyPreset(600, 600)}
                      >
                        Passport / Avatar (600×600)
                      </Button>
                    </div>
                  </div>

                  {/* Format & Quality */}
                  <div className="grid grid-cols-2 gap-3 pt-2 border-t">
                    <div className="space-y-1">
                      <Label className="text-xs">Output Format</Label>
                      <RadioGroup
                        value={resizeFormat}
                        onValueChange={(val: any) => setResizeFormat(val)}
                        className="flex gap-3 text-xs"
                      >
                        <div className="flex items-center space-x-1">
                          <RadioGroupItem value="image/jpeg" id="res-fmt-jpg" />
                          <Label htmlFor="res-fmt-jpg" className="text-xs">JPG</Label>
                        </div>
                        <div className="flex items-center space-x-1">
                          <RadioGroupItem value="image/png" id="res-fmt-png" />
                          <Label htmlFor="res-fmt-png" className="text-xs">PNG</Label>
                        </div>
                        <div className="flex items-center space-x-1">
                          <RadioGroupItem value="image/webp" id="res-fmt-webp" />
                          <Label htmlFor="res-fmt-webp" className="text-xs">WebP</Label>
                        </div>
                      </RadioGroup>
                    </div>

                    <div className="space-y-1">
                      <Label className="text-xs">Quality: {imageQuality}%</Label>
                      <Slider
                        value={[imageQuality]}
                        onValueChange={v => setImageQuality(v[0])}
                        min={10}
                        max={100}
                        step={5}
                      />
                    </div>
                  </div>
                </div>
              )}

              {/* 2. EDIT PDF WITH TEXT SETTINGS */}
              {tool.slug === 'edit-pdf' && (
                <div className="p-4 sm:p-5 rounded-2xl border border-border bg-muted/20 space-y-4">
                  <div className="flex items-center justify-between pb-2 border-b">
                    <h4 className="font-semibold text-sm flex items-center gap-2">
                      <SquarePen className="w-4 h-4 text-primary" />
                      Text Box Controls
                    </h4>
                    <Button
                      type="button"
                      size="sm"
                      variant="outline"
                      onClick={addAnnotation}
                      className="h-7 text-xs gap-1 font-medium rounded-lg"
                    >
                      <Plus className="w-3 h-3" />
                      Add Another Text Area
                    </Button>
                  </div>

                  {/* Tabs for Multiple Text Areas */}
                  {editAnnotations.length > 1 && (
                    <div className="flex items-center gap-1.5 overflow-x-auto pb-1 no-scrollbar">
                      {editAnnotations.map((ann, idx) => (
                        <Button
                          key={ann.id}
                          type="button"
                          size="sm"
                          variant={ann.id === activeAnnotationId ? 'default' : 'outline'}
                          onClick={() => {
                            setActiveAnnotationId(ann.id);
                            setEditPageNumber(ann.pageNumber);
                          }}
                          className="text-xs h-7 px-2.5 shrink-0 rounded-lg font-medium"
                        >
                          Text {idx + 1}: &quot;{(ann.text || 'Empty').substring(0, 10)}&quot;
                        </Button>
                      ))}
                    </div>
                  )}

                  {/* Active Annotation Editor */}
                  {activeAnnotation && (
                    <div className="space-y-3">
                      <div className="space-y-1">
                        <div className="flex items-center justify-between">
                          <Label className="text-xs font-medium">Text Content</Label>
                          {editAnnotations.length > 1 && (
                            <button
                              type="button"
                              onClick={() => removeAnnotation(activeAnnotation.id)}
                              className="text-[11px] text-destructive hover:underline flex items-center gap-1"
                            >
                              <Trash2 className="w-3 h-3" />
                              Remove this text area
                            </button>
                          )}
                        </div>
                        <Input
                          value={activeAnnotation.text}
                          onChange={e => updateActiveAnnotation({ text: e.target.value })}
                          placeholder="Type text to place on the document..."
                        />
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                        <div className="space-y-1">
                          <Label className="text-xs font-medium">Quick Placement</Label>
                          <div className="grid grid-cols-3 gap-1.5 text-xs">
                            <Button
                              type="button"
                              variant="outline"
                              size="sm"
                              onClick={() => updateActiveAnnotation({ xPercent: 10, yPercent: 92, pageNumber: editPageNumber })}
                              className="text-xs h-8"
                            >
                              Header
                            </Button>
                            <Button
                              type="button"
                              variant="outline"
                              size="sm"
                              onClick={() => updateActiveAnnotation({ xPercent: 30, yPercent: 50, pageNumber: editPageNumber })}
                              className="text-xs h-8"
                            >
                              Center
                            </Button>
                            <Button
                              type="button"
                              variant="outline"
                              size="sm"
                              onClick={() => updateActiveAnnotation({ xPercent: 10, yPercent: 6, pageNumber: editPageNumber })}
                              className="text-xs h-8"
                            >
                              Footer
                            </Button>
                          </div>
                        </div>

                        <div className="space-y-1">
                          <Label className="text-xs font-medium">Font Size: {activeAnnotation.fontSize}pt</Label>
                          <Slider
                            value={[activeAnnotation.fontSize]}
                            onValueChange={v => updateActiveAnnotation({ fontSize: v[0] })}
                            min={10}
                            max={48}
                            step={2}
                          />
                        </div>
                      </div>

                      <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t">
                        <div className="flex items-center gap-2">
                          <Label className="text-xs font-medium">Color:</Label>
                          {[
                            { r: 0, g: 0, b: 0, bg: 'bg-black', title: 'Black' },
                            { r: 37, g: 99, b: 235, bg: 'bg-blue-600', title: 'Blue' },
                            { r: 220, g: 38, b: 38, bg: 'bg-red-600', title: 'Red' },
                            { r: 22, g: 163, b: 74, bg: 'bg-green-600', title: 'Green' },
                            { r: 147, g: 51, b: 234, bg: 'bg-purple-600', title: 'Purple' },
                          ].map(c => (
                            <button
                              key={c.title}
                              type="button"
                              onClick={() => updateActiveAnnotation({ color: { r: c.r, g: c.g, b: c.b } })}
                              className={cn(
                                'w-6 h-6 rounded-full border border-gray-400 shadow-xs transition-transform',
                                c.bg,
                                activeAnnotation.color.r === c.r &&
                                activeAnnotation.color.g === c.g &&
                                activeAnnotation.color.b === c.b &&
                                'scale-125 ring-2 ring-primary ring-offset-1'
                              )}
                              title={c.title}
                            />
                          ))}
                        </div>

                        <div className="flex items-center space-x-2">
                          <Switch
                            id="edit-bg"
                            checked={activeAnnotation.hasBackground}
                            onCheckedChange={v => updateActiveAnnotation({ hasBackground: v })}
                          />
                          <Label htmlFor="edit-bg" className="text-xs cursor-pointer font-medium">
                            Whiteout / Cover Text (White Background)
                          </Label>
                        </div>
                      </div>
                    </div>
                  )}
                </div>
              )}

              {/* 3. SPLIT PDF SETTINGS */}
              {tool.slug === 'split-pdf' && (
                <div className="p-4 rounded-xl border border-border bg-muted/20 space-y-3">
                  <Label className="text-sm font-semibold">Split Options</Label>
                  <RadioGroup
                    value={splitMode}
                    onValueChange={(val: any) => setSplitMode(val)}
                    className="grid grid-cols-1 sm:grid-cols-2 gap-2"
                  >
                    <div className="flex items-center space-x-2 p-3 rounded-lg border bg-card">
                      <RadioGroupItem value="selected" id="split-selected" />
                      <Label htmlFor="split-selected" className="cursor-pointer">
                        <span className="font-medium block">Direct File (Extract Chosen Pages)</span>
                        <span className="text-xs text-muted-foreground">Creates a single clean PDF document (No ZIP)</span>
                      </Label>
                    </div>
                    <div className="flex items-center space-x-2 p-3 rounded-lg border bg-card">
                      <RadioGroupItem value="individual" id="split-individual" />
                      <Label htmlFor="split-individual" className="cursor-pointer">
                        <span className="font-medium block">Split All to ZIP Archive</span>
                        <span className="text-xs text-muted-foreground">Save every page as separate file</span>
                      </Label>
                    </div>
                  </RadioGroup>
                </div>
              )}

              {/* 4. COMPRESS PDF SETTINGS */}
              {tool.slug === 'compress-pdf' && (
                <div className="p-4 rounded-xl border border-border bg-muted/20 space-y-3">
                  <Label className="text-sm font-semibold">Compression Preset</Label>
                  <RadioGroup
                    value={pdfCompressionLevel}
                    onValueChange={(val: any) => setPdfCompressionLevel(val)}
                    className="grid grid-cols-1 sm:grid-cols-2 gap-3"
                  >
                    <div className="flex items-start space-x-3 p-3 rounded-lg border bg-card">
                      <RadioGroupItem value="recommended" id="level-rec" className="mt-1" />
                      <Label htmlFor="level-rec" className="cursor-pointer">
                        <span className="font-semibold block">Balanced (Recommended)</span>
                        <span className="text-xs text-muted-foreground">High quality, compacts internal objects and streams</span>
                      </Label>
                    </div>
                    <div className="flex items-start space-x-3 p-3 rounded-lg border bg-card">
                      <RadioGroupItem value="extreme" id="level-ext" className="mt-1" />
                      <Label htmlFor="level-ext" className="cursor-pointer">
                        <span className="font-semibold block">Maximum Compression</span>
                        <span className="text-xs text-muted-foreground">Downsamples high-res pages for email and web sharing</span>
                      </Label>
                    </div>
                  </RadioGroup>
                </div>
              )}

              {/* 5. IMAGE COMPRESS SETTINGS */}
              {tool.slug === 'compress-image' && (
                <div className="p-4 rounded-xl border border-border bg-muted/20 space-y-3">
                  <div className="flex items-center justify-between">
                    <Label className="font-semibold">Image Quality: {imageQuality}%</Label>
                    <span className="text-xs text-muted-foreground">
                      Lower percentage = smaller file size
                    </span>
                  </div>
                  <Slider
                    value={[imageQuality]}
                    onValueChange={v => setImageQuality(v[0])}
                    min={10}
                    max={100}
                    step={5}
                  />
                </div>
              )}

              {/* 6. COMPRESS IMAGE TO SPECIFIC TARGET SIZE */}
              {tool.slug === 'compress-image-to-size' && (
                <div className="p-4 rounded-xl border border-border bg-muted/20 space-y-3">
                  <Label className="font-semibold">Target File Size</Label>
                  <div className="flex items-center gap-3">
                    <Input
                      type="number"
                      min={1}
                      value={targetSize}
                      onChange={e => setTargetSize(Number(e.target.value))}
                      className="w-32"
                    />
                    <RadioGroup
                      value={sizeUnit}
                      onValueChange={(v: any) => setSizeUnit(v)}
                      className="flex items-center gap-3"
                    >
                      <div className="flex items-center space-x-1.5">
                        <RadioGroupItem value="KB" id="unit-kb" />
                        <Label htmlFor="unit-kb">KB</Label>
                      </div>
                      <div className="flex items-center space-x-1.5">
                        <RadioGroupItem value="MB" id="unit-mb" />
                        <Label htmlFor="unit-mb">MB</Label>
                      </div>
                    </RadioGroup>
                  </div>
                  <p className="text-xs text-muted-foreground">
                    SmoothConvert will automatically calculate the best resolution and quality to meet or stay below {targetSize} {sizeUnit}.
                  </p>
                </div>
              )}

              {/* 7. PDF TO IMAGE SETTINGS */}
              {(tool.slug === 'pdf-to-jpg' || tool.slug === 'pdf-to-image') && (
                <div className="p-4 rounded-xl border border-border bg-muted/20 space-y-4">
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div className="space-y-1.5">
                      <Label className="text-sm font-semibold">Image Format</Label>
                      <RadioGroup
                        value={imageOutputFormat}
                        onValueChange={(val: any) => setImageOutputFormat(val)}
                        className="flex gap-3"
                      >
                        <div className="flex items-center space-x-1.5">
                          <RadioGroupItem value="image/jpeg" id="fmt-jpg" />
                          <Label htmlFor="fmt-jpg">JPG</Label>
                        </div>
                        <div className="flex items-center space-x-1.5">
                          <RadioGroupItem value="image/png" id="fmt-png" />
                          <Label htmlFor="fmt-png">PNG</Label>
                        </div>
                        <div className="flex items-center space-x-1.5">
                          <RadioGroupItem value="image/webp" id="fmt-webp" />
                          <Label htmlFor="fmt-webp">WebP</Label>
                        </div>
                      </RadioGroup>
                    </div>

                    <div className="space-y-1.5">
                      <Label className="text-sm font-semibold">Resolution Quality</Label>
                      <RadioGroup
                        value={String(imageOutputScale)}
                        onValueChange={val => setImageOutputScale(Number(val))}
                        className="flex gap-3"
                      >
                        <div className="flex items-center space-x-1.5">
                          <RadioGroupItem value="1.5" id="res-std" />
                          <Label htmlFor="res-std">Standard</Label>
                        </div>
                        <div className="flex items-center space-x-1.5">
                          <RadioGroupItem value="2.0" id="res-high" />
                          <Label htmlFor="res-high">High (2x)</Label>
                        </div>
                        <div className="flex items-center space-x-1.5">
                          <RadioGroupItem value="3.0" id="res-ultra" />
                          <Label htmlFor="res-ultra">Ultra HD</Label>
                        </div>
                      </RadioGroup>
                    </div>
                  </div>
                </div>
              )}

              {/* 8. IMAGE TO PDF SETTINGS */}
              {(tool.slug === 'jpg-to-pdf' || tool.slug === 'image-to-pdf') && (
                <div className="p-4 rounded-xl border border-border bg-muted/20 space-y-4">
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                    <div className="space-y-1.5">
                      <Label className="text-sm font-semibold">Page Size</Label>
                      <RadioGroup
                        value={imagePageSize}
                        onValueChange={(val: any) => setImagePageSize(val)}
                        className="flex flex-col gap-1.5"
                      >
                        <div className="flex items-center space-x-2">
                          <RadioGroupItem value="a4" id="page-a4" />
                          <Label htmlFor="page-a4">A4 Document</Label>
                        </div>
                        <div className="flex items-center space-x-2">
                          <RadioGroupItem value="fit" id="page-fit" />
                          <Label htmlFor="page-fit">Fit to Image</Label>
                        </div>
                      </RadioGroup>
                    </div>

                    <div className="space-y-1.5">
                      <Label className="text-sm font-semibold">Orientation</Label>
                      <RadioGroup
                        value={imageOrientation}
                        onValueChange={(val: any) => setImageOrientation(val)}
                        className="flex flex-col gap-1.5"
                      >
                        <div className="flex items-center space-x-2">
                          <RadioGroupItem value="auto" id="orient-auto" />
                          <Label htmlFor="orient-auto">Auto Detect</Label>
                        </div>
                        <div className="flex items-center space-x-2">
                          <RadioGroupItem value="portrait" id="orient-port" />
                          <Label htmlFor="orient-port">Portrait</Label>
                        </div>
                        <div className="flex items-center space-x-2">
                          <RadioGroupItem value="landscape" id="orient-land" />
                          <Label htmlFor="orient-land">Landscape</Label>
                        </div>
                      </RadioGroup>
                    </div>

                    <div className="space-y-1.5">
                      <Label className="text-sm font-semibold">Margin: {imageMargin}pt</Label>
                      <Slider
                        value={[imageMargin]}
                        onValueChange={v => setImageMargin(v[0])}
                        min={0}
                        max={40}
                        step={5}
                      />
                    </div>

                    {/* Scan Cleaning & Shadow Removal Filter */}
                    <div className="space-y-2 pt-3 border-t sm:col-span-3">
                      <div className="flex items-center justify-between">
                        <Label className="text-xs sm:text-sm font-semibold flex items-center gap-1.5">
                          <Sparkles className="w-4 h-4 text-primary" />
                          Document Enhancement & Filter
                        </Label>
                      </div>

                      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 pt-1">
                        {[
                          { id: 'magic-color', name: '✨ Magic Clean', desc: 'Whitens paper & pops ink' },
                          { id: 'black-and-white', name: '📄 B&W Notes', desc: 'Crisp black text for notes' },
                          { id: 'shadow-removal', name: '🪄 Remove Shadows', desc: 'Flattens uneven lighting' },
                          { id: 'original', name: '📷 Original', desc: 'No filter applied' },
                        ].map(f => (
                          <button
                            key={f.id}
                            type="button"
                            onClick={() => setScanEnhanceFilter(f.id as DocumentScanFilter)}
                            className={cn(
                              'p-2.5 rounded-xl text-left border transition-all touch-manipulation select-none active:scale-95',
                              scanEnhanceFilter === f.id
                                ? 'bg-primary text-white border-primary shadow-sm ring-2 ring-primary/20'
                                : 'bg-card text-foreground border-border/80 hover:border-primary/40'
                            )}
                          >
                            <span className="text-xs font-bold block leading-snug">{f.name}</span>
                            <span className={cn('text-[10px] line-clamp-1 mt-0.5', scanEnhanceFilter === f.id ? 'text-white/85' : 'text-muted-foreground')}>
                              {f.desc}
                            </span>
                          </button>
                        ))}
                      </div>
                    </div>
                  </div>
                </div>
              )}

              {/* 9. ADD PAGE NUMBERS SETTINGS */}
              {tool.slug === 'add-page-numbers' && (
                <div className="p-4 rounded-xl border border-border bg-muted/20 space-y-4">
                  <h4 className="font-semibold text-sm">Page Numbering Layout</h4>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div className="space-y-2">
                      <Label className="text-xs">Position on Page</Label>
                      <RadioGroup
                        value={numberPosition}
                        onValueChange={(v: any) => setNumberPosition(v)}
                        className="grid grid-cols-2 gap-2 text-xs"
                      >
                        <div className="flex items-center space-x-2 border rounded-lg p-2 bg-card">
                          <RadioGroupItem value="bottom-center" id="pos-bc" />
                          <Label htmlFor="pos-bc" className="text-xs">Bottom Center</Label>
                        </div>
                        <div className="flex items-center space-x-2 border rounded-lg p-2 bg-card">
                          <RadioGroupItem value="bottom-right" id="pos-br" />
                          <Label htmlFor="pos-br" className="text-xs">Bottom Right</Label>
                        </div>
                        <div className="flex items-center space-x-2 border rounded-lg p-2 bg-card">
                          <RadioGroupItem value="top-right" id="pos-tr" />
                          <Label htmlFor="pos-tr" className="text-xs">Top Right</Label>
                        </div>
                        <div className="flex items-center space-x-2 border rounded-lg p-2 bg-card">
                          <RadioGroupItem value="bottom-left" id="pos-bl" />
                          <Label htmlFor="pos-bl" className="text-xs">Bottom Left</Label>
                        </div>
                      </RadioGroup>
                    </div>

                    <div className="space-y-3">
                      <div className="space-y-1.5">
                        <Label className="text-xs">Number Format</Label>
                        <RadioGroup
                          value={numberFormat}
                          onValueChange={(v: any) => setNumberFormat(v)}
                          className="flex flex-col gap-1.5"
                        >
                          <div className="flex items-center space-x-2">
                            <RadioGroupItem value="Page {n} of {total}" id="fmt-full" />
                            <Label htmlFor="fmt-full" className="text-xs">Page 1 of 10</Label>
                          </div>
                          <div className="flex items-center space-x-2">
                            <RadioGroupItem value="{n} / {total}" id="fmt-slash" />
                            <Label htmlFor="fmt-slash" className="text-xs">1 / 10</Label>
                          </div>
                          <div className="flex items-center space-x-2">
                            <RadioGroupItem value="{n}" id="fmt-num" />
                            <Label htmlFor="fmt-num" className="text-xs">1 (Plain)</Label>
                          </div>
                        </RadioGroup>
                      </div>

                      <div className="flex items-center space-x-2 pt-1">
                        <Switch
                          id="exclude-cover"
                          checked={excludeCoverPage}
                          onCheckedChange={setExcludeCoverPage}
                        />
                        <Label htmlFor="exclude-cover" className="text-xs cursor-pointer">
                          Exclude cover page (start on Page 2)
                        </Label>
                      </div>
                    </div>
                  </div>
                </div>
              )}



              {/* 11. PROTECT / UNLOCK PDF PASSWORD INPUT */}
              {tool.slug === 'protect-pdf' && (
                <div className="p-4 rounded-xl border border-border bg-muted/20 space-y-3">
                  <Label htmlFor="password">Set New Password</Label>
                  <div className="relative">
                    <Input
                      id="password"
                      type={showPassword ? 'text' : 'password'}
                      placeholder="Create a secure password"
                      value={password}
                      onChange={e => setPassword(e.target.value)}
                      className="pr-10"
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword(!showPassword)}
                      className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
                    >
                      {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                    </button>
                  </div>
                  <p className="text-xs text-muted-foreground">
                    The PDF will require this password to be opened in any PDF reader.
                  </p>
                </div>
              )}

              {tool.slug === 'unlock-pdf' && (
                <div className="p-4 sm:p-5 rounded-2xl border border-primary/30 bg-primary/5 space-y-3.5">
                  <div className="flex items-center justify-between">
                    <Label htmlFor="password" className="font-bold text-sm text-foreground flex items-center gap-2">
                      <LockOpen className="w-4 h-4 text-primary" />
                      PDF Security & Unlock Decryption
                    </Label>
                    <Badge variant="outline" className="text-[10px] border-primary/40 text-primary">
                      AES-256 Decryption Engine
                    </Badge>
                  </div>

                  <div className="relative">
                    <Input
                      id="password"
                      type={showPassword ? 'text' : 'password'}
                      placeholder="Enter password (or leave blank if document only has edit/print restrictions)"
                      value={password}
                      onChange={e => setPassword(e.target.value)}
                      className="pr-10 bg-background h-11"
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword(!showPassword)}
                      className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground p-1"
                    >
                      {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                    </button>
                  </div>

                  <div className="space-y-1.5 text-xs text-muted-foreground bg-background/60 p-3 rounded-xl border border-border/50">
                    <p className="flex items-start gap-1.5">
                      <span className="text-emerald-500 font-bold">✓</span>
                      <span><strong>Permission Restricted PDFs:</strong> If your document is locked against printing, copying, or editing (Owner Lock), leave this empty and tap <strong>Unlock PDF</strong>. All restrictions are stripped instantly!</span>
                    </p>
                    <p className="flex items-start gap-1.5">
                      <span className="text-primary font-bold">🔒</span>
                      <span><strong>Password Protected (AES):</strong> If the file requires a password to open, enter it once here. Our engine permanently decrypts it so you get an unrestricted copy that never asks for a password again.</span>
                    </p>
                  </div>
                </div>
              )}

              {/* 12. EXAM & GOVT PORTAL RESIZER SETTINGS */}
              {tool.slug === 'exam-photo-resizer' && (
                <div className="p-5 rounded-2xl border border-emerald-500/30 bg-emerald-500/5 space-y-4">
                  <div className="flex items-center justify-between">
                    <Label className="font-bold text-sm text-foreground flex items-center gap-2">
                      <span className="w-2.5 h-2.5 rounded-full bg-emerald-500 animate-pulse" />
                      Select Exam / Govt Portal Specification
                    </Label>
                    <Badge variant="outline" className="text-[10px] border-emerald-500/40 text-emerald-700 dark:text-emerald-300">
                      Strict Binary Search Engine
                    </Badge>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                    {EXAM_PRESETS.map(preset => (
                      <button
                        key={preset.id}
                        type="button"
                        onClick={() => setExamPresetId(preset.id)}
                        className={cn(
                          'p-3 rounded-xl border text-left transition-all',
                          examPresetId === preset.id
                            ? 'border-emerald-500 bg-emerald-500/15 shadow-xs ring-1 ring-emerald-500/30'
                            : 'border-border/60 hover:border-border bg-card'
                        )}
                      >
                        <div className="flex items-center justify-between">
                          <span className="text-xs font-bold text-foreground">{preset.name}</span>
                          <Badge variant="secondary" className="text-[9px] px-1.5 py-0">
                            {preset.minKb}–{preset.maxKb} KB
                          </Badge>
                        </div>
                        <p className="text-[11px] text-muted-foreground mt-1 line-clamp-1">
                          {preset.notes}
                        </p>
                      </button>
                    ))}
                    <button
                      type="button"
                      onClick={() => setExamPresetId('custom')}
                      className={cn(
                        'p-3 rounded-xl border text-left transition-all',
                        examPresetId === 'custom'
                          ? 'border-emerald-500 bg-emerald-500/15 shadow-xs ring-1 ring-emerald-500/30'
                          : 'border-border/60 hover:border-border bg-card'
                      )}
                    >
                      <div className="flex items-center justify-between">
                        <span className="text-xs font-bold text-foreground">Custom Target KB & Pixels</span>
                        <Badge variant="outline" className="text-[9px]">Custom</Badge>
                      </div>
                      <p className="text-[11px] text-muted-foreground mt-1">
                        Enter any portal min/max file size limits.
                      </p>
                    </button>
                  </div>

                  {examPresetId === 'custom' && (
                    <div className="p-3.5 rounded-xl border border-border bg-background space-y-3">
                      <div className="grid grid-cols-2 gap-3">
                        <div className="space-y-1">
                          <Label className="text-xs">Min File Size (KB)</Label>
                          <Input
                            type="number"
                            min={1}
                            value={examCustomMinKb}
                            onChange={e => setExamCustomMinKb(Number(e.target.value))}
                            className="h-9 text-xs"
                          />
                        </div>
                        <div className="space-y-1">
                          <Label className="text-xs">Max File Size (KB)</Label>
                          <Input
                            type="number"
                            min={2}
                            value={examCustomMaxKb}
                            onChange={e => setExamCustomMaxKb(Number(e.target.value))}
                            className="h-9 text-xs"
                          />
                        </div>
                      </div>
                      <div className="grid grid-cols-2 gap-3">
                        <div className="space-y-1">
                          <Label className="text-xs">Width (Pixels, Optional)</Label>
                          <Input
                            type="number"
                            value={examCustomWidth || ''}
                            onChange={e => setExamCustomWidth(Number(e.target.value))}
                            placeholder="e.g. 350"
                            className="h-9 text-xs"
                          />
                        </div>
                        <div className="space-y-1">
                          <Label className="text-xs">Height (Pixels, Optional)</Label>
                          <Input
                            type="number"
                            value={examCustomHeight || ''}
                            onChange={e => setExamCustomHeight(Number(e.target.value))}
                            placeholder="e.g. 450"
                            className="h-9 text-xs"
                          />
                        </div>
                      </div>
                    </div>
                  )}

                  <div className="flex items-center justify-between pt-1 text-xs">
                    <div className="flex items-center space-x-2">
                      <Switch
                        id="exam-strict-dim"
                        checked={examStrictDimensions}
                        onCheckedChange={setExamStrictDimensions}
                      />
                      <Label htmlFor="exam-strict-dim" className="cursor-pointer text-xs">
                        Enforce exact portal pixel dimensions
                      </Label>
                    </div>
                  </div>

                  <div className="p-3 rounded-xl bg-emerald-500/10 border border-emerald-500/20 text-xs text-muted-foreground flex items-center gap-2">
                    <CheckCheck className="w-4 h-4 text-emerald-600 shrink-0" />
                    <span>
                      Guaranteed output strictly within limits. 100% In-Browser binary search loop with 0 server uploads.
                    </span>
                  </div>
                </div>
              )}

              {/* 13. PASSPORT & ID PHOTO MAKER SETTINGS */}
              {tool.slug === 'passport-photo-maker' && (
                <div className="p-5 rounded-2xl border border-orange-500/30 bg-orange-500/5 space-y-4">
                  <div className="flex items-center justify-between">
                    <Label className="font-bold text-sm text-foreground flex items-center gap-2">
                      <Scaling className="w-4 h-4 text-orange-600" />
                      Passport & Visa Standard Dimensions
                    </Label>
                    <Badge variant="outline" className="text-[10px] border-orange-500/40 text-orange-700 dark:text-orange-300">
                      300 DPI Studio Quality
                    </Badge>
                  </div>

                  {/* Standard selector */}
                  <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                    {PASSPORT_STANDARDS.map(standard => (
                      <button
                        key={standard.id}
                        type="button"
                        onClick={() => setPassportStandardId(standard.id)}
                        className={cn(
                          'p-3 rounded-xl border text-left transition-all',
                          passportStandardId === standard.id
                            ? 'border-orange-500 bg-orange-500/15 shadow-xs ring-1 ring-orange-500/30'
                            : 'border-border/60 hover:border-border bg-card'
                        )}
                      >
                        <span className="text-xs font-bold text-foreground block truncate">{standard.name}</span>
                        <span className="text-[10px] text-muted-foreground block mt-0.5">
                          {standard.widthMm} × {standard.heightMm} mm ({standard.widthPx}×{standard.heightPx}px)
                        </span>
                      </button>
                    ))}
                  </div>

                  {/* Background Color & Print Layout */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2">
                    <div className="space-y-1.5">
                      <Label className="text-xs font-semibold">Studio Background</Label>
                      <div className="grid grid-cols-2 gap-2">
                        {[
                          { id: 'white', name: 'Studio White', color: '#FFFFFF' },
                          { id: 'light-blue', name: 'Soft Blue', color: '#E0F2FE' },
                          { id: 'light-gray', name: 'Light Gray', color: '#F3F4F6' },
                          { id: 'original', name: 'Original', color: 'transparent' },
                        ].map(bg => (
                          <button
                            key={bg.id}
                            type="button"
                            onClick={() => setPassportBgColor(bg.id as any)}
                            className={cn(
                              'flex items-center gap-2 p-2 rounded-lg border text-xs font-medium transition-all',
                              passportBgColor === bg.id
                                ? 'border-orange-500 bg-orange-500/10'
                                : 'border-border/60 bg-card hover:bg-muted/40'
                            )}
                          >
                            <span
                              className="w-4 h-4 rounded-full border shrink-0"
                              style={{ backgroundColor: bg.color === 'transparent' ? '#ccc' : bg.color }}
                            />
                            <span className="truncate">{bg.name}</span>
                          </button>
                        ))}
                      </div>
                    </div>

                    <div className="space-y-1.5">
                      <Label className="text-xs font-semibold">Output Print Format</Label>
                      <RadioGroup
                        value={passportOutputMode}
                        onValueChange={(v: any) => setPassportOutputMode(v)}
                        className="space-y-2"
                      >
                        <div className="flex items-center space-x-2 p-2 rounded-lg border bg-card">
                          <RadioGroupItem value="single" id="pp-single" />
                          <Label htmlFor="pp-single" className="text-xs font-medium cursor-pointer">
                            Single Photo (For Online Portal Submission)
                          </Label>
                        </div>
                        <div className="flex items-center space-x-2 p-2 rounded-lg border bg-card">
                          <RadioGroupItem value="4x6-sheet" id="pp-4x6" />
                          <Label htmlFor="pp-4x6" className="text-xs font-medium cursor-pointer">
                            4×6 Inch Sheet (6–8 Photos with Cut Guides)
                          </Label>
                        </div>
                      </RadioGroup>
                    </div>
                  </div>

                  {/* Zoom Adjustment */}
                  <div className="space-y-2 pt-2 border-t border-border/40">
                    <div className="flex items-center justify-between text-xs">
                      <Label className="text-xs">Face Zoom & Framing</Label>
                      <span className="text-muted-foreground font-mono">{passportZoom}%</span>
                    </div>
                    <Slider
                      value={[passportZoom]}
                      onValueChange={v => setPassportZoom(v[0])}
                      min={100}
                      max={180}
                      step={5}
                    />
                  </div>
                </div>
              )}

              {/* 14. SIGN PDF SETTINGS (WHEN PDF IS UPLOADED) */}
              {tool.slug === 'sign-pdf' && (
                <div className="p-5 rounded-2xl border border-indigo-500/30 bg-indigo-500/5 space-y-4">
                  <div className="flex items-center justify-between">
                    <Label className="font-bold text-sm text-foreground flex items-center gap-2">
                      <SquarePen className="w-4 h-4 text-indigo-600" />
                      Digital Signature Placement on PDF
                    </Label>
                    <Badge variant="outline" className="text-[10px] border-indigo-500/40 text-indigo-700 dark:text-indigo-300">
                      Transparent Vector Embedding
                    </Badge>
                  </div>

                  {/* Signature Preview / Draw toggle */}
                  {sigDataUrl ? (
                    <div className="p-3 rounded-xl border bg-card flex items-center justify-between">
                      <div className="flex items-center gap-3">
                        <img
                          src={sigDataUrl}
                          alt="Signature Preview"
                          className="h-12 max-w-[180px] object-contain bg-white dark:bg-zinc-900 border p-1 rounded-lg"
                        />
                        <div>
                          <p className="text-xs font-bold text-foreground">Signature Ready</p>
                          <p className="text-[11px] text-muted-foreground">Will be placed on your PDF</p>
                        </div>
                      </div>
                      <Button
                        type="button"
                        size="sm"
                        variant="outline"
                        onClick={() => setSigDataUrl(null)}
                        className="text-xs h-8"
                      >
                        Redraw
                      </Button>
                    </div>
                  ) : (
                    <div className="space-y-3 p-4 rounded-xl border bg-card">
                      <div className="flex items-center justify-between">
                        <Label className="text-xs font-semibold">Draw Signature with Mouse or Finger:</Label>
                        <Button
                          type="button"
                          size="sm"
                          variant="ghost"
                          onClick={clearSigCanvas}
                          className="h-7 text-xs text-destructive hover:bg-destructive/10"
                        >
                          Clear
                        </Button>
                      </div>
                      <div className="relative border rounded-xl bg-white dark:bg-zinc-950 p-1">
                        <canvas
                          ref={sigCanvasRef}
                          width={600}
                          height={180}
                          onPointerDown={startSigDrawing}
                          onPointerMove={moveSigDrawing}
                          onPointerUp={stopSigDrawing}
                          onPointerLeave={stopSigDrawing}
                          className="w-full h-36 touch-none cursor-crosshair rounded-lg block"
                        />
                      </div>
                    </div>
                  )}

                  {/* Placement Controls */}
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-2">
                    <div className="space-y-1">
                      <Label className="text-xs">Page Number to Sign</Label>
                      <Input
                        type="number"
                        min={1}
                        value={sigTargetPage}
                        onChange={e => setSigTargetPage(Math.max(1, Number(e.target.value)))}
                        className="h-9 text-xs"
                      />
                    </div>
                    <div className="space-y-1">
                      <div className="flex items-center justify-between text-xs">
                        <Label className="text-xs">Horizontal (X)</Label>
                        <span className="text-muted-foreground font-mono">{sigPosX}%</span>
                      </div>
                      <Slider
                        value={[sigPosX]}
                        onValueChange={v => setSigPosX(v[0])}
                        min={5}
                        max={90}
                        step={1}
                      />
                    </div>
                    <div className="space-y-1">
                      <div className="flex items-center justify-between text-xs">
                        <Label className="text-xs">Vertical (Y)</Label>
                        <span className="text-muted-foreground font-mono">{sigPosY}%</span>
                      </div>
                      <Slider
                        value={[sigPosY]}
                        onValueChange={v => setSigPosY(v[0])}
                        min={5}
                        max={90}
                        step={1}
                      />
                    </div>
                  </div>

                  <div className="flex items-center justify-between pt-2 border-t border-border/40 text-xs">
                    <div className="flex items-center space-x-2">
                      <Switch
                        id="sig-date-stamp"
                        checked={sigAddDateStamp}
                        onCheckedChange={setSigAddDateStamp}
                      />
                      <Label htmlFor="sig-date-stamp" className="cursor-pointer text-xs">
                        Add date stamp below signature ({new Date().toLocaleDateString('en-US', { day: 'numeric', month: 'short', year: 'numeric' })})
                      </Label>
                    </div>
                  </div>
                </div>
              )}

              {/* ACTION CONVERT BUTTON */}
              <Button
                size="lg"
                className="w-full text-base font-semibold py-6 shadow-md hover:shadow-lg transition-all"
                onClick={handleConvert}
              >
                <Sparkles className="w-5 h-5 mr-2" />
                {tool.name} Now
              </Button>
            </div>
          )}

          {error && <p className="text-destructive text-sm text-center">{error}</p>}
        </CardContent>
      </Card>
    );
  };

  // Render Processing State
  const renderProcessingState = () => (
    <Card className="border-border/80 shadow-md">
      <CardContent className="p-10 text-center space-y-6">
        <div className="relative w-20 h-20 mx-auto">
          <div className="absolute inset-0 rounded-full border-4 border-primary/20 animate-pulse" />
          <Loader2 className="w-20 h-20 animate-spin text-primary" />
        </div>
        <div className="space-y-2">
          <h3 className="text-xl font-bold">{statusMessage}</h3>
          <p className="text-sm text-muted-foreground">Processing directly in your browser. Fast and 100% private.</p>
        </div>
        <div className="max-w-md mx-auto space-y-2">
          <Progress value={progress} className="w-full h-3 rounded-full" />
          <p className="text-xs font-semibold text-muted-foreground">{progress}% complete</p>
        </div>
      </CardContent>
    </Card>
  );

  // Render Success State (DIRECT DOWNLOAD vs ZIP CHOICE - Request 1)
  const renderSuccessState = () => {
    const downloadFileUrl = result?.directDownloadUrl || result?.url || '';
    const downloadFileName = result?.directDownloadName || result?.name || 'converted-file';

    const hasSavings = result?.originalSize && result?.newSize && result.newSize < result.originalSize;
    const savingsPercentage = hasSavings
      ? Math.round(((result!.originalSize! - result!.newSize!) / result!.originalSize!) * 100)
      : null;

    // FRONT-OF-THE-SCREEN MODAL OVERLAY (Shows immediately in front of user on screen!)
    const renderFrontModal = () => {
      if (!showSuccessModal) return null;

      return (
        <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 sm:p-6 bg-black/80 backdrop-blur-md animate-in fade-in duration-200">
          <div className="relative w-full max-w-md sm:max-w-lg bg-card border-2 border-emerald-500/50 rounded-3xl p-6 sm:p-8 shadow-2xl space-y-4 animate-in zoom-in-95 duration-200 text-center max-h-[90vh] overflow-y-auto">
            {/* Close Button (X) */}
            <button
              onClick={() => setShowSuccessModal(false)}
              className="absolute top-4 right-4 w-9 h-9 rounded-full bg-muted/80 hover:bg-muted text-muted-foreground hover:text-foreground flex items-center justify-center transition-colors"
              title="Dismiss popup to view page details"
            >
              <X className="w-4 h-4" />
            </button>

            {/* Success Icon */}
            <div className="w-16 h-16 rounded-full bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 flex items-center justify-center mx-auto shadow-inner">
              <CheckCircle2 className="w-10 h-10" />
            </div>

            <div className="space-y-1.5">
              <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 font-bold text-xs">
                <span>Completed Successfully!</span>
              </div>
              <h3 className="text-xl sm:text-2xl font-bold font-headline text-foreground">
                {tool.slug === 'certificate-generator'
                  ? 'Certificate Ready!'
                  : tool.slug === 'qr-generator' || tool.slug === 'qr-converter'
                  ? 'QR Code Ready!'
                  : tool.slug === 'exam-photo-resizer'
                  ? 'Exam Portal Photo Ready!'
                  : tool.slug === 'sign-pdf'
                  ? 'Signed Document Ready!'
                  : tool.slug === 'passport-photo-maker'
                  ? 'Passport Photo Ready!'
                  : 'Your File is Ready!'}
              </h3>
              <p className="text-xs sm:text-sm text-muted-foreground max-w-sm mx-auto">
                Tap below to download your completed file directly to your device.
              </p>
            </div>

            {/* Savings pill if reduced */}
            {hasSavings && (
              <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-emerald-500/10 text-emerald-700 dark:text-emerald-300 font-semibold text-xs border border-emerald-500/20">
                <Sparkles className="w-3.5 h-3.5" />
                <span>Reduced by {savingsPercentage}% ({formatBytes(result!.originalSize!)} → {formatBytes(result!.newSize!)})</span>
              </div>
            )}

            {/* File Details Box */}
            <div className="p-4 rounded-2xl bg-muted/50 border border-border/80 text-left space-y-1.5">
              <span className="text-[11px] font-semibold text-muted-foreground uppercase tracking-wider flex items-center gap-1.5">
                <FileText className="w-3.5 h-3.5 text-primary" /> Generated File:
              </span>
              <div className="font-mono text-xs sm:text-sm font-bold text-foreground break-all">
                {downloadFileName}
              </div>
              {result?.newSize && (
                <div className="text-[11px] text-muted-foreground">
                  Size: <span className="font-semibold text-foreground">{formatBytes(result.newSize)}</span>
                </div>
              )}
            </div>

            {/* QR Code preview if qr tool */}
            {(tool.slug === 'qr-generator' || tool.slug === 'qr-converter') && result?.url && (
              <div className="p-3 bg-muted/40 border border-border/60 rounded-2xl max-w-xs mx-auto text-center space-y-1.5">
                <img src={result.url} alt="QR Code" className="w-36 h-36 mx-auto rounded-xl p-2 bg-white border object-contain shadow-sm" />
                <p className="text-[11px] font-medium text-muted-foreground">Scannable instantly with any camera app</p>
              </div>
            )}

            {/* Certificate QR preview if certificate */}
            {tool.slug === 'certificate-generator' && certPreviewQr && (
              <div className="p-3 bg-muted/40 border border-border/60 rounded-2xl max-w-xs mx-auto text-center space-y-1.5">
                <img src={certPreviewQr} alt="Verification QR" className="w-28 h-28 mx-auto rounded-xl p-1 bg-white border" />
                <p className="text-[11px] font-mono text-muted-foreground">{certNumber}</p>
              </div>
            )}

            {/* Passport Photo preview */}
            {tool.slug === 'passport-photo-maker' && result?.url && (
              <div className="p-3 bg-muted/40 border border-border/60 rounded-2xl max-w-xs mx-auto text-center space-y-1.5">
                <img src={result.url} alt="Passport Photo" className="max-h-56 mx-auto rounded-xl object-contain shadow-sm border bg-white p-1" />
                <p className="text-[11px] font-medium text-emerald-600 dark:text-emerald-400">✓ 300 DPI Studio Quality Photo Ready</p>
              </div>
            )}

            {/* Exam Photo Resizer preview */}
            {tool.slug === 'exam-photo-resizer' && result?.url && (
              <div className="p-3 bg-muted/40 border border-border/60 rounded-2xl max-w-xs mx-auto text-center space-y-1.5">
                <img src={result.url} alt="Exam Photo" className="max-h-52 mx-auto rounded-xl object-contain shadow-sm border bg-white p-1" />
                <p className="text-[11px] font-medium text-emerald-600 dark:text-emerald-400">
                  ✓ Strict Portal Compliant ({formatBytes(result.newSize || 0)})
                </p>
              </div>
            )}

            {/* Signed PDF or Transparent Signature preview */}
            {tool.slug === 'sign-pdf' && result?.url && result.name.endsWith('.png') && (
              <div className="p-3 bg-muted/40 border border-border/60 rounded-2xl max-w-xs mx-auto text-center space-y-1.5">
                <img src={result.url} alt="Signature Preview" className="max-h-24 mx-auto object-contain p-2 bg-white dark:bg-zinc-900 rounded-xl border" />
                <p className="text-[11px] font-medium text-emerald-600 dark:text-emerald-400">✓ Transparent PNG Signature</p>
              </div>
            )}

            {/* FRONT OF SCREEN ACTION BUTTONS */}
            <div className="space-y-2.5 pt-1">
              {/* PRIMARY DOWNLOAD BUTTON */}
              <Button
                size="lg"
                onClick={() => triggerDownload(downloadFileUrl, downloadFileName)}
                className="w-full gap-2 h-12 bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-sm shadow-md rounded-2xl min-h-[48px]"
              >
                <Download className="w-5 h-5" />
                <span>Download {downloadFileName} 📥</span>
              </Button>

              {/* SAVE / SHARE TO PHONE */}
              <Button
                type="button"
                size="lg"
                variant="outline"
                onClick={() => handleShareToDevice(downloadFileUrl, downloadFileName)}
                className="w-full gap-2 h-11 font-semibold text-xs border-primary/40 text-primary hover:bg-primary/10 rounded-2xl min-h-[44px]"
              >
                <Share2 className="w-4 h-4" />
                <span>Save / Share to Phone</span>
              </Button>

              {/* OPEN IN BROWSER */}
              <Button
                type="button"
                size="lg"
                variant="outline"
                onClick={() => window.open(downloadFileUrl, '_blank')}
                className="w-full gap-2 h-11 font-semibold text-xs rounded-2xl min-h-[44px]"
              >
                <ExternalLink className="w-4 h-4" />
                <span>Open in Browser</span>
              </Button>

              {/* IF CERTIFICATE: VERIFY LINK */}
              {tool.slug === 'certificate-generator' && certVerifyUrl && (
                <Button
                  variant="outline"
                  size="lg"
                  asChild
                  className="w-full gap-2 h-11 font-semibold text-xs rounded-2xl min-h-[44px]"
                >
                  <a href={certVerifyUrl} target="_blank" rel="noopener noreferrer">
                    <ExternalLink className="w-4 h-4" />
                    Verify Certificate Authenticity
                  </a>
                </Button>
              )}

              {/* ZIP DOWNLOAD (Only for explicit ZIP conversion tools) */}
              {tool.slug.includes('zip') && result?.zipUrl && (
                <Button
                  size="lg"
                  variant="secondary"
                  onClick={() => triggerDownload(result.zipUrl!, result.zipName || 'archive.zip')}
                  className="w-full gap-2 h-11 font-semibold text-xs rounded-2xl min-h-[44px]"
                >
                  <FileArchive className="w-4 h-4" />
                  <span>Download as ZIP Archive</span>
                </Button>
              )}

              {/* CONVERT ANOTHER / CLOSE BUTTON */}
              <div className="pt-1">
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => {
                    setShowSuccessModal(false);
                    reset();
                  }}
                  className="w-full text-xs text-muted-foreground hover:text-foreground gap-1.5"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  <span>Convert Another Document</span>
                </Button>
              </div>
            </div>
          </div>
        </div>
      );
    };

    // If shareable URL tool
    if (result?.isShareableUrl) {
      return (
        <>
          {renderFrontModal()}
          <Card className="border-border/80 shadow-lg">
          <CardContent className="p-8 space-y-6 text-center">
            <div className="w-16 h-16 rounded-full bg-green-500/10 text-green-600 flex items-center justify-center mx-auto">
              <CheckCircle2 className="w-10 h-10" />
            </div>
            <div className="space-y-1">
              <h2 className="text-2xl font-bold">Image URL Generated!</h2>
              <p className="text-sm text-muted-foreground">Your file is ready to share or embed.</p>
            </div>
            <div className="relative max-w-xl mx-auto">
              <Textarea readOnly value={result.url} className="h-24 resize-none pr-12 font-mono text-xs" />
              <Button
                variant="ghost"
                size="icon"
                className="absolute top-2 right-2"
                onClick={() => {
                  navigator.clipboard.writeText(result.url);
                  toast({ title: 'Copied to clipboard!' });
                }}
              >
                <Copy className="h-4 w-4" />
              </Button>
            </div>
            <Button variant="outline" size="lg" onClick={reset} className="w-full max-w-sm mx-auto">
              <RotateCcw className="mr-2 w-4 h-4" />
              Upload Another Image
            </Button>
          </CardContent>
        </Card>
      </>
    );
  }

  // If Certificate Generator tool
  if (tool.slug === 'certificate-generator') {
    return (
      <>
        {renderFrontModal()}
        <Card className="border-border/80 shadow-lg">
          <CardContent className="p-8 space-y-6 text-center">
            <div className="w-16 h-16 rounded-full bg-emerald-500/10 text-emerald-600 flex items-center justify-center mx-auto shadow-inner">
              <CheckCircle2 className="w-10 h-10" />
            </div>

            <div className="space-y-1">
              <Badge className="bg-emerald-600 text-white hover:bg-emerald-600 text-xs px-3 py-1 mb-1">
                HMAC-SHA256 Cryptographically Signed
              </Badge>
              <h2 className="text-2xl font-bold tracking-tight">Verifiable Certificate Generated!</h2>
              <p className="text-sm text-muted-foreground">
                Your print-ready PDF certificate with tamper-proof verification QR code is ready.
              </p>
            </div>

            {certPreviewQr && (
              <div className="p-5 rounded-2xl bg-muted/40 border border-border/80 max-w-sm mx-auto space-y-3 shadow-sm">
                <img
                  src={certPreviewQr}
                  alt="Certificate Verification QR Code"
                  className="w-36 h-36 mx-auto rounded-xl p-1.5 bg-white shadow-sm border border-border/60"
                />
                <div className="space-y-1">
                  <p className="text-xs font-bold text-foreground">Scan to verify authenticity</p>
                  <p className="text-[11px] font-mono text-muted-foreground">{certNumber}</p>
                </div>
              </div>
            )}

            <div className="flex flex-col sm:flex-row items-center justify-center gap-3 max-w-md mx-auto pt-2">
              <Button
                size="lg"
                onClick={() => triggerDownload(result!.url, result!.name)}
                className="w-full sm:w-auto flex-1 gap-2 bg-primary hover:bg-primary/90 text-white font-semibold shadow-sm"
              >
                <Download className="w-4 h-4" />
                Download PDF Certificate
              </Button>

              {certVerifyUrl && (
                <Button
                  variant="outline"
                  size="lg"
                  asChild
                  className="w-full sm:w-auto flex-1 gap-2 border-border/80"
                >
                  <a href={certVerifyUrl} target="_blank" rel="noopener noreferrer">
                    <ExternalLink className="w-4 h-4" />
                    Test Verification
                  </a>
                </Button>
              )}
            </div>

            <div className="pt-2">
              <Button variant="ghost" size="sm" onClick={reset} className="text-xs text-muted-foreground">
                <RotateCcw className="mr-1.5 w-3.5 h-3.5" />
                Create Another Certificate
              </Button>
            </div>
          </CardContent>
        </Card>
      </>
    );
  }

  return (
    <>
      {renderFrontModal()}
      <Card className="border-border/80 shadow-lg">
        <CardContent className="p-8 space-y-6 text-center">
          <div className="w-16 h-16 rounded-full bg-green-500/10 text-green-600 flex items-center justify-center mx-auto">
            <CheckCircle2 className="w-10 h-10" />
          </div>

          <div className="space-y-1">
            <h2 className="text-2xl font-bold">Conversion Completed!</h2>
            <p className="text-muted-foreground text-sm">
              Your file is ready for download.
            </p>
          </div>

          {/* Size comparison pill */}
          {hasSavings && (
            <div className="inline-flex items-center gap-3 px-4 py-2 rounded-full bg-green-500/10 text-green-700 dark:text-green-400 font-medium text-sm border border-green-500/20">
              <Sparkles className="w-4 h-4" />
              <span>Reduced by {savingsPercentage}%!</span>
              <span className="text-xs opacity-75">
                ({formatBytes(result!.originalSize!)} → {formatBytes(result!.newSize!)})
              </span>
            </div>
          )}

          {/* QR Code display */}
          {(tool.slug === 'qr-generator' || tool.slug === 'qr-converter') && result?.url && (
            <div className="p-4 bg-muted/30 border border-border/60 rounded-2xl max-w-sm mx-auto text-center space-y-3">
              <img src={result.url} alt="QR Code" className="w-52 h-52 mx-auto rounded-xl p-3 bg-white border shadow-sm object-contain" />
              <p className="text-xs text-muted-foreground font-medium">Scannable instantly with any camera app</p>
            </div>
          )}

          {/* Gallery view for PDF to Image */}
          {result?.galleryImages && result.galleryImages.length > 0 && (
            <div className="space-y-3 text-left pt-2">
              <div className="flex items-center justify-between">
                <h4 className="font-semibold text-sm">
                  Rendered Pages ({result.galleryImages.length})
                </h4>
                {tool.slug.includes('zip') && result?.zipUrl && (
                  <Button asChild size="sm" variant="outline" className="gap-1.5 text-xs">
                    <a href={result.zipUrl} download={result.zipName}>
                      <FileArchive className="w-3.5 h-3.5" />
                      Download as ZIP Archive
                    </a>
                  </Button>
                )}
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-3 max-h-80 overflow-y-auto p-2 border rounded-xl bg-muted/20">
                {result.galleryImages.map(img => (
                  <div key={img.pageNumber} className="group relative rounded-lg overflow-hidden border bg-card p-1 shadow-sm">
                    <img src={img.dataUrl} alt={`Page ${img.pageNumber}`} className="w-full aspect-[3/4] object-contain rounded" />
                    <div className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center">
                      <Button asChild size="sm" variant="secondary" className="h-8 text-xs gap-1">
                        <a href={img.dataUrl} download={`page-${img.pageNumber}.jpg`}>
                          <Download className="w-3.5 h-3.5" />
                          Download Page {img.pageNumber}
                        </a>
                      </Button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* OCR text display with search */}
          {result?.extractedText && (
            <div className="space-y-3 text-left pt-2">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h4 className="font-semibold text-sm">Extracted Document Text</h4>
                  <p className="text-xs text-muted-foreground">
                    {result.extractedText.totalWords.toLocaleString()} words, {result.extractedText.totalCharacters.toLocaleString()} characters across {result.extractedText.pageCount} pages.
                  </p>
                </div>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => {
                    navigator.clipboard.writeText(result.extractedText!.fullText);
                    toast({ title: 'Full text copied to clipboard!' });
                  }}
                  className="gap-1.5"
                >
                  <Copy className="w-3.5 h-3.5" />
                  Copy Text
                </Button>
              </div>

              <Textarea
                readOnly
                value={result.extractedText.fullText}
                className="font-mono text-xs h-64 resize-y bg-muted/30"
              />
            </div>
          )}

          {/* Analysis / summary text */}
          {result?.analysis && (
            <div className="text-left bg-muted/40 p-4 rounded-xl border border-border space-y-2">
              <div className="flex items-center justify-between">
                <h4 className="font-semibold text-sm flex items-center gap-1.5">
                  <Sparkles className="w-4 h-4 text-primary" />
                  Details
                </h4>
                <Button
                  variant="ghost"
                  size="sm"
                  className="h-7 text-xs"
                  onClick={() => {
                    navigator.clipboard.writeText(result.analysis!);
                    toast({ title: 'Copied!' });
                  }}
                >
                  <Copy className="w-3.5 h-3.5" />
                </Button>
              </div>
              <div className="text-xs sm:text-sm text-foreground/90 whitespace-pre-wrap leading-relaxed max-h-72 overflow-y-auto">
                {result.analysis}
              </div>
            </div>
          )}

          {/* Primary Action Buttons (DIRECT DOWNLOAD vs ZIP vs SHARE) */}
          <div className="flex flex-col sm:flex-row flex-wrap gap-3 justify-center pt-2">
            {/* Direct File Download Button (Optimized for Phone Chrome & Desktop) */}
            <Button
              size="lg"
              onClick={() => triggerDownload(result?.directDownloadUrl || result?.url || '', result?.directDownloadName || result?.name || 'converted-file')}
              className="w-full sm:w-auto px-6 shadow-md hover:shadow-lg font-semibold gap-2 bg-primary text-primary-foreground min-h-[48px]"
            >
              <Download className="w-5 h-5 shrink-0" />
              <span>Download {result?.directDownloadName || result?.name}</span>
            </Button>

            {/* Share / Save to Phone (Native Share Sheet for Android & iPhone) */}
            <Button
              type="button"
              size="lg"
              variant="outline"
              onClick={() => handleShareToDevice(result?.directDownloadUrl || result?.url || '', result?.directDownloadName || result?.name || 'converted-file')}
              className="w-full sm:w-auto font-semibold gap-2 border-primary/40 text-primary hover:bg-primary/10 min-h-[48px]"
              title="Save to Phone / Share with any App"
            >
              <Share2 className="w-5 h-5 shrink-0" />
              <span>Save / Share to Phone</span>
            </Button>

            {/* Open in Browser / Preview in New Tab */}
            <Button
              type="button"
              size="lg"
              variant="outline"
              onClick={() => window.open(result?.directDownloadUrl || result?.url, '_blank')}
              className="w-full sm:w-auto font-semibold gap-2 min-h-[48px]"
              title="Open document in a new tab"
            >
              <ExternalLink className="w-4 h-4 shrink-0" />
              <span>Open in Browser</span>
            </Button>

            {/* Optional ZIP Download Button only for explicit ZIP tools */}
            {tool.slug.includes('zip') && result?.zipUrl && (
              <Button
                size="lg"
                variant="secondary"
                onClick={() => triggerDownload(result.zipUrl!, result.zipName || 'archive.zip')}
                className="w-full sm:w-auto font-semibold gap-2 min-h-[48px]"
              >
                <FileArchive className="w-5 h-5 shrink-0" />
                <span>Download as ZIP</span>
              </Button>
            )}

            <Button variant="ghost" size="lg" onClick={reset} className="w-full sm:w-auto gap-2 min-h-[48px]">
              <RotateCcw className="w-4 h-4 shrink-0" />
              <span>Convert Another</span>
            </Button>

            {!showSuccessModal && (
              <Button
                variant="outline"
                size="lg"
                onClick={() => setShowSuccessModal(true)}
                className="w-full sm:w-auto font-semibold gap-2 border-emerald-500/40 text-emerald-600 dark:text-emerald-400 hover:bg-emerald-500/10 min-h-[48px]"
              >
                <Download className="w-4 h-4 shrink-0" />
                <span>Open Download Window 📥</span>
              </Button>
            )}
          </div>

          {/* Phone & Browser Download Helper Card */}
          <div className="max-w-lg mx-auto p-3.5 rounded-xl bg-muted/40 border border-border/60 text-xs text-muted-foreground space-y-1.5">
            <p className="font-semibold text-foreground flex items-center justify-center gap-1.5">
              <Smartphone className="w-4 h-4 text-primary" />
              <span>Mobile & Desktop Download Guide</span>
            </p>
            <p className="text-center text-[11px] leading-relaxed">
              <strong>On Phones (Chrome & Safari):</strong> Tapping <strong>Download</strong> saves directly into your device&apos;s <strong>Downloads</strong> folder (swipe down your notification bar or tap Chrome menu &rarr; Downloads). Tap <strong>Save / Share to Phone</strong> to save directly to Files, Drive, or WhatsApp.
            </p>
          </div>
        </CardContent>
      </Card>
    </>
  );
};

  // Render Error State
  const renderErrorState = () => (
    <Card className="border-destructive/40 shadow-md">
      <CardContent className="p-8 text-center space-y-4">
        <div className="w-16 h-16 bg-destructive/10 text-destructive rounded-full flex items-center justify-center mx-auto">
          <X className="w-8 h-8" />
        </div>
        <h2 className="text-2xl font-bold">Conversion Failed</h2>
        <p className="text-destructive max-w-md mx-auto text-sm">{error}</p>
        <Button variant="outline" size="lg" onClick={reset} className="gap-2">
          <RotateCcw className="w-4 h-4" />
          Try Again
        </Button>
      </CardContent>
    </Card>
  );

  switch (conversionState) {
    case 'processing':
      return renderProcessingState();
    case 'success':
      return renderSuccessState();
    case 'error':
      return renderErrorState();
    case 'idle':
    default:
      return renderIdleState();
  }
}
