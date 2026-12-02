import { PDFDocument, rgb, StandardFonts } from 'pdf-lib';
import { getPdfJs } from './pdf-engine';

export interface PageTextItem {
  id: string;
  text: string;
  // PDF coordinate units (origin at bottom-left, y points up)
  pdfX: number;
  pdfY: number;
  pdfWidth: number;
  pdfHeight: number;
  fontSize: number;
  fontName?: string;
  fontFamily: 'Helvetica' | 'Times' | 'Courier';
  isBold: boolean;
  angleDeg?: number;
  color: { r: number; g: number; b: number };
  // Normalized percentage coordinates (origin at top-left, 0-100%, for responsive CSS overlay)
  leftPercent: number;
  topPercent: number;
  widthPercent: number;
  heightPercent: number;
}

export interface ModifiedTextItem {
  id: string;
  originalText: string;
  newText: string;
  offsetX?: number; // User manual position shift in X (points)
  offsetY?: number; // User manual position shift in Y (points)
  maskPadding?: number; // Extra coverage for background whiteout mask
  // PDF coordinates for whiteout mask over original text
  whiteout: {
    x: number;
    y: number;
    width: number;
    height: number;
    color?: { r: number; g: number; b: number };
  };
  // Placement coordinates for new replacement text
  textPos: {
    x: number;
    y: number;
    fontSize: number;
    color: { r: number; g: number; b: number };
    isBold?: boolean;
    fontFamily?: 'Helvetica' | 'Times' | 'Courier';
  };
}

export interface WhiteoutItem {
  id: string;
  x: number;
  y: number;
  width: number;
  height: number;
  color?: { r: number; g: number; b: number };
}

export interface CustomAnnotationItem {
  id: string;
  text: string;
  xPercent: number; // 0-100 from left
  yPercent: number; // 0-100 from bottom
  fontSize: number;
  color: { r: number; g: number; b: number };
  hasBackground: boolean;
  isBold?: boolean;
  fontFamily?: 'Helvetica' | 'Times' | 'Courier';
}

export interface PageEditState {
  pageNumber: number; // 1-based
  modifiedItems: ModifiedTextItem[];
  whiteouts: WhiteoutItem[];
  customAnnotations: CustomAnnotationItem[];
}

/**
 * Sanitize text to prevent WinAnsiEncoding crashes in standard PDF fonts
 */
