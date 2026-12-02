/**
 * Supabase Storage & Client-Side Image/PDF Compression for QR Converter
 *
 * Technology to minimize storage:
 * 1. Client-Side Canvas WebP / JPEG Compression:
 *    - Downscales high-resolution camera photos (e.g. 4000x3000, 8MB) to max 1280px.
 *    - Encodes with WebP quality 0.75 (saving 95% - 98% of storage bandwidth).
 * 2. Strict 2MB File Guard:
 *    - Rejects oversized files (> 2MB) before upload to protect free tier storage quotas.
 */

export const SUPABASE_URL =
  process.env.NEXT_PUBLIC_SUPABASE_URL || 'https://noiqfstrwwtgblyitsgo.supabase.co';
export const SUPABASE_KEY =
  process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY ||
  'sb_publishable_P9CeB40MXPpgUQj-xOHYxw_4TJDQBGm';

export const MAX_ALLOWED_FILE_BYTES = 2 * 1024 * 1024; // 2 MB limit

export interface CompressionResult {
  blob: Blob;
  originalSize: number;
  compressedSize: number;
  fileName: string;
  mimeType: string;
  savingsPercent: number;
}

/**
 * Compress an image file client-side to modern WebP with max 1280px bounds
 */
export async function compressImageForStorage(file: File): Promise<CompressionResult> {
  const originalSize = file.size;

  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = (e) => {
      const img = new Image();
      img.onload = () => {
        // Calculate proportional dimensions (max 1280px width or height)
        const maxDim = 1280;
        let width = img.width;
        let height = img.height;

        if (width > maxDim || height > maxDim) {
          if (width > height) {
            height = Math.round((height * maxDim) / width);
            width = maxDim;
          } else {
            width = Math.round((width * maxDim) / height);
            height = maxDim;
          }
        }

        const canvas = document.createElement('canvas');
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          return reject(new Error('Canvas context not available for compression'));
        }

        // Draw image onto canvas
        ctx.drawImage(img, 0, 0, width, height);

        // Convert to WebP format at 0.75 quality for maximum compression efficiency
        canvas.toBlob(
          (blob) => {
            if (!blob) {
              return reject(new Error('Image compression failed'));
            }

            const cleanBase = file.name.replace(/\.[^/.]+$/, '').replace(/[^a-zA-Z0-9_-]/g, '_').slice(0, 48) || 'image';
            const compressedFileName = `${cleanBase}.webp`;
            const savings = Math.max(0, Math.round(((originalSize - blob.size) / originalSize) * 100));

            resolve({
              blob,
              originalSize,
              compressedSize: blob.size,
              fileName: compressedFileName,
              mimeType: 'image/webp',
              savingsPercent: savings,
            });
          },
          'image/webp',
          0.75
        );
      };
      img.onerror = () => reject(new Error('Failed to load image for compression'));
      img.src = e.target?.result as string;
    };
    reader.onerror = () => reject(new Error('Failed to read image file'));
    reader.readAsDataURL(file);
  });
}

/**
 * Validate and prepare a PDF file for cloud QR storage
 */
export async function preparePdfForStorage(file: File): Promise<CompressionResult> {
  if (file.size > MAX_ALLOWED_FILE_BYTES) {
    throw new Error(
      `PDF size (${(file.size / (1024 * 1024)).toFixed(1)}MB) exceeds the 2MB limit. Only small PDFs are accepted to optimize storage.`
    );
  }

  const cleanBase = file.name.replace(/\.[^/.]+$/, '').replace(/[^a-zA-Z0-9_-]/g, '_').slice(0, 48) || 'document';
  const safeFileName = `${cleanBase}.pdf`;

  return {
    blob: file,
    originalSize: file.size,
    compressedSize: file.size,
    fileName: safeFileName,
    mimeType: 'application/pdf',
    savingsPercent: 0,
  };
}

export interface UploadResult {
  publicUrl: string;       // Clean branded viewer URL (https://smoothconvert.vercel.app/view?doc=...)
  rawStorageUrl: string;   // Underlying storage URL
  provider: 'supabase' | 'cloud';
}

const BASE62_CHARS = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789';

/**
 * Generates an 8-character Base62 short code (e.g. tJXJx0ZB)
 */
export function generateShortCode(length = 8): string {
  let code = '';
  if (typeof crypto !== 'undefined' && crypto.getRandomValues) {
    const bytes = new Uint8Array(length);
    crypto.getRandomValues(bytes);
    for (let i = 0; i < length; i++) {
      code += BASE62_CHARS[bytes[i] % BASE62_CHARS.length];
    }
  } else {
    for (let i = 0; i < length; i++) {
      code += BASE62_CHARS[Math.floor(Math.random() * BASE62_CHARS.length)];
    }
  }
  // Reserve "tf*" prefix exclusively for tmpfiles fallback URLs
  if (code.startsWith('tf')) {
    code = 's' + code.slice(1);
  }
  return code;
}

