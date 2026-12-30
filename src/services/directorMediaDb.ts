/**
 * IndexedDB storage for user-captured Director Mode photos & video clips.
 * Keeps large binary blobs out of localStorage while persisting across reloads
 * and working 100% offline in the PWA.
 */

const DB_NAME = 'dmt-director-media-v1';
const STORE_NAME = 'clips';
const DB_VERSION = 1;

// In-memory fallback for non-browser / test environments
const memoryBlobs = new Map<string, Blob>();

function openDb(): Promise<IDBDatabase | null> {
  if (typeof indexedDB === 'undefined') {
    return Promise.resolve(null);
  }
  return new Promise((resolve) => {
    try {
      const req = indexedDB.open(DB_NAME, DB_VERSION);
      req.onupgradeneeded = () => {
        const db = req.result;
        if (!db.objectStoreNames.contains(STORE_NAME)) {
          db.createObjectStore(STORE_NAME);
        }
      };
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => resolve(null);
    } catch {
      resolve(null);
    }
  });
}

export async function saveDirectorMediaBlob(id: string, blob: Blob): Promise<void> {
  memoryBlobs.set(id, blob);
  const db = await openDb();
  if (!db) return;

  await new Promise<void>((resolve) => {
    try {
      const tx = db.transaction(STORE_NAME, 'readwrite');
      tx.objectStore(STORE_NAME).put(blob, id);
      tx.oncomplete = () => resolve();
      tx.onerror = () => resolve();
    } catch {
      resolve();
    }
  });
}

export async function getDirectorMediaBlob(id: string): Promise<Blob | null> {
  const cached = memoryBlobs.get(id);
  if (cached) return cached;

  const db = await openDb();
  if (!db) return null;

  return new Promise<Blob | null>((resolve) => {
    try {
      const tx = db.transaction(STORE_NAME, 'readonly');
      const req = tx.objectStore(STORE_NAME).get(id);
      req.onsuccess = () => {
        const result = req.result instanceof Blob ? req.result : null;
        if (result) memoryBlobs.set(id, result);
        resolve(result);
      };
      req.onerror = () => resolve(null);
    } catch {
      resolve(null);
    }
  });
}

export async function deleteDirectorMediaBlob(id: string): Promise<void> {
  memoryBlobs.delete(id);
  const db = await openDb();
  if (!db) return;

  await new Promise<void>((resolve) => {
    try {
      const tx = db.transaction(STORE_NAME, 'readwrite');
      tx.objectStore(STORE_NAME).delete(id);
      tx.oncomplete = () => resolve();
      tx.onerror = () => resolve();
    } catch {
      resolve();
    }
  });
}

export async function clearDirectorMediaBlobs(ids: string[]): Promise<void> {
  await Promise.all(ids.map((id) => deleteDirectorMediaBlob(id)));
}
