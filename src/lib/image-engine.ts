export interface ImageCompressionResult {
  dataUrl: string;
  blob: Blob;
  originalSize: number;
  compressedSize: number;
  reductionPercentage: number;
  width: number;
  height: number;
  format: string;
}

/**
 * Load image file into HTMLImageElement
 */
export function loadImageFromFile(file: File): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const url = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => {
      URL.revokeObjectURL(url);
      resolve(img);
    };
    img.onerror = (e) => {
      URL.revokeObjectURL(url);
      reject(new Error('Failed to load image file: ' + e));
    };
    img.src = url;
  });
}

/**
 * Convert Data URL to Blob
 */
export function dataUrlToBlob(dataUrl: string): Blob {
  const arr = dataUrl.split(',');
  const mimeMatch = arr[0].match(/:(.*?);/);
  const mime = mimeMatch ? mimeMatch[1] : 'image/jpeg';
  const bstr = atob(arr[1]);
  let n = bstr.length;
  const u8arr = new Uint8Array(n);
  while (n--) {
    u8arr[n] = bstr.charCodeAt(n);
  }
  return new Blob([u8arr], { type: mime });
}

/**
 * Compress an image by quality percentage (0.1 to 1.0)
 */
export async function compressImage(
  file: File,
  qualityPercentage = 75,
  targetFormat?: 'image/jpeg' | 'image/webp' | 'image/png',
  maxDimension?: number
): Promise<ImageCompressionResult> {
  const img = await loadImageFromFile(file);
  let width = img.width;
  let height = img.height;

  // Downscale if exceeds maxDimension
  if (maxDimension && (width > maxDimension || height > maxDimension)) {
    if (width > height) {
      height = Math.round((height * maxDimension) / width);
      width = maxDimension;
    } else {
      width = Math.round((width * maxDimension) / height);
      height = maxDimension;
    }
  }

  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Could not get canvas context');

  // Fill white for transparent images converted to JPEG
  const format = targetFormat || (file.type === 'image/png' ? 'image/png' : 'image/jpeg');
  if (format === 'image/jpeg') {
    ctx.fillStyle = '#FFFFFF';
    ctx.fillRect(0, 0, width, height);
  }

  ctx.drawImage(img, 0, 0, width, height);

  const quality = Math.max(0.05, Math.min(1, qualityPercentage / 100));
  const dataUrl = canvas.toDataURL(format, quality);
  const blob = dataUrlToBlob(dataUrl);

  const originalSize = file.size;
  const compressedSize = blob.size;
  const reductionPercentage = Math.round(((originalSize - compressedSize) / originalSize) * 100);

  return {
    dataUrl,
    blob,
    originalSize,
    compressedSize,
    reductionPercentage,
    width,
    height,
    format,
  };
}

/**
 * Compress image to a specific target file size using binary search
 */
