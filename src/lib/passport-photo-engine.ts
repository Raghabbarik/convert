/**
 * Passport & ID Photo Maker Engine
 * Standardized passport dimensions, background replacement, and 4x6 / A4 print sheet generation.
 * 100% In-Browser client-side processing.
 */

export interface PassportCountryStandard {
  id: string;
  country: string;
  name: string;
  widthMm: number;
  heightMm: number;
  widthPx: number; // at 300 DPI
  heightPx: number;
  defaultBg: string; // e.g. '#FFFFFF' or '#00A8E8'
  notes: string;
}

export const PASSPORT_STANDARDS: PassportCountryStandard[] = [
  {
    id: 'us-passport',
    country: 'United States',
    name: 'US Passport & Visa (2×2 in)',
    widthMm: 51,
    heightMm: 51,
    widthPx: 600,
    heightPx: 600,
    defaultBg: '#FFFFFF',
    notes: '2×2 inches (51×51 mm), white background, head between 1 and 1 3/8 inches.',
  },
  {
    id: 'india-passport',
    country: 'India',
    name: 'India Passport, OCI & Visa (35×45 mm)',
    widthMm: 35,
    heightMm: 45,
    widthPx: 413,
    heightPx: 531,
    defaultBg: '#FFFFFF',
    notes: '35×45 mm, pure white background, head height 70-80% of photo.',
  },
  {
    id: 'uk-passport',
    country: 'United Kingdom',
    name: 'UK Passport & Driving License (35×45 mm)',
    widthMm: 35,
    heightMm: 45,
    widthPx: 413,
    heightPx: 531,
    defaultBg: '#F0F0F0',
    notes: '35×45 mm, plain light grey or cream background.',
  },
  {
    id: 'schengen-visa',
    country: 'Europe / Schengen',
    name: 'Schengen Visa & Europe ID (35×45 mm)',
    widthMm: 35,
    heightMm: 45,
    widthPx: 413,
    heightPx: 531,
    defaultBg: '#FFFFFF',
    notes: '35×45 mm, light background, face occupies 70–80% of image height.',
  },
  {
    id: 'canada-passport',
    country: 'Canada',
    name: 'Canada Passport & Visa (50×70 mm)',
    widthMm: 50,
    heightMm: 70,
    widthPx: 591,
    heightPx: 827,
    defaultBg: '#FFFFFF',
    notes: '50×70 mm (2×2 3/4 in), plain white or light-coloured background.',
  },
  {
    id: 'australia-passport',
    country: 'Australia',
    name: 'Australia Passport & Visa (35×45 mm)',
    widthMm: 35,
    heightMm: 45,
    widthPx: 413,
    heightPx: 531,
    defaultBg: '#FFFFFF',
    notes: '35×45 mm, plain white or light grey background.',
  },
  {
    id: 'china-passport',
    country: 'China',
    name: 'China Passport & Visa (33×48 mm)',
    widthMm: 33,
    heightMm: 48,
    widthPx: 390,
    heightPx: 567,
    defaultBg: '#FFFFFF',
    notes: '33×48 mm, pure white background.',
  },
  {
    id: 'pan-card-india',
    country: 'India',
    name: 'India PAN Card Photo (25×35 mm)',
    widthMm: 25,
    heightMm: 35,
    widthPx: 295,
    heightPx: 413,
    defaultBg: '#FFFFFF',
    notes: '2.5×3.5 cm (under 50 KB, 200 DPI standard).',
  },
];

export interface PassportRenderOptions {
  standard: PassportCountryStandard;
  bgColor: string; // e.g. '#FFFFFF', '#B8D8D8', '#F0F0F0'
  sheetLayout: 'single' | '4x6-sheet' | 'a4-sheet';
  zoom: number; // 0.8 to 2.0
  offsetX: number; // -100 to 100
  offsetY: number; // -100 to 100
  addCuttingBorders?: boolean;
}

/**
 * Creates a single high-resolution passport photo canvas
 */
export function renderSinglePassportPhoto(
  img: HTMLImageElement,
  options: PassportRenderOptions
): HTMLCanvasElement {
  const { standard, bgColor, zoom, offsetX, offsetY, addCuttingBorders = true } = options;
  const canvas = document.createElement('canvas');
  canvas.width = standard.widthPx;
  canvas.height = standard.heightPx;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Canvas context error');

  // Fill background color
  ctx.fillStyle = bgColor;
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  // Compute scale and position to cover passport frame with user zoom & offset
  const imgAspect = img.naturalWidth / img.naturalHeight;
  const targetAspect = standard.widthPx / standard.heightPx;

  let drawW = standard.widthPx;
  let drawH = standard.heightPx;

  if (imgAspect > targetAspect) {
    drawH = standard.heightPx * zoom;
    drawW = drawH * imgAspect;
  } else {
    drawW = standard.widthPx * zoom;
    drawH = drawW / imgAspect;
  }

  const cx = standard.widthPx / 2 + (offsetX * standard.widthPx) / 100;
  const cy = standard.heightPx / 2 + (offsetY * standard.heightPx) / 100;

  const dx = cx - drawW / 2;
  const dy = cy - drawH / 2;

  ctx.drawImage(img, dx, dy, drawW, drawH);

  // Add optional cutting border
  if (addCuttingBorders) {
    ctx.strokeStyle = '#D1D5DB';
    ctx.lineWidth = 1;
    ctx.strokeRect(0, 0, canvas.width, canvas.height);
  }

  return canvas;
}

/**
 * Creates a 4x6 inch printable photo sheet containing 6 to 8 passport photos ready to print at home or pharmacy
 */
export function render4x6PrintSheet(
  singleCanvas: HTMLCanvasElement,
  standard: PassportCountryStandard
): HTMLCanvasElement {
  // 4x6 inches at 300 DPI = 1200 x 1800 px (or 1800 x 1200 landscape)
  const sheet = document.createElement('canvas');
  sheet.width = 1800;
  sheet.height = 1200;
  const ctx = sheet.getContext('2d');
  if (!ctx) throw new Error('Canvas context error');

  // Pure white photographic print background
  ctx.fillStyle = '#FFFFFF';
  ctx.fillRect(0, 0, sheet.width, sheet.height);

  const pW = singleCanvas.width;
  const pH = singleCanvas.height;

  // Calculate grid count (usually 2 rows of 4 or 2 rows of 3)
  const cols = Math.min(4, Math.floor((sheet.width - 80) / (pW + 20)));
  const rows = Math.min(2, Math.floor((sheet.height - 80) / (pH + 20)));

  const totalGridW = cols * pW + (cols - 1) * 30;
  const totalGridH = rows * pH + (rows - 1) * 30;

  const startX = (sheet.width - totalGridW) / 2;
  const startY = (sheet.height - totalGridH) / 2;

  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      const x = startX + c * (pW + 30);
      const y = startY + r * (pH + 30);
      ctx.drawImage(singleCanvas, x, y, pW, pH);

      // Thin scissors guide line
      ctx.strokeStyle = '#E5E7EB';
      ctx.lineWidth = 1;
      ctx.strokeRect(x, y, pW, pH);
    }
  }

  // Header tag on print border
  ctx.fillStyle = '#9CA3AF';
  ctx.font = '14px sans-serif';
  ctx.fillText(
    `SmoothConvert • 4x6" Print Sheet • ${standard.name} (${standard.widthMm}x${standard.heightMm}mm) • 300 DPI`,
    startX,
    sheet.height - 25
  );

  return sheet;
}
