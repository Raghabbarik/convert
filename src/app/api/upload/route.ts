import { NextRequest, NextResponse } from 'next/server';

export const runtime = 'nodejs';

const CORS_HEADERS: Record<string, string> = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
  'Access-Control-Allow-Headers': 'Content-Type, X-File-Name, X-Mime-Type',
};

const EXT_TO_CODE: Record<string, string> = {
  webp: '1',
  pdf: '2',
  png: '3',
  jpg: '4',
  jpeg: '5',
  gif: '6',
  svg: '7',
};

function sanitizeFileName(raw: string | null, fallbackMime: string): string {
  const cleaned = String(raw || '')
    .replace(/[^a-zA-Z0-9._-]/g, '_')
    .slice(0, 64);
  if (cleaned) return cleaned;
  return fallbackMime === 'application/pdf' ? 'document.pdf' : 'image.webp';
}

function getExtCode(urlOrName: string, fallbackMime: string): string {
  const m = /\.([a-zA-Z0-9]+)(?:$|\?)/.exec(String(urlOrName || ''));
  const ext = (m ? m[1] : '').toLowerCase();
  if (EXT_TO_CODE[ext]) return EXT_TO_CODE[ext];
  return fallbackMime === 'application/pdf' ? '2' : '1';
}

export async function OPTIONS() {
  return new NextResponse(null, { status: 204, headers: CORS_HEADERS });
}

export async function POST(req: NextRequest) {
  try {
    const arrayBuffer = await req.arrayBuffer();
    if (!arrayBuffer || arrayBuffer.byteLength === 0) {
      return NextResponse.json(
        { ok: false, error: 'Empty file payload' },
        { status: 400, headers: CORS_HEADERS }
      );
    }

    if (arrayBuffer.byteLength > 4 * 1024 * 1024) {
      return NextResponse.json(
        { ok: false, error: 'File exceeds 4MB upload limit' },
        { status: 413, headers: CORS_HEADERS }
      );
    }

    const headerMime =
      req.headers.get('x-mime-type') ||
      req.headers.get('content-type') ||
      'application/octet-stream';
    const mimeType = headerMime.split(';')[0].trim();

    const headerName =
      req.headers.get('x-file-name') ||
      req.nextUrl.searchParams.get('name') ||
      '';
    let decodedName = headerName;
    try {
      decodedName = decodeURIComponent(decodedName);
    } catch {}
    const fileName = sanitizeFileName(decodedName, mimeType);
    const blob = new Blob([arrayBuffer], { type: mimeType });

    // 1. Primary: Catbox.moe (permanent direct CDN hosting)
    try {
      const fd = new FormData();
      fd.append('reqtype', 'fileupload');
      fd.append('fileToUpload', blob, fileName);

      const cbRes = await fetch('https://catbox.moe/user/api.php', {
        method: 'POST',
        body: fd,
        headers: { 'User-Agent': 'SmoothConvert/1.0' },
      });

      if (cbRes.ok) {
        const text = (await cbRes.text()).trim();
        const match = /^https:\/\/files\.catbox\.moe\/([A-Za-z0-9]+)\.([A-Za-z0-9]+)$/.exec(text);
        if (match) {
          const [, id, ext] = match;
          const extCode = EXT_TO_CODE[ext.toLowerCase()] || getExtCode(fileName, mimeType);
          const shortCode = `c${extCode}${id}`;
          return NextResponse.json(
            {
              ok: true,
              shortCode,
              rawUrl: text,
              publicUrl: `https://smoothconvert.vercel.app/${shortCode}/${encodeURIComponent(fileName)}`,
              provider: 'catbox',
            },
            { status: 200, headers: CORS_HEADERS }
          );
        }
      }
    } catch (e) {
      console.warn('Catbox upload error:', e);
    }

    // 2. Fallback: Uguu.se
    try {
      const fd = new FormData();
      fd.append('files[]', blob, fileName);

      const uRes = await fetch('https://uguu.se/upload', {
        method: 'POST',
        body: fd,
        headers: { 'User-Agent': 'SmoothConvert/1.0' },
      });

      if (uRes.ok) {
        const json = await uRes.json();
        const url = json?.files?.[0]?.url;
        const match = /^https:\/\/([a-z])\.uguu\.se\/([A-Za-z0-9]+)\.([A-Za-z0-9]+)$/.exec(String(url || ''));
        if (match) {
          const [, sub, id, ext] = match;
          const extCode = EXT_TO_CODE[ext.toLowerCase()] || getExtCode(fileName, mimeType);
          const shortCode = `u${sub}${extCode}${id}`;
          return NextResponse.json(
            {
              ok: true,
              shortCode,
              rawUrl: url,
              publicUrl: `https://smoothconvert.vercel.app/${shortCode}/${encodeURIComponent(fileName)}`,
              provider: 'uguu',
            },
            { status: 200, headers: CORS_HEADERS }
          );
        }
      }
    } catch (e) {
      console.warn('Uguu upload error:', e);
    }

    // 3. Fallback: tmpfiles.org
    try {
      const fd = new FormData();
      fd.append('file', blob, fileName);

      const tfRes = await fetch('https://tmpfiles.org/api/v1/upload', {
        method: 'POST',
        body: fd,
        headers: { 'User-Agent': 'SmoothConvert/1.0' },
      });

      if (tfRes.ok) {
        const json = await tfRes.json();
        const pageUrl = String(json?.data?.url || '');
        const match = /tmpfiles\.org\/(?:dl\/)?([A-Za-z0-9]+)\//.exec(pageUrl);
        if (match) {
          const shortCode = `t0${match[1]}`;
          return NextResponse.json(
            {
              ok: true,
              shortCode,
              rawUrl: pageUrl,
              publicUrl: `https://smoothconvert.vercel.app/${shortCode}/${encodeURIComponent(fileName)}`,
              provider: 'tmpfiles',
            },
            { status: 200, headers: CORS_HEADERS }
          );
        }
      }
    } catch (e) {
      console.warn('Tmpfiles upload error:', e);
    }

    return NextResponse.json(
      { ok: false, error: 'All upstream file hosts failed' },
      { status: 502, headers: CORS_HEADERS }
    );
  } catch (err: any) {
    return NextResponse.json(
      { ok: false, error: err?.message || 'Upload server error' },
      { status: 500, headers: CORS_HEADERS }
    );
  }
}
