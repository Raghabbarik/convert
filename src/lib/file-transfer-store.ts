// In-memory store for transferring files across client-side page navigations

let storedFile: File | null = null;

export function setTransferredFile(file: File) {
  storedFile = file;
}

export function getTransferredFile(): File | null {
  const f = storedFile;
  storedFile = null; // consume once
  return f;
}

export function peekTransferredFile(): File | null {
  return storedFile;
}
