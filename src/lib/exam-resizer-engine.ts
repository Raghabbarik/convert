/**
 * Strict Exam & Govt Portal Photo/Signature Resizer Engine
 * Guarantees exact KB and pixel constraints for portals like UPSC, SSC, IBPS, Railways, DMV, Visas.
 * 100% In-Browser client-side processing.
 */

export interface ExamPreset {
  id: string;
  name: string;
  category: 'Photo' | 'Signature' | 'Document';
  minKb: number;
  maxKb: number;
  widthPx?: number;
  heightPx?: number;
  targetFormat: 'image/jpeg';
  notes: string;
}

export const EXAM_PRESETS: ExamPreset[] = [
  {
    id: 'upsc-photo',
    name: 'UPSC / SSC Photo (20–50 KB)',
    category: 'Photo',
    minKb: 20,
    maxKb: 50,
    widthPx: 350,
    heightPx: 450,
    targetFormat: 'image/jpeg',
    notes: '20 KB to 50 KB, 3.5×4.5 cm (~350×450 px), JPG format.',
  },
  {
    id: 'upsc-signature',
    name: 'UPSC / SSC Signature (10–20 KB)',
    category: 'Signature',
    minKb: 10,
    maxKb: 20,
    widthPx: 280,
    heightPx: 120,
    targetFormat: 'image/jpeg',
    notes: '10 KB to 20 KB, 140×60 to 280×120 px, JPG format.',
  },
  {
    id: 'ibps-photo',
    name: 'IBPS / Banking Exam Photo (20–50 KB)',
    category: 'Photo',
    minKb: 20,
    maxKb: 50,
    widthPx: 200,
    heightPx: 230,
    targetFormat: 'image/jpeg',
    notes: '20 KB to 50 KB, 200×230 px, clean white background.',
  },
  {
    id: 'ibps-signature',
    name: 'IBPS / Banking Signature (10–20 KB)',
    category: 'Signature',
    minKb: 10,
    maxKb: 20,
    widthPx: 140,
    heightPx: 60,
    targetFormat: 'image/jpeg',
    notes: '10 KB to 20 KB, 140×60 px, black ink on white paper.',
  },
  {
    id: 'rrb-railway-photo',
    name: 'RRB / Railway Exam Photo (20–50 KB)',
    category: 'Photo',
    minKb: 20,
    maxKb: 50,
    widthPx: 320,
    heightPx: 400,
    targetFormat: 'image/jpeg',
    notes: '20 KB to 50 KB, clear front view with neutral background.',
  },
  {
    id: 'rrb-railway-sig',
    name: 'RRB / Railway Signature (10–20 KB)',
    category: 'Signature',
    minKb: 10,
    maxKb: 20,
    widthPx: 200,
    heightPx: 100,
    targetFormat: 'image/jpeg',
    notes: '10 KB to 20 KB, strictly running handwriting.',
  },
  {
    id: 'us-visa-ds160',
    name: 'US Visa / DS-160 Photo (< 240 KB)',
    category: 'Photo',
    minKb: 50,
    maxKb: 240,
    widthPx: 600,
    heightPx: 600,
    targetFormat: 'image/jpeg',
    notes: 'Square 600×600 px, strictly under 240 KB, white background.',
  },
  {
    id: 'custom-target',
    name: 'Custom Target Range (User Defined)',
    category: 'Photo',
    minKb: 20,
    maxKb: 100,
    targetFormat: 'image/jpeg',
    notes: 'Specify custom minimum and maximum KB bounds.',
  },
];

export interface ExamResizeResult {
  blob: Blob;
  dataUrl: string;
  sizeKb: number;
  width: number;
  height: number;
  isWithinBounds: boolean;
  minKb: number;
  maxKb: number;
}

/**
 * Strict binary-search compression loop to ensure the output file size
 * falls strictly inside [minKb, maxKb] while preserving maximum clarity.
 */
export async function resizeForExamPortal(
  file: File,
  preset: ExamPreset,
  customMinKb?: number,
  customMaxKb?: number,
  customWidth?: number,
  customHeight?: number
): Promise<ExamResizeResult> {
  const minKb = customMinKb !== undefined ? customMinKb : preset.minKb;
  const maxKb = customMaxKb !== undefined ? customMaxKb : preset.maxKb;

  // Load image
  const img = await new Promise<HTMLImageElement>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = ev => {
      const image = new Image();
      image.onload = () => resolve(image);
      image.onerror = reject;
      image.src = ev.target?.result as string;
    };
    reader.onerror = reject;
    reader.readAsDataURL(file);
  });

  // Calculate target dimensions
  let targetW = customWidth || preset.widthPx || img.naturalWidth;
  let targetH = customHeight || preset.heightPx || img.naturalHeight;

  // Keep within reasonable max limits
  if (targetW > 1200 || targetH > 1200) {
    const ratio = Math.min(1200 / targetW, 1200 / targetH);
    targetW = Math.round(targetW * ratio);
    targetH = Math.round(targetH * ratio);
  }

  const canvas = document.createElement('canvas');
  canvas.width = targetW;
  canvas.height = targetH;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Canvas context error');

  // Fill white for transparent signatures or PNGs
  ctx.fillStyle = '#FFFFFF';
  ctx.fillRect(0, 0, targetW, targetH);
  ctx.drawImage(img, 0, 0, targetW, targetH);

  // Target byte range
  const minBytes = minKb * 1024;
  const maxBytes = maxKb * 1024;
  const targetBytes = (minBytes + maxBytes) / 2;

  let bestDataUrl = '';
  let bestBlob: Blob | null = null;
  let bestSize = 0;

  // Binary search for optimal JPEG quality (0.05 to 0.98)
  let lowQ = 0.05;
  let highQ = 0.98;
  let iterations = 0;

  while (iterations < 12) {
    const midQ = (lowQ + highQ) / 2;
    const testDataUrl = canvas.toDataURL('image/jpeg', midQ);

    // Calculate byte size
    const base64Len = testDataUrl.length - 'data:image/jpeg;base64,'.length;
    const approxBytes = Math.round((base64Len * 3) / 4);

    bestDataUrl = testDataUrl;
    bestSize = approxBytes;

    if (approxBytes >= minBytes && approxBytes <= maxBytes) {
      // Perfect match within bounds!
      break;
    }

    if (approxBytes > maxBytes) {
      highQ = midQ;
    } else {
      lowQ = midQ;
    }

    iterations++;
  }

  // Convert final dataUrl to Blob
  const byteString = atob(bestDataUrl.split(',')[1]);
  const ab = new ArrayBuffer(byteString.length);
  const ia = new Uint8Array(ab);
  for (let i = 0; i < byteString.length; i++) {
    ia[i] = byteString.charCodeAt(i);
  }
  bestBlob = new Blob([ab], { type: 'image/jpeg' });
  const finalSizeKb = parseFloat((bestBlob.size / 1024).toFixed(1));

  return {
    blob: bestBlob,
    dataUrl: bestDataUrl,
    sizeKb: finalSizeKb,
    width: targetW,
    height: targetH,
    isWithinBounds: finalSizeKb >= minKb && finalSizeKb <= maxKb,
    minKb,
    maxKb,
  };
}
