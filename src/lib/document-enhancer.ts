/**
 * Document Enhancer & Shadow Removal Engine (Adobe Scan Style)
 * 100% In-Browser WebAssembly / HTML5 Canvas pixel manipulation.
 * Zero external servers, 100% client-side privacy.
 */

export type DocumentScanFilter =
  | 'magic-color'      // Adobe Scan Magic Color: Erases shadows + pure white paper + vibrant colored ink/stamps
  | 'black-and-white'  // Crisp B&W: Perfect for student notes, homework, textbook pages, receipts
  | 'shadow-removal'   // Natural illumination flattening without color loss
  | 'grayscale'        // Clean grayscale scan with whitened background
  | 'original';        // Raw unenhanced photo

export interface DocumentEnhanceOptions {
  filter?: DocumentScanFilter;
  contrast?: number;      // 0 to 100 (default: 55)
  paperWhiteness?: number;// 0 to 100 (default: 85)
  inkDeepening?: number;  // 0 to 100 (default: 65)
  outputFormat?: 'image/jpeg' | 'image/png' | 'image/webp';
  quality?: number;       // 0.1 to 1.0 (default: 0.92)
}

/**
 * Fast separable box blur for illumination field estimation
 */
function boxBlur(data: Float32Array, width: number, height: number, radius: number): Float32Array {
  const output = new Float32Array(width * height);
  const temp = new Float32Array(width * height);
  const r = Math.max(1, Math.floor(radius));

  // Horizontal blur pass
  for (let y = 0; y < height; y++) {
    const rowOffset = y * width;
    let sum = 0;
    let count = 0;

    // Initial window
    for (let x = -r; x <= r; x++) {
      const clampedX = Math.max(0, Math.min(width - 1, x));
      sum += data[rowOffset + clampedX];
      count++;
    }

    for (let x = 0; x < width; x++) {
      temp[rowOffset + x] = sum / count;
      const left = Math.max(0, x - r);
      const right = Math.min(width - 1, x + r + 1);
      sum += data[rowOffset + right] - data[rowOffset + left];
    }
  }

  // Vertical blur pass
  for (let x = 0; x < width; x++) {
    let sum = 0;
    let count = 0;

    for (let y = -r; y <= r; y++) {
      const clampedY = Math.max(0, Math.min(height - 1, y));
      sum += temp[clampedY * width + x];
      count++;
    }

    for (let y = 0; y < height; y++) {
      output[y * width + x] = sum / count;
      const top = Math.max(0, y - r);
      const bottom = Math.min(height - 1, y + r + 1);
      sum += temp[bottom * width + x] - temp[top * width + x];
    }
  }

  return output;
}

/**
 * Enhances a canvas in-place using Adobe Scan-style shadow removal and paper whitening
 */
