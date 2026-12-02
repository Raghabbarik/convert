import { PDFDocument, rgb, degrees, StandardFonts } from 'pdf-lib';

export interface PageThumbnail {
  pageNumber: number; // 1-based
  dataUrl: string;
  width: number;
  height: number;
  rotation: number; // degrees: 0, 90, 180, 270
}

export interface ExtractedTextResult {
  fullText: string;
  pages: { pageNumber: number; text: string; wordCount: number }[];
  totalWords: number;
  totalCharacters: number;
  pageCount: number;
}

let pdfjsLibInstance: any = null;

/**
 * Sanitize text strings for pdf-lib StandardFonts (Helvetica, Times, Courier)
 * Standard fonts use WinAnsiEncoding and crash on unencoded Unicode glyphs (e.g. •, —, curly quotes, emojis).
 */
export function sanitizeTextForPdf(text: string): string {
  if (!text) return '';
  return text
    .replace(/[“”]/g, '"')
    .replace(/[‘’]/g, "'")
    .replace(/[–—]/g, '-')
    .replace(/•/g, '*')
    .replace(/…/g, '...')
    .replace(/\r\n/g, '\n')
    .replace(/\r/g, '\n')
    .replace(/[^\x20-\x7E\xA0-\xFF\n\t]/g, ' ');
}

export async function getPdfJs() {
  if (typeof window === 'undefined') {
    throw new Error('PDF.js can only be loaded in browser environment');
  }
  if (!pdfjsLibInstance) {
    const pdfjs = await import('pdfjs-dist');
    if (!pdfjs.GlobalWorkerOptions.workerSrc) {
      pdfjs.GlobalWorkerOptions.workerSrc = '/pdfjs/pdf.worker.min.mjs';
    }
    pdfjsLibInstance = pdfjs;
  }
  return pdfjsLibInstance;
}

/**
 * Load PDF file with PDF.js
 */
export async function loadPdfJsDocument(fileOrBytes: File | ArrayBuffer | Uint8Array, password?: string) {
  const pdfjs = await getPdfJs();
  const data = fileOrBytes instanceof File ? await fileOrBytes.arrayBuffer() : fileOrBytes;
  const loadingTask = pdfjs.getDocument({
    data,
    password: password || undefined,
    cMapUrl: '/pdfjs/cmaps/',
    cMapPacked: true,
  });
  return await loadingTask.promise;
}

/**
 * Render single page to canvas and get dataUrl
 */
export async function renderPdfPageToDataUrl(
  pdfJsDoc: any,
  pageNumber: number,
  scale = 1.0,
  format: 'image/jpeg' | 'image/png' | 'image/webp' = 'image/jpeg',
  quality = 0.85
): Promise<{ dataUrl: string; width: number; height: number }> {
  const page = await pdfJsDoc.getPage(pageNumber);
  const viewport = page.getViewport({ scale });
  
  const canvas = document.createElement('canvas');
  canvas.width = Math.floor(viewport.width);
  canvas.height = Math.floor(viewport.height);
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Could not get canvas 2d context');

  // Fill with white background for JPEG rendering
  if (format === 'image/jpeg') {
    ctx.fillStyle = '#FFFFFF';
    ctx.fillRect(0, 0, canvas.width, canvas.height);
  }

  await page.render({
    canvasContext: ctx,
    viewport,
  }).promise;

  const dataUrl = canvas.toDataURL(format, quality);
  return {
    dataUrl,
    width: canvas.width,
    height: canvas.height,
  };
}

/**
 * Render all pages as thumbnails for visual reordering/splitting
 */
export async function renderAllThumbnails(
  file: File,
  maxThumbWidth = 320,
  onProgress?: (loaded: number, total: number) => void
): Promise<PageThumbnail[]> {
  const pdfJsDoc = await loadPdfJsDocument(file);
  const total = pdfJsDoc.numPages;
  const thumbnails: PageThumbnail[] = [];

  for (let i = 1; i <= total; i++) {
    const page = await pdfJsDoc.getPage(i);
    const unscaledViewport = page.getViewport({ scale: 1.0 });
    const scale = Math.min(maxThumbWidth / unscaledViewport.width, 1.2);
    
    const { dataUrl, width, height } = await renderPdfPageToDataUrl(
      pdfJsDoc,
      i,
      scale,
      'image/jpeg',
      0.8
    );

    thumbnails.push({
      pageNumber: i,
      dataUrl,
      width,
      height,
      rotation: 0,
    });

    if (onProgress) {
      onProgress(i, total);
    }
  }

  return thumbnails;
}

/**
 * Extract all text from PDF
 */
export async function extractTextFromPdf(
  file: File,
  onProgress?: (current: number, total: number) => void
): Promise<ExtractedTextResult> {
  const pdfJsDoc = await loadPdfJsDocument(file);
  const total = pdfJsDoc.numPages;
  const pages: { pageNumber: number; text: string; wordCount: number }[] = [];
  let fullText = '';

  for (let i = 1; i <= total; i++) {
    const page = await pdfJsDoc.getPage(i);
    const textContent = await page.getTextContent();
    const pageStrings = textContent.items
      .map((item: any) => ('str' in item ? item.str : ''))
      .filter((s: string) => s.trim().length > 0);
    
    const pageText = pageStrings.join(' ');
    const words = pageText.trim().split(/\s+/).filter(Boolean);
    
    pages.push({
      pageNumber: i,
      text: pageText,
      wordCount: words.length,
    });

    fullText += (i > 1 ? '\n\n' : '') + `--- Page ${i} ---\n` + pageText;

    if (onProgress) {
      onProgress(i, total);
    }
  }

  const allWords = fullText.trim().split(/\s+/).filter(Boolean);

  return {
    fullText,
    pages,
    totalWords: allWords.length,
    totalCharacters: fullText.length,
    pageCount: total,
  };
}

/**
 * Merge multiple PDFs in provided order
 */
