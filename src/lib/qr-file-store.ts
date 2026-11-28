import fs from 'fs';
import path from 'path';
import os from 'os';
import crypto from 'crypto';

export interface StoredQrFile {
  id: string;
  name: string;
  type: string;
  size: number;
  dataUrl: string;
  createdAt: number;
}

// In-memory cache for fast lookups
const memoryCache = new Map<string, StoredQrFile>();

function getStorageDir(): string {
  const dir = path.join(os.tmpdir(), 'smoothconvert-qr-files');
  if (!fs.existsSync(dir)) {
    try {
      fs.mkdirSync(dir, { recursive: true });
    } catch {
      // fallback
    }
  }
  return dir;
}

/**
 * Save an uploaded file for QR code sharing.
 * Stored in memory and backed by OS temp directory.
 */
export async function saveQrFile(file: {
  name: string;
  type: string;
  size: number;
  dataUrl: string;
}): Promise<string> {
  const id = crypto.randomBytes(5).toString('hex'); // 10 chars, e.g. 'a8f3b9c1d2'
  const record: StoredQrFile = {
    id,
    name: file.name,
    type: file.type || 'application/octet-stream',
    size: file.size,
    dataUrl: file.dataUrl,
    createdAt: Date.now(),
  };

  // Cache in memory
  memoryCache.set(id, record);

  // Persist to disk in OS temp directory
  try {
    const dir = getStorageDir();
    const filePath = path.join(dir, `${id}.json`);
    fs.writeFileSync(filePath, JSON.stringify(record), 'utf8');
  } catch (err) {
    console.warn('Could not persist QR file to disk, relying on in-memory store:', err);
  }

  return id;
}

/**
 * Retrieve a stored file by its unique ID.
 */
export async function getQrFile(id: string): Promise<StoredQrFile | null> {
  if (!id || typeof id !== 'string') return null;

  // Sanitize id to prevent path traversal
  const cleanId = id.replace(/[^a-zA-Z0-9_-]/g, '');
  if (!cleanId) return null;

  // 1. Check memory cache first
  if (memoryCache.has(cleanId)) {
    return memoryCache.get(cleanId)!;
  }

  // 2. Check disk in OS temp directory
  try {
    const dir = getStorageDir();
    const filePath = path.join(dir, `${cleanId}.json`);
    if (fs.existsSync(filePath)) {
      const content = fs.readFileSync(filePath, 'utf8');
      const record = JSON.parse(content) as StoredQrFile;
      memoryCache.set(cleanId, record);
      return record;
    }
  } catch (err) {
    console.warn('Failed reading QR file from disk:', err);
  }

  return null;
}
