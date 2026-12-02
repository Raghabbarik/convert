import { NextRequest, NextResponse } from 'next/server';

export const runtime = 'nodejs';

const CORS_HEADERS: Record<string, string> = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Methods': 'GET, HEAD, OPTIONS',
  'Access-Control-Allow-Headers': 'Content-Type',
};

const CODE_TO_EXT: Record<string, string> = {
  '1': 'webp',
  '2': 'pdf',
  '3': 'png',
  '4': 'jpg',
  '5': 'jpeg',
  '6': 'gif',
  '7': 'svg',
};

const MIME_BY_EXT: Record<string, string> = {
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

async function resolveTmpfilesDownloadUrl(id: string, safeName: string): Promise<string | null> {
  const pageUrl = `https://tmpfiles.org/${id}/${encodeURIComponent(safeName)}`;
  const pageRes = await fetch(pageUrl, {
    headers: { 'User-Agent': 'Mozilla/5.0 SmoothConvert/1.0' },
  });
  if (!pageRes.ok) return null;
  const html = await pageRes.text();
  const dlMatch = /https?:\/\/tmpfiles\.org\/dl\/[^"'\s<>]+/.exec(html);
  return dlMatch ? dlMatch[0] : null;
}

export async function OPTIONS() {
  return new NextResponse(null, { status: 204, headers: CORS_HEADERS });
}

export async function GET(req: NextRequest) {
  const code = String(req.nextUrl.searchParams.get('code') || '').trim();
  const rawName = String(req.nextUrl.searchParams.get('name') || 'document').trim();
  const safeName = rawName.replace(/[^a-zA-Z0-9._-]/g, '_') || 'document';

  if (!/^[A-Za-z0-9]{4,32}$/.test(code)) {
    return NextResponse.json({ error: 'Invalid short code' }, { status: 400, headers: CORS_HEADERS });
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
      return NextResponse.json({ error: 'File not found or expired' }, { status: 404, headers: CORS_HEADERS });
    }

    const upstream = await fetch(upstreamUrl, {
      headers: { 'User-Agent': 'SmoothConvert/1.0' },
      redirect: 'follow',
    });

    if (!upstream.ok) {
      return NextResponse.json(
        { error: 'File unavailable' },
        { status: upstream.status === 404 ? 404 : 502, headers: CORS_HEADERS }
      );
    }

    const upstreamType = (upstream.headers.get('content-type') || '').toLowerCase();
    if (upstreamType.includes('text/html') || upstreamType.includes('application/json')) {
      return NextResponse.json(
        { error: 'Upstream file expired or missing' },
        { status: 404, headers: CORS_HEADERS }
      );
    }

    const arrayBuffer = await upstream.arrayBuffer();
    const contentType = MIME_BY_EXT[inferredExt] || upstreamType || 'application/octet-stream';

    return new NextResponse(arrayBuffer, {
      status: 200,
      headers: {
        ...CORS_HEADERS,
        'Content-Type': contentType,
        'Content-Disposition': `inline; filename="${safeName}"`,
        'Cache-Control': 'public, max-age=86400, s-maxage=86400',
      },
    });
  } catch (err: any) {
    return NextResponse.json(
      { error: err?.message || 'Failed to fetch hosted file' },
      { status: 502, headers: CORS_HEADERS }
    );
  }
}