export async function mergePdfFiles(
  files: File[],
  onProgress?: (progressPct: number) => void
): Promise<Uint8Array> {
  const mergedPdf = await PDFDocument.create();
  const totalFiles = files.length;

  for (let i = 0; i < totalFiles; i++) {
    const file = files[i];
    const bytes = await file.arrayBuffer();
    const pdf = await PDFDocument.load(bytes, { ignoreEncryption: true });
    const copiedPages = await mergedPdf.copyPages(pdf, pdf.getPageIndices());
    copiedPages.forEach((page) => mergedPdf.addPage(page));
    
    if (onProgress) {
      onProgress(Math.round(((i + 1) / totalFiles) * 90));
    }
  }

  const savedBytes = await mergedPdf.save({ useObjectStreams: true });
  if (onProgress) onProgress(100);
  return savedBytes;
}

/**
 * Split PDF: Extract specific 0-based page indices
 */
export async function extractPdfPages(
  file: File,
  pageIndicesToKeep: number[],
  onProgress?: (pct: number) => void
): Promise<Uint8Array> {
  const bytes = await file.arrayBuffer();
  const srcPdf = await PDFDocument.load(bytes, { ignoreEncryption: true });
  const totalPages = srcPdf.getPageCount();

  const validIndices = pageIndicesToKeep.filter(i => i >= 0 && i < totalPages);
  if (validIndices.length === 0) {
    throw new Error('No valid pages selected for extraction.');
  }

  const newPdf = await PDFDocument.create();
  const copiedPages = await newPdf.copyPages(srcPdf, validIndices);
  copiedPages.forEach(page => newPdf.addPage(page));

  if (onProgress) onProgress(90);
  const result = await newPdf.save({ useObjectStreams: true });
  if (onProgress) onProgress(100);
  return result;
}

/**
 * Remove specified 0-based page indices
 */
export async function removePdfPages(
  file: File,
  pageIndicesToRemove: number[],
  onProgress?: (pct: number) => void
): Promise<Uint8Array> {
  const bytes = await file.arrayBuffer();
  const srcPdf = await PDFDocument.load(bytes, { ignoreEncryption: true });

  const removeSet = new Set(pageIndicesToRemove);
  const indicesToKeep = srcPdf.getPageIndices().filter(i => !removeSet.has(i));

  if (indicesToKeep.length === 0) {
    throw new Error('Cannot remove all pages from PDF. At least one page must remain.');
  }

  return extractPdfPages(file, indicesToKeep, onProgress);
}

/**
 * Organize PDF: reorder pages, apply custom rotations per page
 */
export async function organizePdfPages(
  file: File,
  pageOrder: { pageIndex: number; rotationDelta: number }[],
  onProgress?: (pct: number) => void
): Promise<Uint8Array> {
  const bytes = await file.arrayBuffer();
  const srcPdf = await PDFDocument.load(bytes, { ignoreEncryption: true });

  const newPdf = await PDFDocument.create();
  const indices = pageOrder.map(p => p.pageIndex);
  const copiedPages = await newPdf.copyPages(srcPdf, indices);

  copiedPages.forEach((page, i) => {
    const rotationDelta = pageOrder[i]?.rotationDelta || 0;
    if (rotationDelta !== 0) {
      const currentRotation = page.getRotation().angle;
      page.setRotation(degrees((currentRotation + rotationDelta + 360) % 360));
    }
    newPdf.addPage(page);
  });

  if (onProgress) onProgress(90);
  const result = await newPdf.save({ useObjectStreams: true });
  if (onProgress) onProgress(100);
  return result;
}

/**
 * Rotate PDF pages
 */
export async function rotatePdf(
  file: File,
  rotationAngle: number, // 90, 180, 270
  specificPageIndices?: number[],
  onProgress?: (pct: number) => void
): Promise<Uint8Array> {
  const bytes = await file.arrayBuffer();
  const pdfDoc = await PDFDocument.load(bytes, { ignoreEncryption: true });
  const pages = pdfDoc.getPages();
  const targetIndices = specificPageIndices && specificPageIndices.length > 0
    ? new Set(specificPageIndices)
    : null;

  pages.forEach((page, idx) => {
    if (!targetIndices || targetIndices.has(idx)) {
      const curr = page.getRotation().angle;
      page.setRotation(degrees((curr + rotationAngle + 360) % 360));
    }
  });

  if (onProgress) onProgress(90);
  const result = await pdfDoc.save({ useObjectStreams: true });
  if (onProgress) onProgress(100);
  return result;
}

export interface PageNumberConfig {
  position: 'bottom-center' | 'bottom-right' | 'bottom-left' | 'top-center' | 'top-right' | 'top-left';
  format: 'Page {n} of {total}' | '{n} / {total}' | 'Page {n}' | '{n}';
  fontSize?: number;
  startNumber?: number;
  excludeCoverPage?: boolean;
  margin?: number;
}

/**
 * Add Page Numbers to PDF
 */
export async function addPageNumbersToPdf(
  file: File,
  config: PageNumberConfig,
  onProgress?: (pct: number) => void
): Promise<Uint8Array> {
  const bytes = await file.arrayBuffer();
  const pdfDoc = await PDFDocument.load(bytes, { ignoreEncryption: true });
  const font = await pdfDoc.embedFont(StandardFonts.Helvetica);
  
  const pages = pdfDoc.getPages();
  const total = pages.length;
  const fontSize = config.fontSize || 10;
  const margin = config.margin || 25;
  const startNum = config.startNumber || 1;
  const startIndex = config.excludeCoverPage ? 1 : 0;

  for (let i = startIndex; i < total; i++) {
    const page = pages[i];
    const { width, height } = page.getSize();
    const currentNumber = startNum + (i - startIndex);

    let text = config.format
      .replace('{n}', String(currentNumber))
      .replace('{total}', String(total - (config.excludeCoverPage ? 1 : 0)));

    const textWidth = font.widthOfTextAtSize(text, fontSize);
    let x = 0;
    let y = 0;

    switch (config.position) {
      case 'bottom-center':
        x = (width - textWidth) / 2;
        y = margin;
        break;
      case 'bottom-left':
        x = margin;
        y = margin;
        break;
      case 'bottom-right':
        x = width - textWidth - margin;
        y = margin;
        break;
      case 'top-center':
        x = (width - textWidth) / 2;
        y = height - margin - fontSize;
        break;
      case 'top-left':
        x = margin;
        y = height - margin - fontSize;
        break;
      case 'top-right':
        x = width - textWidth - margin;
        y = height - margin - fontSize;
        break;
    }

    page.drawText(text, {
      x,
      y,
      size: fontSize,
      font,
      color: rgb(0.2, 0.2, 0.2),
    });
  }

  if (onProgress) onProgress(90);
  const result = await pdfDoc.save({ useObjectStreams: true });
  if (onProgress) onProgress(100);
  return result;
}