const CODE_TO_EXT: Record<string, string> = {
  '1': 'webp',
  '2': 'pdf',
  '3': 'png',
  '4': 'jpg',
  '5': 'jpeg',
  '6': 'gif',
  '7': 'svg',
};

/**
 * Resolves a short path (<shortCode>/<fileName>) back to the underlying file URL
 * routed through the CORS-safe SmoothConvert /api/file proxy (with direct CDN fallback).
 */
export function resolveShortUrlToStorage(shortCode: string, fileName: string): {
  url: string;
  fallbackUrl?: string;
  fileName: string;
  mimeType: string;
} {
  const safeName = fileName || 'document';
  const lower = safeName.toLowerCase();
  const mimeType = lower.endsWith('.pdf')
    ? 'application/pdf'
    : lower.endsWith('.png')
    ? 'image/png'
    : lower.endsWith('.jpg') || lower.endsWith('.jpeg')
    ? 'image/jpeg'
    : 'image/webp';

  const encodedName = encodeURIComponent(safeName);
  const proxyBase =
    typeof window !== 'undefined' && window.location.origin.startsWith('https://smoothconvert')
      ? window.location.origin
      : 'https://smoothconvert.vercel.app';
  const proxyUrl = `${proxyBase}/api/file?code=${encodeURIComponent(shortCode)}&name=${encodedName}`;

  const cbMatch = /^c([1-7])([A-Za-z0-9]+)$/.exec(shortCode);
  if (cbMatch) {
    const ext = CODE_TO_EXT[cbMatch[1]] || 'webp';
    return {
      url: proxyUrl,
      fallbackUrl: `https://files.catbox.moe/${cbMatch[2]}.${ext}`,
      fileName: safeName,
      mimeType: ext === 'pdf' ? 'application/pdf' : mimeType,
    };
  }

  const ugMatch = /^u([a-z])([1-7])([A-Za-z0-9]+)$/.exec(shortCode);
  if (ugMatch) {
    const ext = CODE_TO_EXT[ugMatch[2]] || 'webp';
    return {
      url: proxyUrl,
      fallbackUrl: `https://${ugMatch[1]}.uguu.se/${ugMatch[3]}.${ext}`,
      fileName: safeName,
      mimeType: ext === 'pdf' ? 'application/pdf' : mimeType,
    };
  }

  const tfNewMatch = /^t0([A-Za-z0-9]+)$/.exec(shortCode);
  if (tfNewMatch) {
    return {
      url: proxyUrl,
      fileName: safeName,
      mimeType,
    };
  }

  const tfMatch = /^tf(\d+)$/.exec(shortCode);
  if (tfMatch) {
    return {
      url: proxyUrl,
      fallbackUrl: `https://tmpfiles.org/dl/${tfMatch[1]}/${safeName}`,
      fileName: safeName,
      mimeType,
    };
  }

  return {
    url: `${SUPABASE_URL}/storage/v1/object/public/qr-files/${shortCode}/${safeName}`,
    fallbackUrl: proxyUrl,
    fileName: safeName,
    mimeType,
  };
}

/**
 * Creates a clean short branded URL: https://smoothconvert.vercel.app/<shortCode>/<fileName>
 * (with backwards-compatible fallback if rawStorageUrl doesn't match deterministic paths)
 */
export function createBrandedViewerUrl(
  rawStorageUrl: string,
  fileName: string,
  mimeType: string,
  shortCode?: string
): string {
  if (shortCode) {
    return `https://smoothconvert.vercel.app/${shortCode}/${encodeURIComponent(fileName)}`;
  }
  try {
    const payload = JSON.stringify({ u: rawStorageUrl, n: fileName, t: mimeType });
    const token = typeof window !== 'undefined'
      ? btoa(unescape(encodeURIComponent(payload))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '')
      : Buffer.from(payload).toString('base64url');
    return `https://smoothconvert.vercel.app/view?doc=${token}`;
  } catch {
    return rawStorageUrl;
  }
}

/**
 * Decodes legacy ?doc= viewer tokens back to file metadata
 */
export function decodeBrandedViewerToken(token: string): { url: string; fileName: string; mimeType: string } | null {
  try {
    let base64 = token.replace(/-/g, '+').replace(/_/g, '/');
    while (base64.length % 4) base64 += '=';
    const jsonStr = typeof window !== 'undefined'
      ? decodeURIComponent(escape(atob(base64)))
      : Buffer.from(base64, 'base64').toString('utf8');
    const data = JSON.parse(jsonStr);
    if (!data.u) return null;
    return { url: data.u, fileName: data.n || 'document', mimeType: data.t || 'image/webp' };
  } catch {
    return null;
  }
}

