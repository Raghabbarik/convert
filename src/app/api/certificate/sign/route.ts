import { NextRequest, NextResponse } from 'next/server';
import QRCode from 'qrcode';
import { encodeCertificatePayload, FullCertificateInfo } from '@/lib/certificate-crypto';

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const { certNo, name, type, issueDate, authority, baseUrl } = body;

    if (!certNo || !name || !type || !issueDate) {
      return NextResponse.json(
        { error: 'Missing required certificate fields: certNo, name, type, and issueDate are mandatory.' },
        { status: 400 }
      );
    }

    const certInfo: FullCertificateInfo = {
      certNo: String(certNo).trim(),
      name: String(name).trim(),
      type: String(type).trim(),
      issueDate: String(issueDate).trim(),
      authority: authority ? String(authority).trim() : undefined,
    };

    const { compact, data, sig } = encodeCertificatePayload(certInfo);

    // Determine domain for verification URL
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

    // Clean up trailing slash
    origin = origin.replace(/\/+$/, '');

    // Construct the signed verification URL: <DOMAIN>/verify?data=<base64url_data>&sig=<hmac_signature>
    const verifyUrl = `${origin}/verify?data=${encodeURIComponent(data)}&sig=${encodeURIComponent(sig)}`;

    // Generate QR code using error correction level 'M' (15% error recovery)
    const qrCodeDataUrl = await QRCode.toDataURL(verifyUrl, {
      errorCorrectionLevel: 'M',
      margin: 1,
      width: 320,
      color: {
        dark: '#000000',
        light: '#ffffff',
      },
    });

    return NextResponse.json({
      success: true,
      data,
      sig,
      verifyUrl,
      qrCodeDataUrl,
      compact,
      certificate: certInfo,
    });
  } catch (error: any) {
    console.error('Error generating signed certificate QR code:', error);
    return NextResponse.json(
      { error: `Internal certificate signing error: ${error.message}` },
      { status: 500 }
    );
  }
}