export interface WatermarkConfig {
  type: 'text' | 'image';
  text?: string;
  fontSize?: number;
  opacity?: number; // 0 to 100
  angle?: number; // degrees, e.g. -45
  color?: { r: number; g: number; b: number };
  position?: 'center' | 'top' | 'bottom' | 'tile' | 'top-left' | 'top-right' | 'bottom-left' | 'bottom-right';
  imageScale?: number; // 10 to 100
  imageFile?: File;
}

/**
 * Add Watermark (Text or Image) to PDF
 */
export async function addWatermarkToPdf(
  file: File,
  config: WatermarkConfig,
  onProgress?: (pct: number) => void
): Promise<Uint8Array> {
  const bytes = await file.arrayBuffer();
  const pdfDoc = await PDFDocument.load(bytes, { ignoreEncryption: true });
  const pages = pdfDoc.getPages();
  const opacity = (config.opacity ?? 35) / 100;
  const angle = config.angle ?? -45;

  if (config.type === 'image' && config.imageFile) {
    const imgBytes = await config.imageFile.arrayBuffer();
    const isPng = config.imageFile.type === 'image/png';
    const embeddedImage = isPng
      ? await pdfDoc.embedPng(imgBytes)
      : await pdfDoc.embedJpg(imgBytes);

    for (let i = 0; i < pages.length; i++) {
      const page = pages[i];
      const { width, height } = page.getSize();
      const userScale = (config.imageScale ?? 50) / 100;
      const maxRatio = Math.min((width * 0.85) / embeddedImage.width, (height * 0.85) / embeddedImage.height);
      const scale = maxRatio * userScale;
      const imgWidth = embeddedImage.width * scale;
      const imgHeight = embeddedImage.height * scale;
      const pos = config.position || 'center';

      let x = (width - imgWidth) / 2;
      let y = (height - imgHeight) / 2;

      if (pos === 'top') {
        y = height - imgHeight - 35;
      } else if (pos === 'bottom') {
        y = 35;
      } else if (pos === 'top-left') {
        x = 35;
        y = height - imgHeight - 35;
      } else if (pos === 'top-right') {
        x = width - imgWidth - 35;
        y = height - imgHeight - 35;
      } else if (pos === 'bottom-left') {
        x = 35;
        y = 35;
      } else if (pos === 'bottom-right') {
        x = width - imgWidth - 35;
        y = 35;
      }

      page.drawImage(embeddedImage, {
        x,
        y,
        width: imgWidth,
        height: imgHeight,
        opacity,
        rotate: degrees(angle),
      });

      if (onProgress) {
        onProgress(Math.round(((i + 1) / pages.length) * 90));
      }
    }
  } else {
    const watermarkText = sanitizeTextForPdf(config.text || 'CONFIDENTIAL');
    const font = await pdfDoc.embedFont(StandardFonts.HelveticaBold);
    const fontSize = config.fontSize || 48;
    const color = config.color
      ? rgb(config.color.r / 255, config.color.g / 255, config.color.b / 255)
      : rgb(0.65, 0.65, 0.65);

    for (let i = 0; i < pages.length; i++) {
      const page = pages[i];
      const { width, height } = page.getSize();
      const textWidth = font.widthOfTextAtSize(watermarkText, fontSize);
      const textHeight = font.heightAtSize(fontSize);

      if (config.position === 'tile') {
        const tileCols = 3;
        const tileRows = 3;
        const stepX = width / tileCols;
        const stepY = height / tileRows;

        for (let c = 0; c < tileCols; c++) {
          for (let r = 0; r < tileRows; r++) {
            const cx = stepX * c + stepX / 2;
            const cy = stepY * r + stepY / 2;
            const rad = (angle * Math.PI) / 180;
            const cos = Math.cos(rad);
            const sin = Math.sin(rad);
            const x = cx - (textWidth / 2) * cos + (textHeight / 2) * sin;
            const y = cy - (textWidth / 2) * sin - (textHeight / 2) * cos;

            page.drawText(watermarkText, {
              x,
              y,
              size: fontSize * 0.7,
              font,
              color,
              opacity: opacity * 0.85,
              rotate: degrees(angle),
            });
          }
        }
      } else {
        let cx = width / 2;
        let cy = height / 2;

        if (config.position === 'top') {
          cy = height - 60 - textHeight;
        } else if (config.position === 'bottom') {
          cy = 50;
        }

        const rad = (angle * Math.PI) / 180;
        const cos = Math.cos(rad);
        const sin = Math.sin(rad);
        const x = cx - (textWidth / 2) * cos + (textHeight / 2) * sin;
        const y = cy - (textWidth / 2) * sin - (textHeight / 2) * cos;

        page.drawText(watermarkText, {
          x,
          y,
          size: fontSize,
          font,
          color,
          opacity,
          rotate: degrees(angle),
        });
      }

      if (onProgress) {
        onProgress(Math.round(((i + 1) / pages.length) * 90));
      }
    }
  }

  if (onProgress) onProgress(90);
  const result = await pdfDoc.save({ useObjectStreams: true });
  if (onProgress) onProgress(100);
  return result;
}

