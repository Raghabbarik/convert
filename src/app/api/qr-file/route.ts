import { NextRequest, NextResponse } from 'next/server';
import { saveQrFile, getQrFile } from '@/lib/qr-file-store';

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const { name, type, size, dataUrl, baseUrl } = body;

    if (!dataUrl || !name) {
      return NextResponse.json(
        { error: 'File dataUrl and name are required.' },
        { status: 400 }
      );
    }

    const id = await saveQrFile({
      name: String(name).slice(0, 200),
      type: String(type || 'application/octet-stream'),
      size: Number(size) || 0,
      dataUrl: String(dataUrl),
    });

    // Determine domain for link
    let origin = baseUrl;
    if (!origin) {
      const host = req.headers.get('host');
      const proto = req.headers.get('x-forwarded-proto') || 'https';
      if (host) {
        origin = `${proto}://${host}`;
      } else {
        origin = 'https://smoothconvert.vercel.app';
      }
    }
    origin = origin.replace(/\/+$/, '');

    const fileUrl = `${origin}/f/${id}`;

    return NextResponse.json({
      success: true,
      id,
      url: fileUrl,
      name,
      size,
    });
  } catch (err: any) {
    console.error('Error saving QR file:', err);
    return NextResponse.json(
      { error: err.message || 'Failed to process file upload.' },
      { status: 500 }
    );
  }
}

export async function GET(req: NextRequest) {
  try {
    const { searchParams } = new URL(req.url);
    const id = searchParams.get('id');

    if (!id) {
      return NextResponse.json({ error: 'File ID is required' }, { status: 400 });
    }

    const file = await getQrFile(id);
    if (!file) {
      return NextResponse.json({ error: 'File not found or expired' }, { status: 404 });
    }

    return NextResponse.json({ file });
  } catch (err: any) {
    console.error('Error retrieving QR file:', err);
    return NextResponse.json(
      { error: err.message || 'Failed to retrieve file' },
      { status: 500 }
    );
  }
}
