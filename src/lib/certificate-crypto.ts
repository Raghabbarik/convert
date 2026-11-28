import crypto from 'crypto';

// Strong fallback secret for local development if CERT_SECRET_KEY is not defined
const DEFAULT_SECRET = 'c8f93b5a14d2e7e0892c5716e23b8f04a6e872910d54c8e7b93a1f46d5c2e8a1';

/**
 * Compact payload representation to keep QR code size minimal for printed certificates:
 * c: Certificate Number (e.g. OBC/2026/04918)
 * n: Full Applicant Name
 * t: Certificate Type (e.g. OBC, Residence, Income, Merit)
 * d: Issue Date (YYYY-MM-DD)
 * a: Issuing Authority (optional abbreviated)
 */
export interface CompactCertPayload {
  c: string; // certNo
  n: string; // name
  t: string; // type
  d: string; // issueDate
  a?: string; // authority
}

export interface FullCertificateInfo {
  certNo: string;
  name: string;
  type: string;
  issueDate: string;
  authority?: string;
}

/**
 * Retrieves the cryptographic secret key.
 * This runs strictly on the server and is never sent to the client bundle.
 */
export function getSecretKey(): string {
  return process.env.CERT_SECRET_KEY || DEFAULT_SECRET;
}

/**
 * Encodes string to Base64URL (RFC 4648).
 */
export function toBase64Url(str: string): string {
  return Buffer.from(str, 'utf8')
    .toString('base64')
    .replace(/\+/g, '-')
    .replace(/\//g, '_')
    .replace(/=+$/, '');
}

/**
 * Decodes Base64URL string back to UTF-8.
 */
export function fromBase64Url(base64Url: string): string {
  let base64 = base64Url.replace(/-/g, '+').replace(/_/g, '/');
  while (base64.length % 4) {
    base64 += '=';
  }
  return Buffer.from(base64, 'base64').toString('utf8');
}

/**
 * Generates HMAC-SHA256 signature for data string using the secret key.
 */
export function signCertificateData(data: string, secretKey: string = getSecretKey()): string {
  return crypto
    .createHmac('sha256', secretKey)
    .update(data)
    .digest('hex');
}

/**
 * Verifies HMAC-SHA256 signature using timing-safe comparison.
 * Prevents timing attacks when validating certificate authenticity.
 */
export function verifyCertificateSignature(
  data: string,
  sig: string,
  secretKey: string = getSecretKey()
): boolean {
  if (!data || !sig) return false;
  try {
    const expectedSig = signCertificateData(data, secretKey);
    const sigBuffer = Buffer.from(sig, 'hex');
    const expectedBuffer = Buffer.from(expectedSig, 'hex');

    if (sigBuffer.length !== expectedBuffer.length) {
      return false;
    }

    return crypto.timingSafeEqual(sigBuffer, expectedBuffer);
  } catch (err) {
    console.error('Error during certificate signature verification:', err);
    return false;
  }
}

/**
 * Converts user-friendly certificate info to compact JSON and Base64URL string.
 */
export function encodeCertificatePayload(info: FullCertificateInfo): {
  compact: CompactCertPayload;
  data: string;
  sig: string;
} {
  const compact: CompactCertPayload = {
    c: info.certNo.trim(),
    n: info.name.trim(),
    t: info.type.trim(),
    d: info.issueDate.trim(),
  };

  if (info.authority && info.authority.trim()) {
    compact.a = info.authority.trim();
  }

  const jsonString = JSON.stringify(compact);
  const data = toBase64Url(jsonString);
  const sig = signCertificateData(data);

  return { compact, data, sig };
}

/**
 * Parses and verifies a certificate payload from data and sig.
 */
export function decodeAndVerifyCertificate(
  data: string,
  sig: string
): {
  isValid: boolean;
  certificate: FullCertificateInfo | null;
  error?: string;
} {
  if (!data || !sig) {
    return { isValid: false, certificate: null, error: 'Missing verification data or signature' };
  }

  const isValid = verifyCertificateSignature(data, sig);
  if (!isValid) {
    return { isValid: false, certificate: null, error: 'Signature mismatch. Document has been altered or tampered with.' };
  }

  try {
    const jsonStr = fromBase64Url(data);
    const compact: CompactCertPayload = JSON.parse(jsonStr);

    if (!compact.c || !compact.n || !compact.t || !compact.d) {
      return { isValid: false, certificate: null, error: 'Malformed certificate payload structure.' };
    }

    const certificate: FullCertificateInfo = {
      certNo: compact.c,
      name: compact.n,
      type: compact.t,
      issueDate: compact.d,
      authority: compact.a || 'Official Issuing Authority',
    };

    return { isValid: true, certificate };
  } catch (err: any) {
    return { isValid: false, certificate: null, error: `Failed to decode certificate payload: ${err.message}` };
  }
}