/**
 * Compress PDF: multiple levels
 */
export async function compressPdf(
  file: File,
  level: 'low' | 'recommended' | 'extreme',
  onProgress?: (pct: number) => void
): Promise<Uint8Array> {
  const bytes = await file.arrayBuffer();

  if (level === 'extreme') {
    const pdfJsDoc = await loadPdfJsDocument(file);
    const total = pdfJsDoc.numPages;
    const newDoc = await PDFDocument.create();

    for (let i = 1; i <= total; i++) {
      const page = await pdfJsDoc.getPage(i);
      const viewport = page.getViewport({ scale: 1.25 });
      const canvas = document.createElement('canvas');
      canvas.width = Math.floor(viewport.width);
      canvas.height = Math.floor(viewport.height);
      const ctx = canvas.getContext('2d');
      if (ctx) {
        ctx.fillStyle = '#FFFFFF';
        ctx.fillRect(0, 0, canvas.width, canvas.height);
        await page.render({ canvasContext: ctx, viewport }).promise;
        const jpgDataUrl = canvas.toDataURL('image/jpeg', 0.65);
        const jpgBytes = Uint8Array.from(atob(jpgDataUrl.split(',')[1]), c => c.charCodeAt(0));
        const embeddedJpg = await newDoc.embedJpg(jpgBytes);
        const newPage = newDoc.addPage([viewport.width, viewport.height]);
        newPage.drawImage(embeddedJpg, {
          x: 0,
          y: 0,
          width: viewport.width,
          height: viewport.height,
        });
      }

      if (onProgress) {
        onProgress(Math.round((i / total) * 90));
      }
    }

    const saved = await newDoc.save({ useObjectStreams: true });
    if (onProgress) onProgress(100);
    return saved;
  }

  const pdfDoc = await PDFDocument.load(bytes, { ignoreEncryption: true });
  try {
    const form = pdfDoc.getForm();
    form.flatten();
  } catch {
    // no form
  }

  pdfDoc.setTitle('');
  pdfDoc.setAuthor('');
  pdfDoc.setSubject('');
  pdfDoc.setKeywords([]);
  pdfDoc.setProducer('SmoothConvert Optimizer');
  pdfDoc.setCreator('SmoothConvert');

  if (onProgress) onProgress(80);
  const result = await pdfDoc.save({ useObjectStreams: true });
  if (onProgress) onProgress(100);
  return result;
}

export interface ImageToPdfOptions {
  orientation?: 'portrait' | 'landscape' | 'auto';
  pageSize?: 'a4' | 'fit' | 'letter';
  margin?: number;
}

/**
 * Convert multiple images to a single PDF
 */
export async function imagesToPdf(
  imageFiles: File[],
  options: ImageToPdfOptions = {},
  onProgress?: (pct: number) => void
): Promise<Uint8Array> {
  const pdfDoc = await PDFDocument.create();
  const total = imageFiles.length;
  const margin = options.margin ?? 10;

  const A4 = { width: 595.28, height: 841.89 };
  const LETTER = { width: 612.0, height: 792.0 };

  for (let i = 0; i < total; i++) {
    const file = imageFiles[i];
    const imgBytes = await file.arrayBuffer();

    let embeddedImage;
    if (file.type === 'image/png') {
      embeddedImage = await pdfDoc.embedPng(imgBytes);
    } else {
      if (file.type === 'image/jpeg' || file.type === 'image/jpg') {
        embeddedImage = await pdfDoc.embedJpg(imgBytes);
      } else {
        const dataUrl = await new Promise<string>((res, rej) => {
          const reader = new FileReader();
          reader.onload = () => res(reader.result as string);
          reader.onerror = rej;
          reader.readAsDataURL(file);
        });

        const img = new Image();
        img.src = dataUrl;
        await new Promise((res, rej) => {
          img.onload = res;
          img.onerror = rej;
        });

        const canvas = document.createElement('canvas');
        canvas.width = img.width;
        canvas.height = img.height;
        const ctx = canvas.getContext('2d');
        if (!ctx) throw new Error('Canvas context failed');
        ctx.fillStyle = '#FFFFFF';
        ctx.fillRect(0, 0, canvas.width, canvas.height);
        ctx.drawImage(img, 0, 0);
        const convertedJpgUrl = canvas.toDataURL('image/jpeg', 0.95);
        const rawBytes = Uint8Array.from(atob(convertedJpgUrl.split(',')[1]), c => c.charCodeAt(0));
        embeddedImage = await pdfDoc.embedJpg(rawBytes);
      }
    }

    let pageWidth = embeddedImage.width;
    let pageHeight = embeddedImage.height;

    if (options.pageSize === 'a4' || options.pageSize === 'letter') {
      const base = options.pageSize === 'a4' ? A4 : LETTER;
      const isLandscape = options.orientation === 'landscape' || 
        (options.orientation === 'auto' && embeddedImage.width > embeddedImage.height);
      pageWidth = isLandscape ? base.height : base.width;
      pageHeight = isLandscape ? base.width : base.height;

      const availWidth = pageWidth - margin * 2;
      const availHeight = pageHeight - margin * 2;
      const scale = Math.min(availWidth / embeddedImage.width, availHeight / embeddedImage.height);
      const drawWidth = embeddedImage.width * scale;
      const drawHeight = embeddedImage.height * scale;

      const page = pdfDoc.addPage([pageWidth, pageHeight]);
      page.drawImage(embeddedImage, {
        x: (pageWidth - drawWidth) / 2,
        y: (pageHeight - drawHeight) / 2,
        width: drawWidth,
        height: drawHeight,
      });
    } else {
      const page = pdfDoc.addPage([pageWidth + margin * 2, pageHeight + margin * 2]);
      page.drawImage(embeddedImage, {
        x: margin,
        y: margin,
        width: pageWidth,
        height: pageHeight,
      });
    }

    if (onProgress) {
      onProgress(Math.round(((i + 1) / total) * 90));
    }
  }

  if (onProgress) onProgress(95);
  const result = await pdfDoc.save({ useObjectStreams: true });
  if (onProgress) onProgress(100);
  return result;
}

