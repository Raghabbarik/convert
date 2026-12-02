const CODE_TO_EXT = {
  '1': 'webp',
  '2': 'pdf',
  '3': 'png',
  '4': 'jpg',
  '5': 'jpeg',
  '6': 'gif',
  '7': 'svg',
};

const MIME_BY_EXT = {
  webp: 'image/webp',
  pdf: 'application/pdf',
  png: 'image/png',
  jpg: 'image/jpeg',
  jpeg: 'image/jpeg',
  gif: 'image/gif',
  svg: 'image/svg+xml',
};

const SUPABASE_URL =
  process.env.NEXT_PUBLIC_SUPABASE_URL || 'https://noiqfstrwwtgblyitsgo.supabase.co';

async function resolveTmpfilesDownloadUrl(id, safeName) {
  const pageUrl = `https://tmpfiles.org/${id}/${encodeURIComponent(safeName)}`;
  const pageRes = await fetch(pageUrl, {
    headers: { 'User-Agent': 'Mozilla/5.0 SmoothConvert/1.0' },
  });
  if (!pageRes.ok) return null;
  const html = await pageRes.text();
  const dlMatch = /https?:\/\/tmpfiles\.org\/dl\/[^"'\s<>]+/.exec(html);
  return dlMatch ? dlMatch[0] : null;
}

export default async function handler(req, res) {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET, HEAD, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type');

  if (req.method === 'OPTIONS') {
    return res.status(204).end();
  }

  const code = String(req.query?.code || '').trim();
  const rawName = String(req.query?.name || 'document').trim();
  const safeName = rawName.replace(/[^a-zA-Z0-9._-]/g, '_') || 'document';

  if (!/^[A-Za-z0-9]{4,32}$/.test(code)) {
    return res.status(400).json({ error: 'Invalid short code' });
  }

  let upstreamUrl = '';
  let inferredExt = (safeName.split('.').pop() || '').toLowerCase();

  const cbMatch = /^c([1-7])([A-Za-z0-9]+)$/.exec(code);
  const ugMatch = /^u([a-z])([1-7])([A-Za-z0-9]+)$/.exec(code);
  const tfNewMatch = /^t0([A-Za-z0-9]+)$/.exec(code);
  const tfOldMatch = /^tf(\d+)$/.exec(code);

  try {
    if (cbMatch) {
      const [, extCode, id] = cbMatch;
      const ext = CODE_TO_EXT[extCode] || 'webp';
      inferredExt = ext;
      upstreamUrl = `https://files.catbox.moe/${id}.${ext}`;
    } else if (ugMatch) {
      const [, sub, extCode, id] = ugMatch;
      const ext = CODE_TO_EXT[extCode] || 'webp';
      inferredExt = ext;
      upstreamUrl = `https://${sub}.uguu.se/${id}.${ext}`;
    } else if (tfNewMatch) {
      upstreamUrl = (await resolveTmpfilesDownloadUrl(tfNewMatch[1], safeName)) || '';
    } else if (tfOldMatch) {
      upstreamUrl = `https://tmpfiles.org/dl/${tfOldMatch[1]}/${safeName}`;
    } else {
      upstreamUrl = `${SUPABASE_URL}/storage/v1/object/public/qr-files/${code}/${safeName}`;
    }

    if (!upstreamUrl) {
      return res.status(404).json({ error: 'File not found or expired' });
    }

    const upstream = await fetch(upstreamUrl, {
      headers: { 'User-Agent': 'SmoothConvert/1.0' },
      redirect: 'follow',
    });

    if (!upstream.ok) {
      return res.status(upstream.status === 404 ? 404 : 502).json({ error: 'File unavailable' });
    }

    const upstreamType = (upstream.headers.get('content-type') || '').toLowerCase();
    if (upstreamType.includes('text/html') || upstreamType.includes('application/json')) {
      return res.status(404).json({ error: 'Upstream file expired or missing' });
    }

    const arrayBuffer = await upstream.arrayBuffer();
    const contentType = MIME_BY_EXT[inferredExt] || upstreamType || 'application/octet-stream';

    res.setHeader('Content-Type', contentType);
    res.setHeader('Content-Disposition', `inline; filename="${safeName}"`);
    res.setHeader('Cache-Control', 'public, max-age=86400, s-maxage=86400');
    return res.status(200).send(Buffer.from(arrayBuffer));
  } catch (err) {
    return res.status(502).json({ error: err?.message || 'Failed to fetch hosted file' });
  }
}