export async function compressImageToTargetSize(
  file: File,
  targetBytes: number,
  format: 'image/jpeg' | 'image/webp' = 'image/jpeg'
): Promise<ImageCompressionResult> {
  const img = await loadImageFromFile(file);
  let width = img.width;
  let height = img.height;

  // If already smaller than target, return as-is or with light touch
  if (file.size <= targetBytes && (file.type === format || format === 'image/jpeg')) {
    const defaultRes = await compressImage(file, 90, format);
    if (defaultRes.compressedSize <= targetBytes) {
      return defaultRes;
    }
  }

  const canvas = document.createElement('canvas');
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Canvas context not available');

  // Step 1: Scale down if target is very small (e.g. < 50KB for huge 4K photo)
  if (targetBytes < 100 * 1024 && (width > 2000 || height > 2000)) {
    const scale = Math.sqrt((targetBytes * 2) / file.size);
    width = Math.max(600, Math.round(width * Math.min(scale, 0.8)));
    height = Math.max(400, Math.round(height * Math.min(scale, 0.8)));
  }

  canvas.width = width;
  canvas.height = height;

  if (format === 'image/jpeg') {
    ctx.fillStyle = '#FFFFFF';
    ctx.fillRect(0, 0, width, height);
  }
  ctx.drawImage(img, 0, 0, width, height);

  // Binary search for optimal quality
  let low = 0.05;
  let high = 0.98;
  let bestDataUrl = '';
  let bestBlob: Blob | null = null;

  for (let i = 0; i < 9; i++) {
    const mid = (low + high) / 2;
    const testUrl = canvas.toDataURL(format, mid);
    const testBlob = dataUrlToBlob(testUrl);

    if (testBlob.size <= targetBytes) {
      bestDataUrl = testUrl;
      bestBlob = testBlob;
      low = mid; // Try higher quality
    } else {
      high = mid; // Needs smaller size
    }
  }

  // If even lowest quality is too big, downscale dimension and re-try
  if (!bestBlob || bestBlob.size > targetBytes) {
    let scaleFactor = 0.75;
    while (scaleFactor >= 0.2) {
      canvas.width = Math.round(width * scaleFactor);
      canvas.height = Math.round(height * scaleFactor);
      if (format === 'image/jpeg') {
        ctx.fillStyle = '#FFFFFF';
        ctx.fillRect(0, 0, canvas.width, canvas.height);
      }
      ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
      const testUrl = canvas.toDataURL(format, 0.5);
      const testBlob = dataUrlToBlob(testUrl);
      if (testBlob.size <= targetBytes) {
        bestDataUrl = testUrl;
        bestBlob = testBlob;
        break;
      }
      scaleFactor -= 0.15;
    }
  }

  if (!bestBlob || !bestDataUrl) {
    // Return lowest possible
    bestDataUrl = canvas.toDataURL(format, 0.1);
    bestBlob = dataUrlToBlob(bestDataUrl);
  }

  const reductionPercentage = Math.round(((file.size - bestBlob.size) / file.size) * 100);

  return {
    dataUrl: bestDataUrl,
    blob: bestBlob,
    originalSize: file.size,
    compressedSize: bestBlob.size,
    reductionPercentage,
    width: canvas.width,
    height: canvas.height,
    format,
  };
}

/**
 * Convert Image format (JPG, PNG, WebP, BMP, etc.)
 */
export async function convertImageFormat(
  file: File,
  targetFormat: 'image/jpeg' | 'image/png' | 'image/webp',
  quality = 90
): Promise<ImageCompressionResult> {
  return compressImage(file, quality, targetFormat);
}

export interface ResizeOptions {
  width: number;
  height: number;
  format?: 'image/jpeg' | 'image/png' | 'image/webp';
  quality?: number;
}

/**
 * Resize Image by exact dimensions
 */
export async function resizeImage(
  file: File,
  options: ResizeOptions
): Promise<ImageCompressionResult> {
  const img = await loadImageFromFile(file);
  const canvas = document.createElement('canvas');
  canvas.width = Math.max(1, Math.round(options.width));
  canvas.height = Math.max(1, Math.round(options.height));
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Could not get canvas context');

  const format = options.format || (file.type === 'image/png' ? 'image/png' : 'image/jpeg');
  if (format === 'image/jpeg') {
    ctx.fillStyle = '#FFFFFF';
    ctx.fillRect(0, 0, canvas.width, canvas.height);
  }

  ctx.drawImage(img, 0, 0, canvas.width, canvas.height);

  const quality = Math.max(0.05, Math.min(1, (options.quality ?? 90) / 100));
  const dataUrl = canvas.toDataURL(format, quality);
  const blob = dataUrlToBlob(dataUrl);

  return {
    dataUrl,
    blob,
    originalSize: file.size,
    compressedSize: blob.size,
    reductionPercentage: Math.round(((file.size - blob.size) / file.size) * 100),
    width: canvas.width,
    height: canvas.height,
    format,
  };
}