/**
 * Unlock PDF: decrypts via PDF.js with password and re-exports clean PDF
 */
export async function unlockPdf(
  file: File,
  password?: string,
  onProgress?: (pct: number) => void
): Promise<Uint8Array> {
  const pdfJsDoc = await loadPdfJsDocument(file, password);
  const total = pdfJsDoc.numPages;
  const newDoc = await PDFDocument.create();

  for (let i = 1; i <= total; i++) {
    const page = await pdfJsDoc.getPage(i);
    const viewport = page.getViewport({ scale: 2.0 });
    const canvas = document.createElement('canvas');
    canvas.width = Math.floor(viewport.width);
    canvas.height = Math.floor(viewport.height);
    const ctx = canvas.getContext('2d');
    if (!ctx) throw new Error('Could not get canvas context');
    
    ctx.fillStyle = '#FFFFFF';
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    await page.render({ canvasContext: ctx, viewport }).promise;

    const dataUrl = canvas.toDataURL('image/jpeg', 0.95);
    const imgBytes = Uint8Array.from(atob(dataUrl.split(',')[1]), c => c.charCodeAt(0));
    const embeddedImg = await newDoc.embedJpg(imgBytes);

    const origViewport = page.getViewport({ scale: 1.0 });
    const newPage = newDoc.addPage([origViewport.width, origViewport.height]);
    newPage.drawImage(embeddedImg, {
      x: 0,
      y: 0,
      width: origViewport.width,
      height: origViewport.height,
    });

    if (onProgress) {
      onProgress(Math.round((i / total) * 90));
    }
  }

  if (onProgress) onProgress(95);
  const result = await newDoc.save({ useObjectStreams: true });
  if (onProgress) onProgress(100);
  return result;
}

export interface PdfTextAnnotation {
  pageNumber: number;
  text: string;
  xPercent: number; // 0 to 100
  yPercent: number; // 0 to 100
  fontSize?: number;
  color?: { r: number; g: number; b: number };
  hasBackground?: boolean;
}

/**
 * Add custom text annotations directly onto PDF pages
 */
export async function addTextToPdf(
  file: File,
  annotations: PdfTextAnnotation[],
  onProgress?: (pct: number) => void
): Promise<Uint8Array> {
  const bytes = await file.arrayBuffer();
  const pdfDoc = await PDFDocument.load(bytes, { ignoreEncryption: true });
  const font = await pdfDoc.embedFont(StandardFonts.Helvetica);
  const pages = pdfDoc.getPages();

  for (const ann of annotations) {
    const pageIndex = ann.pageNumber - 1;
    if (pageIndex < 0 || pageIndex >= pages.length) continue;

    const page = pages[pageIndex];
    const { width, height } = page.getSize();
    const fontSize = ann.fontSize || 14;
    const textColor = ann.color
      ? rgb(ann.color.r / 255, ann.color.g / 255, ann.color.b / 255)
      : rgb(0, 0, 0);

    const x = (ann.xPercent / 100) * width;
    const y = (ann.yPercent / 100) * height;

    // Sanitize text for standard font to prevent WinAnsi encoding crashes
    const safeText = (ann.text || '')
      .replace(/[“”]/g, '"')
      .replace(/[‘’]/g, "'")
      .replace(/[–—]/g, '-')
      .replace(/•/g, '*')
      .replace(/…/g, '...')
      .replace(/[^\x20-\x7E\xA0-\xFF\n]/g, ' ');

    const lines = safeText.split('\n');
    const lineHeight = fontSize * 1.25;

    for (let li = 0; li < lines.length; li++) {
      const line = lines[li];
      if (!line) continue;
      const curY = y - li * lineHeight;
      const textWidth = font.widthOfTextAtSize(line, fontSize);

      if (ann.hasBackground) {
        const pad = 4;
        page.drawRectangle({
          x: x - pad,
          y: curY - pad,
          width: textWidth + pad * 2,
          height: fontSize + pad * 2,
          color: rgb(1, 1, 1),
          borderWidth: 1,
          borderColor: rgb(0.8, 0.8, 0.8),
        });
      }

      page.drawText(line, {
        x,
        y: curY,
        size: fontSize,
        font,
        color: textColor,
      });
    }
  }

  if (onProgress) onProgress(90);
  const result = await pdfDoc.save({ useObjectStreams: true });
  if (onProgress) onProgress(100);
  return result;
}

/**
 * Convert Excel (.xlsx, .xls, .csv) to formatted PDF
 */