/**
 * Upload compressed file via SmoothConvert API (permanent Catbox -> Uguu -> Tmpfiles),
 * with Supabase Storage & direct tmpfiles fallbacks, returning a clean short link:
 * https://smoothconvert.vercel.app/<shortCode>/<filename>
 */
export async function uploadFileForQrCode(
  compressedFile: CompressionResult
): Promise<UploadResult> {
  const shortCode = generateShortCode(8);
  let resolvedShortCode = shortCode;
  let rawUrl = '';
  let provider: 'supabase' | 'cloud' = 'cloud';

  // 1. Primary: SmoothConvert CORS-safe Upload Proxy -> Catbox.moe (permanent) / Uguu / Tmpfiles
  try {
    const apiBase =
      typeof window !== 'undefined' && window.location.origin.startsWith('https://smoothconvert')
        ? window.location.origin
        : 'https://smoothconvert.vercel.app';

    const apiRes = await fetch(`${apiBase}/api/upload?name=${encodeURIComponent(compressedFile.fileName)}`, {
      method: 'POST',
      headers: {
        'Content-Type': compressedFile.mimeType || 'application/octet-stream',
        'X-File-Name': encodeURIComponent(compressedFile.fileName),
        'X-Mime-Type': compressedFile.mimeType || 'application/octet-stream',
      },
      body: compressedFile.blob,
    });

    if (apiRes.ok) {
      const data = await apiRes.json();
      if (data?.ok && data?.shortCode && data?.publicUrl) {
        return {
          publicUrl: data.publicUrl,
          rawStorageUrl: data.rawUrl || data.publicUrl,
          provider: 'cloud',
        };
      }
    }
  } catch (proxyErr) {
    console.warn('SmoothConvert upload proxy unavailable, trying fallback storage:', proxyErr);
  }

  // 2. Try Supabase Storage using deterministic <shortCode>/<fileName>
  try {
    const bucketName = 'qr-files';
    const targetPath = `${shortCode}/${compressedFile.fileName}`;
    const uploadEndpoint = `${SUPABASE_URL}/storage/v1/object/${bucketName}/${targetPath}`;

    const res = await fetch(uploadEndpoint, {
      method: 'POST',
      headers: {
        apikey: SUPABASE_KEY,
        Authorization: `Bearer ${SUPABASE_KEY}`,
        'Content-Type': compressedFile.mimeType,
        'x-upsert': 'true',
      },
      body: compressedFile.blob,
    });

    if (res.ok) {
      rawUrl = `${SUPABASE_URL}/storage/v1/object/public/${bucketName}/${targetPath}`;
      provider = 'supabase';
    } else {
      console.warn(`Supabase storage responded with status ${res.status}, initiating cloud fallback...`);
    }
  } catch (supabaseErr) {
    console.warn('Supabase storage not accessible, switching to backup cloud storage:', supabaseErr);
  }

  // 3. Direct tmpfiles.org fallback
  if (!rawUrl) {
    try {
      const formData = new FormData();
      formData.append('file', compressedFile.blob, compressedFile.fileName);

      const res = await fetch('https://tmpfiles.org/api/v1/upload', {
        method: 'POST',
        body: formData,
      });

      if (res.ok) {
        const json = await res.json();
        if (json?.data?.url) {
          rawUrl = String(json.data.url);
          const idMatch = rawUrl.match(/tmpfiles\.org\/(?:dl\/)?([A-Za-z0-9]+)\//);
          if (idMatch) {
            resolvedShortCode = `t0${idMatch[1]}`;
          }
          provider = 'cloud';
        }
      }
    } catch (fallbackErr) {
      console.warn('Cloud fallback storage error:', fallbackErr);
    }
  }

  if (!rawUrl) {
    throw new Error('Could not upload file to cloud storage right now. Please check your internet connection and try again.');
  }

  const brandedUrl = createBrandedViewerUrl(rawUrl, compressedFile.fileName, compressedFile.mimeType, resolvedShortCode);

  return {
    publicUrl: brandedUrl,
    rawStorageUrl: rawUrl,
    provider,
  };
}

export async function uploadToSupabaseStorage(
  compressedFile: CompressionResult
): Promise<{ publicUrl: string; bucketName: string }> {
  const result = await uploadFileForQrCode(compressedFile);
  return { publicUrl: result.publicUrl, bucketName: 'qr-files' };
}
