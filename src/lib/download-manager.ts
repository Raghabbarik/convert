const MIME_BY_EXT: Record<string, string> = {
  pdf: 'application/pdf',
  zip: 'application/zip',
  jpg: 'image/jpeg',
  jpeg: 'image/jpeg',
  png: 'image/png',
  webp: 'image/webp',
  txt: 'text/plain',
  md: 'text/markdown',
  csv: 'text/csv',
  doc: 'application/msword',
  docx: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
  xlsx: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
  pptx: 'application/vnd.openxmlformats-officedocument.presentationml.presentation',
};

export function inferMimeType(filename: string, fallbackType?: string): string {
  const ext = filename.split('.').pop()?.toLowerCase() || '';
  if (ext && MIME_BY_EXT[ext]) return MIME_BY_EXT[ext];
  if (fallbackType && fallbackType !== 'application/octet-stream') return fallbackType;
  return 'application/pdf';
}

async function fetchUrlToBase64(url: string): Promise<{ base64: string; blob: Blob }> {
  const res = await fetch(url);
  const blob = await res.blob();
  const base64 = await new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onloadend = () => {
      const result = reader.result as string;
      resolve(result.includes(',') ? result.split(',')[1] : result);
    };
    reader.onerror = reject;
    reader.readAsDataURL(blob);
  });
  return { base64, blob };
}

/**
 * Universal client-side downloader supporting:
 * 1. Native Android APK via AndroidDownloader bridge (saves directly into /storage/emulated/0/Download/)
 * 2. Mobile browsers (Android Chrome, iOS Safari via octet-stream blob anchor)
 * 3. Desktop browsers (Native OS File System Access API or anchor download)
 */
export async function downloadFile(
  downloadUrl: string,
  filename: string,
  onNotify?: (msg: { title: string; description?: string }) => void
): Promise<boolean> {
  if (!downloadUrl) return false;

  // 1. Native Android APK Bridge Check
  const androidDownloader = typeof window !== 'undefined' ? (window as any).AndroidDownloader : null;
  if (androidDownloader && typeof androidDownloader.downloadBase64 === 'function') {
    try {
      const { base64, blob } = await fetchUrlToBase64(downloadUrl);
      androidDownloader.downloadBase64(base64, filename, inferMimeType(filename, blob.type));
      if (onNotify) {
        onNotify({
          title: '📥 Saved to Downloads Folder',
          description: `${filename} was saved directly into your device's Download storage.`,
        });
      }
      return true;
    } catch (e) {
      console.warn('Native download bridge failed, falling back to browser download', e);
    }
  }

  // 2. Mobile Browser Download
  const isMobile =
    typeof navigator !== 'undefined' &&
    /Android|webOS|iPhone|iPad|iPod|BlackBerry|IEMobile|Opera Mini/i.test(navigator.userAgent);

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

      if (onNotify) {
        onNotify({
          title: '📥 Downloading to Phone...',
          description: `Check your phone's notification bar or Chrome Downloads folder (${filename}).`,
        });
      }
      return true;
    } catch {
      const a = document.createElement('a');
      a.href = downloadUrl;
      a.download = filename;
      a.setAttribute('download', filename);
      document.body.appendChild(a);
      a.click();
      setTimeout(() => document.body.removeChild(a), 500);
      return true;
    }
  }

  // 3. Desktop: Try modern File System Access API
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

      if (onNotify) {
        onNotify({
          title: 'File Saved!',
          description: `${filename} was saved successfully to your device.`,
        });
      }
      return true;
    } catch (err: any) {
      if (err.name === 'AbortError') {
        return false;
      }
    }
  }

  // 4. Direct Anchor Fallback for Desktop
  const a = document.createElement('a');
  a.href = downloadUrl;
  a.download = filename;
  a.rel = 'noopener noreferrer';
  document.body.appendChild(a);
  a.click();
  setTimeout(() => {
    document.body.removeChild(a);
  }, 200);
  return true;
}