export async function convertExcelToPdf(
  file: File,
  onProgress?: (pct: number) => void
): Promise<Uint8Array> {
  const XLSX = await import('xlsx');
  const buffer = await file.arrayBuffer();
  const workbook = XLSX.read(buffer, { type: 'array' });
  
  const pdfDoc = await PDFDocument.create();
  const font = await pdfDoc.embedFont(StandardFonts.Helvetica);
  const fontBold = await pdfDoc.embedFont(StandardFonts.HelveticaBold);

  const pageWidth = 841.89; // Landscape A4
  const pageHeight = 595.28;
  const margin = 40;

  for (let s = 0; s < Math.min(workbook.SheetNames.length, 5); s++) {
    const sheetName = workbook.SheetNames[s];
    const sheet = workbook.Sheets[sheetName];
    const rows: any[][] = XLSX.utils.sheet_to_json(sheet, { header: 1 });

    if (!rows || rows.length === 0) {
      const page = pdfDoc.addPage([pageWidth, pageHeight]);
      page.drawText(`Sheet: ${sheetName} (Empty)`, { x: margin, y: pageHeight - margin - 20, size: 14, font: fontBold });
      continue;
    }

    const maxCols = Math.min(
      Math.max(...rows.map(r => (Array.isArray(r) ? r.length : 0)), 1),
      12
    );
    const colWidth = (pageWidth - margin * 2) / maxCols;
    const rowHeight = 22;
    const rowsPerPage = Math.floor((pageHeight - margin * 2 - 60) / rowHeight);

    let currentPage = pdfDoc.addPage([pageWidth, pageHeight]);
    let currentY = pageHeight - margin;

    currentPage.drawText(`Spreadsheet: ${file.name.replace(/\.[^/.]+$/, '')} — ${sheetName}`, {
      x: margin,
      y: currentY - 14,
      size: 14,
      font: fontBold,
      color: rgb(0.1, 0.2, 0.5),
    });
    currentY -= 35;

    let rowIndexOnPage = 0;

    for (let r = 0; r < rows.length; r++) {
      if (rowIndexOnPage >= rowsPerPage) {
        currentPage = pdfDoc.addPage([pageWidth, pageHeight]);
        currentY = pageHeight - margin - 20;
        rowIndexOnPage = 0;
      }

      const row = rows[r] || [];
      const isHeader = r === 0;

      if (isHeader) {
        currentPage.drawRectangle({
          x: margin,
          y: currentY - rowHeight + 4,
          width: pageWidth - margin * 2,
          height: rowHeight,
          color: rgb(0.2, 0.35, 0.65),
        });
      } else if (r % 2 === 1) {
        currentPage.drawRectangle({
          x: margin,
          y: currentY - rowHeight + 4,
          width: pageWidth - margin * 2,
          height: rowHeight,
          color: rgb(0.95, 0.96, 0.98),
        });
      }

      currentPage.drawLine({
        start: { x: margin, y: currentY - rowHeight + 4 },
        end: { x: pageWidth - margin, y: currentY - rowHeight + 4 },
        thickness: 0.5,
        color: rgb(0.8, 0.8, 0.8),
      });

      for (let c = 0; c < maxCols; c++) {
        const val = row[c] !== undefined && row[c] !== null ? String(row[c]).trim() : '';
        const cellX = margin + c * colWidth + 5;
        const cellY = currentY - 12;

        if (val) {
          const safeVal = sanitizeTextForPdf(val);
          const maxChars = Math.floor(colWidth / 5.5);
          const displayVal = safeVal.length > maxChars ? safeVal.substring(0, maxChars - 2) + '..' : safeVal;

          currentPage.drawText(displayVal, {
            x: cellX,
            y: cellY,
            size: isHeader ? 9 : 8.5,
            font: isHeader ? fontBold : font,
            color: isHeader ? rgb(1, 1, 1) : rgb(0.1, 0.1, 0.1),
          });
        }
      }

      currentY -= rowHeight;
      rowIndexOnPage++;

      if (onProgress) {
        onProgress(Math.round(((r + 1) / rows.length) * 90));
      }
    }
  }

  if (onProgress) onProgress(95);
  const result = await pdfDoc.save({ useObjectStreams: true });
  if (onProgress) onProgress(100);
  return result;
}

/**
 * Convert Word (.docx, .doc, .txt) to formatted PDF
 */
export async function convertWordToPdf(
  file: File,
  onProgress?: (pct: number) => void
): Promise<Uint8Array> {
  const JSZip = (await import('jszip')).default;
  const pdfDoc = await PDFDocument.create();
  const font = await pdfDoc.embedFont(StandardFonts.Helvetica);
  const fontBold = await pdfDoc.embedFont(StandardFonts.HelveticaBold);

  const pageWidth = 595.28;
  const pageHeight = 841.89;
  const margin = 50;
  const contentWidth = pageWidth - margin * 2;

  let paragraphs: string[] = [];

  try {
    const zip = await JSZip.loadAsync(await file.arrayBuffer());
    const docXmlFile = zip.file('word/document.xml');
    if (docXmlFile) {
      const xmlStr = await docXmlFile.async('string');
      const pMatches = xmlStr.match(/<w:p[\s>].*?<\/w:p>/g) || [];
      for (const p of pMatches) {
        const tMatches = p.match(/<w:t[\s>].*?<\/w:t>/g) || [];
        const text = tMatches.map(t => t.replace(/<[^>]+>/g, '')).join('');
        if (text.trim()) {
          paragraphs.push(text.trim());
        }
      }
    }
  } catch {
    // fallback
  }

  if (paragraphs.length === 0) {
    const rawText = await file.text().catch(() => 'Document converted with SmoothConvert.');
    paragraphs = rawText.split(/\r?\n/).filter(line => line.trim().length > 0);
  }

  let currentPage = pdfDoc.addPage([pageWidth, pageHeight]);
  let currentY = pageHeight - margin;

  currentPage.drawText(sanitizeTextForPdf(file.name.replace(/\.[^/.]+$/, '')), {
    x: margin,
    y: currentY - 20,
    size: 18,
    font: fontBold,
    color: rgb(0.15, 0.2, 0.4),
  });
  currentY -= 50;

  for (let i = 0; i < paragraphs.length; i++) {
    const para = sanitizeTextForPdf(paragraphs[i]);
    const words = para.split(' ');
    let currentLine = '';

    for (const word of words) {
      const testLine = currentLine ? `${currentLine} ${word}` : word;
      const textWidth = font.widthOfTextAtSize(testLine, 10.5);

      if (textWidth > contentWidth && currentLine) {
        if (currentY < margin + 30) {
          currentPage = pdfDoc.addPage([pageWidth, pageHeight]);
          currentY = pageHeight - margin;
        }

        currentPage.drawText(currentLine, {
          x: margin,
          y: currentY,
          size: 10.5,
          font,
          color: rgb(0.15, 0.15, 0.15),
        });
        currentY -= 16;
        currentLine = word;
      } else {
        currentLine = testLine;
      }
    }

    if (currentLine) {
      if (currentY < margin + 30) {
        currentPage = pdfDoc.addPage([pageWidth, pageHeight]);
        currentY = pageHeight - margin;
      }

      currentPage.drawText(currentLine, {
        x: margin,
        y: currentY,
        size: 10.5,
        font,
        color: rgb(0.15, 0.15, 0.15),
      });
      currentY -= 22;
    }

    if (onProgress) {
      onProgress(Math.round(((i + 1) / paragraphs.length) * 90));
    }
  }

  if (onProgress) onProgress(95);
  const result = await pdfDoc.save({ useObjectStreams: true });
  if (onProgress) onProgress(100);
  return result;
}

