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
      const res = await fetch(downloadUrl);
      const blob = await res.blob();
      const base64 = await new Promise<string>((resolve, reject) => {
        const reader = new FileReader();
        reader.onloadend = () => {
          const result = reader.result as string;
          const base64Data = result.includes(',') ? result.split(',')[1] : result;
          resolve(base64Data);
        };
        reader.onerror = reject;
        reader.readAsDataURL(blob);
      });

      androidDownloader.downloadBase64(base64, filename, blob.type || 'application/octet-stream');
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
