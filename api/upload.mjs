export const config = {
  api: {
    bodyParser: false,
  },
};

const EXT_TO_CODE = {
  webp: '1',
  pdf: '2',
  png: '3',
  jpg: '4',
  jpeg: '5',
  gif: '6',
  svg: '7',
};

function sanitizeFileName(raw, fallbackMime) {
  const cleaned = String(raw || '')
    .replace(/[^a-zA-Z0-9._-]/g, '_')
    .slice(0, 64);
  if (cleaned) return cleaned;
  return fallbackMime === 'application/pdf' ? 'document.pdf' : 'image.webp';
}

function getExtCode(urlOrName, fallbackMime) {
  const m = /\.([a-zA-Z0-9]+)(?:$|\?)/.exec(String(urlOrName || ''));
  const ext = (m ? m[1] : '').toLowerCase();
  if (EXT_TO_CODE[ext]) return EXT_TO_CODE[ext];
  return fallbackMime === 'application/pdf' ? '2' : '1';
}

async function readRawBody(req) {
  if (Buffer.isBuffer(req.body)) return req.body;
  const chunks = [];
  let total = 0;
  const maxBytes = 4 * 1024 * 1024;
  for await (const chunk of req) {
    total += chunk.length;
    if (total > maxBytes) {
      throw new Error('File exceeds 4MB upload limit');
    }
    chunks.push(chunk);
  }
  return Buffer.concat(chunks);
}

export default async function handler(req, res) {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'POST, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type, X-File-Name, X-Mime-Type');

  if (req.method === 'OPTIONS') {
    return res.status(204).end();
  }

  if (req.method !== 'POST') {
    return res.status(405).json({ ok: false, error: 'Method not allowed' });
  }

  try {
    const rawBuffer = await readRawBody(req);
    if (!rawBuffer || rawBuffer.length === 0) {
      return res.status(400).json({ ok: false, error: 'Empty file payload' });
    }

    const headerMime = req.headers['x-mime-type'] || req.headers['content-type'] || 'application/octet-stream';
    const mimeType = String(headerMime).split(';')[0].trim();
    const headerName = req.headers['x-file-name'] || req.query?.name || '';
    let decodedName = String(headerName);
    try {
      decodedName = decodeURIComponent(decodedName);
    } catch {}
    const fileName = sanitizeFileName(decodedName, mimeType);
    const blob = new Blob([rawBuffer], { type: mimeType });

    // 1. Primary: Catbox.moe (permanent direct CDN hosting)
    try {
      const fd = new FormData();
      fd.append('reqtype', 'fileupload');
      fd.append('fileToUpload', blob, fileName);

      const cbRes = await fetch('https://catbox.moe/user/api.php', {
        method: 'POST',
        body: fd,
        headers: {
          'User-Agent': 'SmoothConvert/1.0',
        },
      });

      if (cbRes.ok) {
        const text = (await cbRes.text()).trim();
        const match = /^https:\/\/files\.catbox\.moe\/([A-Za-z0-9]+)\.([A-Za-z0-9]+)$/.exec(text);
        if (match) {
          const [, id, ext] = match;
          const extCode = EXT_TO_CODE[ext.toLowerCase()] || getExtCode(fileName, mimeType);
          const shortCode = `c${extCode}${id}`;
          return res.status(200).json({
            ok: true,
            shortCode,
            rawUrl: text,
            publicUrl: `https://smoothconvert.vercel.app/${shortCode}/${encodeURIComponent(fileName)}`,
            provider: 'catbox',
          });
        }
      }
    } catch (e) {
      console.warn('Catbox upload error:', e);
    }

    // 2. Fallback: Uguu.se (direct CDN)
    try {
      const fd = new FormData();
      fd.append('files[]', blob, fileName);

      const uRes = await fetch('https://uguu.se/upload', {
        method: 'POST',
        body: fd,
        headers: {
          'User-Agent': 'SmoothConvert/1.0',
        },
      });

      if (uRes.ok) {
        const json = await uRes.json();
        const url = json?.files?.[0]?.url;
        const match = /^https:\/\/([a-z])\.uguu\.se\/([A-Za-z0-9]+)\.([A-Za-z0-9]+)$/.exec(String(url || ''));
        if (match) {
          const [, sub, id, ext] = match;
          const extCode = EXT_TO_CODE[ext.toLowerCase()] || getExtCode(fileName, mimeType);
          const shortCode = `u${sub}${extCode}${id}`;
          return res.status(200).json({
            ok: true,
            shortCode,
            rawUrl: url,
            publicUrl: `https://smoothconvert.vercel.app/${shortCode}/${encodeURIComponent(fileName)}`,
            provider: 'uguu',
          });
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
        headers: {
          'User-Agent': 'SmoothConvert/1.0',
        },
      });

      if (tfRes.ok) {
        const json = await tfRes.json();
        const pageUrl = String(json?.data?.url || '');
        const match = /tmpfiles\.org\/(?:dl\/)?([A-Za-z0-9]+)\//.exec(pageUrl);
        if (match) {
          const shortCode = `t0${match[1]}`;
          return res.status(200).json({
            ok: true,
            shortCode,
            rawUrl: pageUrl,
            publicUrl: `https://smoothconvert.vercel.app/${shortCode}/${encodeURIComponent(fileName)}`,
            provider: 'tmpfiles',
          });
        }
      }
    } catch (e) {
      console.warn('Tmpfiles upload error:', e);
    }

    return res.status(502).json({ ok: false, error: 'All upstream file hosts failed' });
  } catch (err) {
    return res.status(500).json({ ok: false, error: err?.message || 'Upload server error' });
  }
}