/**
 * Convert PowerPoint (.pptx, .ppt) to formatted PDF slides
 */
export async function convertPowerpointToPdf(
  file: File,
  onProgress?: (pct: number) => void
): Promise<Uint8Array> {
  const JSZip = (await import('jszip')).default;
  const pdfDoc = await PDFDocument.create();
  const font = await pdfDoc.embedFont(StandardFonts.Helvetica);
  const fontBold = await pdfDoc.embedFont(StandardFonts.HelveticaBold);

  const slideWidth = 792;
  const slideHeight = 612;
  const margin = 50;

  let slidesText: string[][] = [];

  try {
    const zip = await JSZip.loadAsync(await file.arrayBuffer());
    const slideFiles = Object.keys(zip.files)
      .filter(f => f.match(/^ppt\/slides\/slide\d+\.xml$/))
      .sort((a, b) => {
        const numA = parseInt(a.match(/\d+/)![0]);
        const numB = parseInt(b.match(/\d+/)![0]);
        return numA - numB;
      });

    for (const sf of slideFiles) {
      const xmlStr = await zip.files[sf].async('string');
      const tMatches = xmlStr.match(/<a:t[\s>].*?<\/a:t>/g) || [];
      const lines = tMatches.map(t => t.replace(/<[^>]+>/g, '').trim()).filter(Boolean);
      slidesText.push(lines);
    }
  } catch {
    // fallback
  }

  if (slidesText.length === 0) {
    slidesText = [['Presentation Slide', file.name.replace(/\.[^/.]+$/, '')]];
  }

  for (let s = 0; s < slidesText.length; s++) {
    const page = pdfDoc.addPage([slideWidth, slideHeight]);
    const lines = slidesText[s];

    page.drawRectangle({
      x: 20,
      y: 20,
      width: slideWidth - 40,
      height: slideHeight - 40,
      color: rgb(0.98, 0.98, 0.99),
      borderColor: rgb(0.85, 0.85, 0.9),
      borderWidth: 1.5,
    });

    page.drawRectangle({
      x: 20,
      y: slideHeight - 70,
      width: slideWidth - 40,
      height: 50,
      color: rgb(0.9, 0.3, 0.15),
    });

    const rawTitle = lines[0] || `Slide ${s + 1}`;
    const title = sanitizeTextForPdf(rawTitle);
    page.drawText(title.substring(0, 60), {
      x: margin,
      y: slideHeight - 55,
      size: 16,
      font: fontBold,
      color: rgb(1, 1, 1),
    });

    let textY = slideHeight - 110;
    for (let l = 1; l < Math.min(lines.length, 12); l++) {
      const line = sanitizeTextForPdf(lines[l] || '');
      if (line) {
        page.drawText(`-  ${line.substring(0, 95)}`, {
          x: margin + 10,
          y: textY,
          size: 12,
          font,
          color: rgb(0.2, 0.2, 0.2),
        });
        textY -= 26;
      }
    }

    page.drawText(`Slide ${s + 1} of ${slidesText.length}`, {
      x: slideWidth - margin - 80,
      y: 35,
      size: 10,
      font,
      color: rgb(0.5, 0.5, 0.5),
    });

    if (onProgress) {
      onProgress(Math.round(((s + 1) / slidesText.length) * 90));
    }
  }

  if (onProgress) onProgress(95);
  const result = await pdfDoc.save({ useObjectStreams: true });
  if (onProgress) onProgress(100);
  return result;
}

/**
 * Sign PDF Document: Places transparent digital signature PNG and optional date stamp
 * onto specific page and coordinates of the PDF.
 */
export async function signPdfDocument(
  file: File,
  signatureDataUrl: string,
  options: {
    pageNumber: number; // 1-based
    xPercent: number;   // 0 to 100
    yPercent: number;   // 0 to 100
    widthPercent?: number; // width relative to page (default: 25%)
    dateStamp?: string;
  },
  onProgress?: (percent: number) => void
): Promise<Uint8Array> {
  if (onProgress) onProgress(15);
  const pdfBytes = await file.arrayBuffer();
  const pdfDoc = await PDFDocument.load(pdfBytes, { ignoreEncryption: true });
  if (onProgress) onProgress(40);

  // Convert transparent signature dataUrl to bytes
  const base64Data = signatureDataUrl.split(',')[1];
  const binaryString = atob(base64Data);
  const sigBytes = new Uint8Array(binaryString.length);
  for (let i = 0; i < binaryString.length; i++) {
    sigBytes[i] = binaryString.charCodeAt(i);
  }

  const embeddedSig = await pdfDoc.embedPng(sigBytes);
  const pages = pdfDoc.getPages();
  const targetIndex = Math.max(0, Math.min(pages.length - 1, options.pageNumber - 1));
  const page = pages[targetIndex];
  const { width: pageWidth, height: pageHeight } = page.getSize();

  // Compute signature dimensions preserving aspect ratio
  const sigAspect = embeddedSig.width / embeddedSig.height;
  const drawWidth = (pageWidth * (options.widthPercent || 25)) / 100;
  const drawHeight = drawWidth / sigAspect;

  // In PDF coordinates, origin (0,0) is bottom-left
  const x = (options.xPercent / 100) * pageWidth;
  const y = ((100 - options.yPercent) / 100) * pageHeight - drawHeight;

  page.drawImage(embeddedSig, {
    x: Math.max(0, Math.min(pageWidth - drawWidth, x)),
    y: Math.max(0, Math.min(pageHeight - drawHeight, y)),
    width: drawWidth,
    height: drawHeight,
  });

  // Optional date stamp text underneath signature
  if (options.dateStamp) {
    const font = await pdfDoc.embedFont(StandardFonts.Helvetica);
    const dateText = sanitizeTextForPdf(`Signed: ${options.dateStamp}`);
    page.drawText(dateText, {
      x: Math.max(0, x),
      y: Math.max(5, y - 12),
      size: 9,
      font,
      color: rgb(0.3, 0.3, 0.3),
    });
  }

  if (onProgress) onProgress(85);
  const result = await pdfDoc.save({ useObjectStreams: true });
  if (onProgress) onProgress(100);
  return result;
}