/**
 * Instant Share helper supporting:
 * 1. Native Android APK share sheet via AndroidDownloader.shareBase64 + FileProvider
 * 2. Web Share API (files + inferred exact MIME type so Chrome/Safari accept PDF/JPG/ZIP)
 * 3. Clean download fallback on desktop browsers that restrict file sharing
 */
export async function shareFile(
  downloadUrl: string,
  filename: string,
  onNotify?: (msg: { title: string; description?: string }) => void
): Promise<boolean> {
  if (!downloadUrl) return false;

  // 1. Native Android APK Share Sheet
  const androidDownloader = typeof window !== 'undefined' ? (window as any).AndroidDownloader : null;
  if (androidDownloader && typeof androidDownloader.shareBase64 === 'function') {
    try {
      const { base64, blob } = await fetchUrlToBase64(downloadUrl);
      androidDownloader.shareBase64(base64, filename, inferMimeType(filename, blob.type));
      return true;
    } catch (e) {
      console.warn('Native Android share bridge failed, falling back:', e);
    }
  }

  // 2. Web Share API with explicit MIME type
  try {
    const res = await fetch(downloadUrl);
    const rawBlob = await res.blob();
    const mimeType = inferMimeType(filename, rawBlob.type);
    const typedBlob = rawBlob.type === mimeType ? rawBlob : new Blob([rawBlob], { type: mimeType });
    const file = new File([typedBlob], filename, { type: mimeType });

    if (typeof navigator !== 'undefined' && typeof navigator.share === 'function') {
      const canShareFiles =
        typeof navigator.canShare !== 'function' || navigator.canShare({ files: [file] });
      if (canShareFiles) {
        await navigator.share({
          files: [file],
          title: filename,
          text: `Shared via SmoothConvert: ${filename}`,
        });
        onNotify?.({ title: 'Shared successfully!' });
        return true;
      }

      if (/^https?:\/\//i.test(downloadUrl)) {
        await navigator.share({
          title: filename,
          text: `Converted with SmoothConvert: ${filename}`,
          url: downloadUrl,
        });
        onNotify?.({ title: 'Link shared successfully!' });
        return true;
      }
    }
  } catch (err: any) {
    if (err?.name === 'AbortError') {
      return false;
    }
    console.warn('Web Share API failed or unsupported, saving locally:', err);
  }

  // 3. Fallback when browser blocks/lacks file sharing (e.g. desktop Firefox / non-HTTPS)
  await downloadFile(downloadUrl, filename);
  onNotify?.({
    title: 'Saved to Device',
    description: 'File downloaded! Direct app share sheet is supported on Android/iOS or compatible browsers.',
  });
  return true;
}

/**
 * Open converted file in native Android viewer or new browser tab
 */
export async function openConvertedFile(downloadUrl: string, filename: string): Promise<void> {
  if (!downloadUrl) return;
  const androidDownloader = typeof window !== 'undefined' ? (window as any).AndroidDownloader : null;
  if (androidDownloader && typeof androidDownloader.openBase64 === 'function') {
    try {
      const { base64, blob } = await fetchUrlToBase64(downloadUrl);
      androidDownloader.openBase64(base64, filename, inferMimeType(filename, blob.type));
      return;
    } catch (e) {
      console.warn('Native Android open bridge failed:', e);
    }
  }
  window.open(downloadUrl, '_blank', 'noopener,noreferrer');
}

/**
 * Open a remote HTTP/HTTPS URL directly in the external browser (Chrome tab on Android APK),
 * never trapping the user inside an in-app WebView tab.
 */
export function openInExternalBrowser(url: string): void {
  if (!url || typeof window === 'undefined') return;
  const androidDownloader = (window as any).AndroidDownloader;
  if (androidDownloader && typeof androidDownloader.openExternalUrl === 'function') {
    try {
      androidDownloader.openExternalUrl(url);
      return;
    } catch (e) {
      console.warn('Native Android external browser launch failed:', e);
    }
  }
  window.open(url, '_blank', 'noopener,noreferrer');
}