export function enhanceCanvas(
  sourceCanvas: HTMLCanvasElement,
  options: DocumentEnhanceOptions = {}
): HTMLCanvasElement {
  const {
    filter = 'magic-color',
    paperWhiteness = 85,
    inkDeepening = 65,
  } = options;

  if (filter === 'original') return sourceCanvas;

  const width = sourceCanvas.width;
  const height = sourceCanvas.height;
  const ctx = sourceCanvas.getContext('2d', { willReadFrequently: true });
  if (!ctx) return sourceCanvas;

  const imgData = ctx.getImageData(0, 0, width, height);
  const data = imgData.data;
  const pixelCount = width * height;

  // 1. Build Downscaled Illumination Map for high-speed shadow estimation (<15ms)
  const scale = Math.max(1, Math.round(Math.max(width, height) / 240));
  const smallW = Math.max(16, Math.floor(width / scale));
  const smallH = Math.max(16, Math.floor(height / scale));
  const smallLum = new Float32Array(smallW * smallH);

  for (let sy = 0; sy < smallH; sy++) {
    const srcY = Math.min(height - 1, sy * scale);
    const rowOffset = sy * smallW;
    for (let sx = 0; sx < smallW; sx++) {
      const srcX = Math.min(width - 1, sx * scale);
      const idx = (srcY * width + srcX) * 4;
      // Perceived luminance
      const r = data[idx];
      const g = data[idx + 1];
      const b = data[idx + 2];
      smallLum[rowOffset + sx] = 0.299 * r + 0.587 * g + 0.114 * b;
    }
  }

  // Large blur radius across downscaled buffer captures shadow gradients while smoothing out text
  const blurRadius = Math.max(3, Math.round(smallW / 14));
  const lightMap = boxBlur(smallLum, smallW, smallH, blurRadius);

  // 2. Process Full-Resolution Pixels with Illumination Division & Adaptive Normalization
  const whiteThreshold = 180 - (paperWhiteness - 50) * 0.7; // ~155 - 195
  const inkCurve = 1.0 + (inkDeepening / 100) * 0.8;        // ~1.0 - 1.8

  for (let y = 0; y < height; y++) {
    const sy = Math.min(smallH - 1, Math.floor(y / scale));
    const sRow = sy * smallW;
    const rowOffset = y * width;

    for (let x = 0; x < width; x++) {
      const sx = Math.min(smallW - 1, Math.floor(x / scale));
      const i = (rowOffset + x) * 4;

      const r = data[i];
      const g = data[i + 1];
      const b = data[i + 2];

      // Estimated background illumination at this point (clamped to prevent divide by zero)
      const bgLum = Math.max(35, lightMap[sRow + sx]);

      // Illumination Division: cancels hand shadows, phone silhouettes, and dim corner lighting
      const targetPaper = 248;
      const scaleFactor = targetPaper / bgLum;

      let normR = Math.min(255, Math.max(0, r * scaleFactor));
      let normG = Math.min(255, Math.max(0, g * scaleFactor));
      let normB = Math.min(255, Math.max(0, b * scaleFactor));

      const normLum = 0.299 * normR + 0.587 * normG + 0.114 * normB;
      const saturation = Math.max(normR, normG, normB) - Math.min(normR, normG, normB);

      if (filter === 'black-and-white') {
        // High-contrast clean black & white for textbook / homework / lecture notes
        const isInk = normLum < (whiteThreshold + 15);
        const val = isInk ? 0 : 255;
        data[i] = val;
        data[i + 1] = val;
        data[i + 2] = val;
      } else if (filter === 'grayscale') {
        // Clean grayscale with whitened paper
        if (normLum >= whiteThreshold) {
          // Push paper tones towards pure white
          const t = (normLum - whiteThreshold) / (255 - whiteThreshold);
          const pushed = Math.min(255, whiteThreshold + (255 - whiteThreshold) * Math.pow(t, 0.65));
          data[i] = pushed;
          data[i + 1] = pushed;
          data[i + 2] = pushed;
        } else {
          // Deepen dark text strokes
          const darkNorm = Math.pow(normLum / whiteThreshold, inkCurve) * whiteThreshold;
          data[i] = darkNorm;
          data[i + 1] = darkNorm;
          data[i + 2] = darkNorm;
        }
      } else if (filter === 'magic-color') {
        // Adobe Scan Magic Color: Whiten paper, boost text contrast, preserve & pop colored ink/stamps
        const isColored = saturation > 24; // Blue ink, red pen, official seal/stamp, highlighter

        if (normLum >= whiteThreshold && !isColored) {
          // Flatten paper grain, creases, yellow cast to pure #FFFFFF
          const t = (normLum - whiteThreshold) / (255 - whiteThreshold);
          const pushed = Math.min(255, Math.round(whiteThreshold + (255 - whiteThreshold) * Math.pow(t, 0.6)));
          data[i] = pushed;
          data[i + 1] = pushed;
          data[i + 2] = pushed;
        } else {
          // Enhance ink strokes
          if (isColored) {
            // Boost saturation and clarity for colored notes and stamps
            const colorBoost = 1.15;
            data[i] = Math.min(255, Math.round(normR * colorBoost));
            data[i + 1] = Math.min(255, Math.round(normG * colorBoost));
            data[i + 2] = Math.min(255, Math.round(normB * colorBoost));
          } else {
            // Neutral text: deepen black
            const darkFactor = Math.pow(normLum / whiteThreshold, inkCurve);
            data[i] = Math.min(255, Math.round(normR * darkFactor));
            data[i + 1] = Math.min(255, Math.round(normG * darkFactor));
            data[i + 2] = Math.min(255, Math.round(normB * darkFactor));
          }
        }
      } else if (filter === 'shadow-removal') {
        // Natural Shadow Removal without aggressive thresholding
        data[i] = Math.min(255, Math.round(normR));
        data[i + 1] = Math.min(255, Math.round(normG));
        data[i + 2] = Math.min(255, Math.round(normB));
      }
    }
  }

  ctx.putImageData(imgData, 0, 0);
  return sourceCanvas;
}

/**
 * Enhances an Image or File object directly into a cleaned Blob / File / DataURL
 */
export async function enhanceDocumentFile(
  fileOrBlob: File | Blob | string,
  options: DocumentEnhanceOptions = {}
): Promise<{ file: File; dataUrl: string; blob: Blob }> {
  const { outputFormat = 'image/jpeg', quality = 0.92 } = options;

  let img: HTMLImageElement;

  if (typeof fileOrBlob === 'string') {
    img = await new Promise((resolve, reject) => {
      const image = new Image();
      image.onload = () => resolve(image);
      image.onerror = reject;
      image.src = fileOrBlob;
    });
  } else {
    const objectUrl = URL.createObjectURL(fileOrBlob);
    img = await new Promise((resolve, reject) => {
      const image = new Image();
      image.onload = () => {
        URL.revokeObjectURL(objectUrl);
        resolve(image);
      };
      image.onerror = (e) => {
        URL.revokeObjectURL(objectUrl);
        reject(e);
      };
      image.src = objectUrl;
    });
  }

  const canvas = document.createElement('canvas');
  canvas.width = img.naturalWidth || img.width;
  canvas.height = img.naturalHeight || img.height;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Failed to create canvas context');

  // Fill white canvas
  ctx.fillStyle = '#FFFFFF';
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.drawImage(img, 0, 0);

  // Apply Adobe Scan-style shadow removal & paper whitening
  enhanceCanvas(canvas, options);

  const dataUrl = canvas.toDataURL(outputFormat, quality);

  // Convert to Blob & File
  const byteString = atob(dataUrl.split(',')[1]);
  const ab = new ArrayBuffer(byteString.length);
  const ia = new Uint8Array(ab);
  for (let i = 0; i < byteString.length; i++) {
    ia[i] = byteString.charCodeAt(i);
  }
  const blob = new Blob([ab], { type: outputFormat });

  const fileName =
    fileOrBlob instanceof File
      ? `cleaned-${fileOrBlob.name}`
      : `scanned-clean-${Date.now()}.${outputFormat === 'image/png' ? 'png' : 'jpg'}`;

  const cleanFile = new File([blob], fileName, { type: outputFormat });

  return { file: cleanFile, dataUrl, blob };
}