/**
 * Convert PDF pages to a valid OpenXML PowerPoint (.pptx) presentation
 */
export async function convertPdfToPowerpoint(
  file: File,
  onProgress?: (pct: number) => void
): Promise<Uint8Array> {
  const JSZip = (await import('jszip')).default;
  const pdfDoc = await loadPdfJsDocument(file);
  const total = pdfDoc.numPages;
  const zip = new JSZip();

  // Compute slide size in EMUs (914400 EMU = 1 inch, 72 pt = 1 inch => 12700 EMU/pt)
  const firstPage = await pdfDoc.getPage(1);
  const firstVp = firstPage.getViewport({ scale: 1.0 });
  const slideCx = Math.max(4572000, Math.round(firstVp.width * 12700));
  const slideCy = Math.max(4572000, Math.round(firstVp.height * 12700));

  const slideOverrides: string[] = [];
  const presSlideRels: string[] = [];
  const sldIds: string[] = [];

  for (let i = 1; i <= total; i++) {
    const rendered = await renderPdfPageToDataUrl(pdfDoc, i, 1.5, 'image/jpeg', 0.88);
    const base64 = rendered.dataUrl.split(',')[1];
    zip.file(`ppt/media/slide-${i}.jpg`, base64, { base64: true });

    slideOverrides.push(
      `  <Override PartName="/ppt/slides/slide${i}.xml" ContentType="application/vnd.openxmlformats-officedocument.presentationml.slide+xml"/>`
    );
    presSlideRels.push(
      `  <Relationship Id="rId${i}" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/slide" Target="slides/slide${i}.xml"/>`
    );
    sldIds.push(`    <p:sldId id="${255 + i}" r:id="rId${i}"/>`);

    zip.file(
      `ppt/slides/_rels/slide${i}.xml.rels`,
      `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n` +
        `<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">\n` +
        `  <Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/image" Target="../media/slide-${i}.jpg"/>\n` +
        `</Relationships>`
    );

    zip.file(
      `ppt/slides/slide${i}.xml`,
      `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n` +
        `<p:sld xmlns:a="http://schemas.openxmlformats.org/drawingml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships" xmlns:p="http://schemas.openxmlformats.org/presentationml/2006/main">\n` +
        `  <p:cSld>\n` +
        `    <p:spTree>\n` +
        `      <p:nvGrpSpPr><p:cNvPr id="1" name=""/><p:cNvGrpSpPr/><p:nvPr/></p:nvGrpSpPr>\n` +
        `      <p:grpSpPr><a:xfrm><a:off x="0" y="0"/><a:ext cx="0" cy="0"/><a:chOff x="0" y="0"/><a:chExt cx="0" cy="0"/></a:xfrm></p:grpSpPr>\n` +
        `      <p:pic>\n` +
        `        <p:nvPicPr><p:cNvPr id="2" name="Page ${i}"/><p:cNvPicPr><a:picLocks noChangeAspect="1"/></p:cNvPicPr><p:nvPr/></p:nvPicPr>\n` +
        `        <p:blipFill><a:blip r:embed="rId1"/><a:stretch><a:fillRect/></a:stretch></p:blipFill>\n` +
        `        <p:spPr><a:xfrm><a:off x="0" y="0"/><a:ext cx="${slideCx}" cy="${slideCy}"/></a:xfrm><a:prstGeom prst="rect"><a:avLst/></a:prstGeom></p:spPr>\n` +
        `      </p:pic>\n` +
        `    </p:spTree>\n` +
        `  </p:cSld>\n` +
        `</p:sld>`
    );

    if (onProgress) onProgress(Math.round((i / total) * 85));
  }

  zip.file(
    '[Content_Types].xml',
    `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n` +
      `<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types">\n` +
      `  <Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/>\n` +
      `  <Default Extension="xml" ContentType="application/xml"/>\n` +
      `  <Default Extension="jpg" ContentType="image/jpeg"/>\n` +
      `  <Override PartName="/ppt/presentation.xml" ContentType="application/vnd.openxmlformats-officedocument.presentationml.presentation.main+xml"/>\n` +
      `${slideOverrides.join('\n')}\n` +
      `</Types>`
  );

  zip.file(
    '_rels/.rels',
    `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n` +
      `<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">\n` +
      `  <Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="ppt/presentation.xml"/>\n` +
      `</Relationships>`
  );

  zip.file(
    'ppt/_rels/presentation.xml.rels',
    `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n` +
      `<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">\n` +
      `${presSlideRels.join('\n')}\n` +
      `</Relationships>`
  );

  zip.file(
    'ppt/presentation.xml',
    `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n` +
      `<p:presentation xmlns:a="http://schemas.openxmlformats.org/drawingml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships" xmlns:p="http://schemas.openxmlformats.org/presentationml/2006/main">\n` +
      `  <p:sldIdLst>\n${sldIds.join('\n')}\n  </p:sldIdLst>\n` +
      `  <p:sldSz cx="${slideCx}" cy="${slideCy}"/>\n` +
      `  <p:notesSz cx="6858000" cy="9144000"/>\n` +
      `</p:presentation>`
  );

  const outBytes = await zip.generateAsync({ type: 'uint8array' });
  if (onProgress) onProgress(100);
  return outBytes;
}