export function sanitizeTextForPdfLib(text: string): string {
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

/**
 * Scan and extract all text items on a PDF page with precise bounding boxes and screen coordinates
 */
export async function extractPageTextLayer(
  fileOrBytes: File | ArrayBuffer | Uint8Array,
  pageNumber: number
): Promise<{
  items: PageTextItem[];
  pageWidth: number;
  pageHeight: number;
  totalPages: number;
}> {
  const pdfjs = await getPdfJs();
  const data = fileOrBytes instanceof File ? await fileOrBytes.arrayBuffer() : fileOrBytes;
  const loadingTask = pdfjs.getDocument({
    data,
    cMapUrl: '/pdfjs/cmaps/',
    cMapPacked: true,
  });

  const pdfDoc = await loadingTask.promise;
  const totalPages = pdfDoc.numPages;
  const safePageNum = Math.max(1, Math.min(totalPages, pageNumber));
  const page = await pdfDoc.getPage(safePageNum);
  const viewport = page.getViewport({ scale: 1.0 });

  const textContent = await page.getTextContent();
  const items: PageTextItem[] = [];

  let idx = 0;
  for (const rawItem of textContent.items) {
    const item = rawItem as any;
    if (!item.str || typeof item.str !== 'string') continue;
    const str = item.str.trim();
    if (!str) continue;

    // transform: [scaleX, skewY, skewX, scaleY, transX, transY]
    const pdfX = item.transform[4];
    const pdfY = item.transform[5];
    const angleRad = Math.atan2(item.transform[1] || 0, item.transform[0] || 1);
    const angleDeg = (angleRad * 180) / Math.PI;
    const rawFontSize = Math.hypot(item.transform[0] || 0, item.transform[1] || 0) || Math.hypot(item.transform[2] || 0, item.transform[3] || 0) || 12;
    const fontSize = Math.max(5, Math.min(72, rawFontSize));
    const pdfWidth = Math.max(item.width || 10, fontSize * 0.5);
    const pdfHeight = Math.max(Math.min(item.height || fontSize, fontSize * 1.4), fontSize);

    // Font family and weight detection
    const rawFont = (item.fontName || '').toLowerCase();
    const isBold = rawFont.includes('bold') || rawFont.includes('black') || rawFont.includes('heavy') || rawFont.includes('bolder');
    const fontFamily: 'Helvetica' | 'Times' | 'Courier' =
      rawFont.includes('times') || rawFont.includes('serif') || rawFont.includes('roman')
        ? 'Times'
        : rawFont.includes('courier') || rawFont.includes('mono') || rawFont.includes('consolas')
        ? 'Courier'
        : 'Helvetica';

    // Convert PDF point to viewport coordinates (where origin is top-left)
    const [vx, vy] = viewport.convertToViewportPoint(pdfX, pdfY);

    // In viewport:
    // vx is the horizontal start in pixels
    // vy is the baseline in pixels from top
    const screenTop = Math.max(0, vy - fontSize * 0.92);
    const screenHeight = Math.max(fontSize * 1.12, 8);
    const screenWidth = Math.max(pdfWidth, 8);

    const leftPercent = Math.max(0, Math.min(100, (vx / viewport.width) * 100));
    const topPercent = Math.max(0, Math.min(100, (screenTop / viewport.height) * 100));
    const widthPercent = Math.max(0.5, Math.min(100, (screenWidth / viewport.width) * 100));
    const heightPercent = Math.max(0.4, Math.min(100, (screenHeight / viewport.height) * 100));

    items.push({
      id: `text-${safePageNum}-${idx++}`,
      text: item.str,
      pdfX,
      pdfY,
      pdfWidth,
      pdfHeight,
      fontSize,
      fontName: item.fontName,
      fontFamily,
      isBold,
      angleDeg,
      color: { r: 0, g: 0, b: 0 },
      leftPercent,
      topPercent,
      widthPercent,
      heightPercent,
    });
  }

  return {
    items,
    pageWidth: viewport.width,
    pageHeight: viewport.height,
    totalPages,
  };
}

/**
 * Burn all layer edits, whiteouts, and modified text into the PDF document permanently
 */
export async function applyAdvancedPdfEdits(
  file: File,
  allPageEdits: Record<number, PageEditState>,
  onProgress?: (p: number) => void
): Promise<Uint8Array> {
  const bytes = await file.arrayBuffer();
  if (onProgress) onProgress(15);

  const pdfDoc = await PDFDocument.load(bytes, { ignoreEncryption: true });
  const fontHelvetica = await pdfDoc.embedFont(StandardFonts.Helvetica);
  const fontHelveticaBold = await pdfDoc.embedFont(StandardFonts.HelveticaBold);
  const fontTimes = await pdfDoc.embedFont(StandardFonts.TimesRoman);
  const fontCourier = await pdfDoc.embedFont(StandardFonts.Courier);

  const pages = pdfDoc.getPages();
  const totalPages = pages.length;

  for (let pageIdx = 0; pageIdx < totalPages; pageIdx++) {
    const pageNum = pageIdx + 1;
    const pageState = allPageEdits[pageNum];
    if (!pageState) continue;

    const page = pages[pageIdx];
    const { width: pageWidth, height: pageHeight } = page.getSize();

    // 1. Apply Whiteouts / Erased areas
    if (pageState.whiteouts && pageState.whiteouts.length > 0) {
      for (const w of pageState.whiteouts) {
        const c = w.color || { r: 255, g: 255, b: 255 };
        page.drawRectangle({
          x: w.x,
          y: w.y,
          width: w.width,
          height: w.height,
          color: rgb(c.r / 255, c.g / 255, c.b / 255),
        });
      }
    }

    // 2. Apply Modified text items (whiteout the original text + render new text)
    if (pageState.modifiedItems && pageState.modifiedItems.length > 0) {
      for (const mod of pageState.modifiedItems) {
        const offX = mod.offsetX || 0;
        const offY = mod.offsetY || 0;
        const pad = mod.maskPadding !== undefined ? mod.maskPadding : 2;

        // A. Mask the original text box cleanly (with descender and ascender margins)
        const wc = mod.whiteout.color || { r: 255, g: 255, b: 255 };
        const baseFontSize = mod.textPos.fontSize || 12;
        const maskHeight = Math.max(mod.whiteout.height, baseFontSize * 1.35);
        page.drawRectangle({
          x: mod.whiteout.x - pad - 1,
          y: mod.whiteout.y - pad - baseFontSize * 0.25,
          width: mod.whiteout.width + pad * 2 + 2,
          height: maskHeight + pad * 2 + 2,
          color: rgb(wc.r / 255, wc.g / 255, wc.b / 255),
        });

        // B. Render the new replacement text if not empty
        const safeText = sanitizeTextForPdfLib(mod.newText);
        if (safeText.trim()) {
          const font = mod.textPos.isBold
            ? fontHelveticaBold
            : mod.textPos.fontFamily === 'Times'
            ? fontTimes
            : mod.textPos.fontFamily === 'Courier'
            ? fontCourier
            : fontHelvetica;

          const col = mod.textPos.color || { r: 0, g: 0, b: 0 };
          const fontSize = mod.textPos.fontSize || 12;

          page.drawText(safeText, {
            x: mod.textPos.x + offX,
            y: mod.textPos.y + offY,
            size: fontSize,
            font,
            color: rgb(col.r / 255, col.g / 255, col.b / 255),
          });
        }
      }
    }

    // 3. Apply Newly Added Custom Annotations
    if (pageState.customAnnotations && pageState.customAnnotations.length > 0) {
      for (const ann of pageState.customAnnotations) {
        const safeText = sanitizeTextForPdfLib(ann.text);
        if (!safeText.trim()) continue;

        const font = ann.isBold
          ? fontHelveticaBold
          : ann.fontFamily === 'Times'
          ? fontTimes
          : ann.fontFamily === 'Courier'
          ? fontCourier
          : fontHelvetica;

        const fontSize = ann.fontSize || 14;
        const col = ann.color || { r: 0, g: 0, b: 0 };
        const x = (ann.xPercent / 100) * pageWidth;
        const y = (ann.yPercent / 100) * pageHeight;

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
              borderColor: rgb(0.85, 0.85, 0.85),
            });
          }

          page.drawText(line, {
            x,
            y: curY,
            size: fontSize,
            font,
            color: rgb(col.r / 255, col.g / 255, col.b / 255),
          });
        }
      }
    }

    if (onProgress) {
      const pct = Math.round(15 + ((pageIdx + 1) / totalPages) * 75);
      onProgress(pct);
    }
  }

  if (onProgress) onProgress(95);
  const result = await pdfDoc.save({ useObjectStreams: true });
  if (onProgress) onProgress(100);
  return result;
}
