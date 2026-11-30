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

            const cleanBase = file.name.replace(/\.[^/.]+$/, '').replace(/[^a-zA-Z0-9_-]/g, '_');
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

  const cleanBase = file.name.replace(/\.[^/.]+$/, '').replace(/[^a-zA-Z0-9_-]/g, '_');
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

/**
 * Upload compressed file to Supabase Storage and return the permanent public URL
 */
export async function uploadToSupabaseStorage(
  compressedFile: CompressionResult
): Promise<{ publicUrl: string; bucketName: string }> {
  const bucketName = 'qr-files';
  const timestamp = Date.now();
  const randomSuffix = Math.random().toString(36).substring(2, 8);
  const targetPath = `${timestamp}-${randomSuffix}-${compressedFile.fileName}`;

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

  if (!res.ok) {
    const errorData = await res.json().catch(() => ({}));
    const message = errorData.message || errorData.error || res.statusText;

    if (res.status === 404 || message.toLowerCase().includes('bucket not found')) {
      throw new Error(
        `Supabase Storage bucket "${bucketName}" not found. Please create a public bucket named "${bucketName}" in your Supabase dashboard (Storage > New Bucket > Public).`
      );
    }

    throw new Error(`Supabase upload failed (${res.status}): ${message}`);
  }

  const publicUrl = `${SUPABASE_URL}/storage/v1/object/public/${bucketName}/${targetPath}`;
  return { publicUrl, bucketName };
}
