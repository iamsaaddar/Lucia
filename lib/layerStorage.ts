import type {
  LayerItem,
  SavedPreset,
  SlotId,
  WardrobeState,
} from './layerEngine';

const STATE_KEY = 'lucia-layered-state-v1';
const PRESETS_KEY = 'lucia-layered-presets-v1';
const DB_NAME = 'lucia-layered-assets-db';
const STORE_NAME = 'custom-layers';

export interface StoredCustomLayer {
  id: string;
  slot: SlotId;
  name: string;
  swatchHex: string;
  dataUrl: string;
  createdAt: string;
}

export function loadSavedWardrobeState(): WardrobeState | null {
  try {
    const raw = localStorage.getItem(STATE_KEY);
    if (!raw) return null;
    return JSON.parse(raw) as WardrobeState;
  } catch {
    return null;
  }
}

export function persistWardrobeState(state: WardrobeState): void {
  try {
    localStorage.setItem(STATE_KEY, JSON.stringify(state));
  } catch {
    // Ignore storage quota errors
  }
}

export function loadSavedPresets(): SavedPreset[] {
  try {
    const raw = localStorage.getItem(PRESETS_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? (parsed as SavedPreset[]) : [];
  } catch {
    return [];
  }
}

export function persistSavedPresets(presets: SavedPreset[]): boolean {
  try {
    localStorage.setItem(PRESETS_KEY, JSON.stringify(presets));
    return true;
  } catch {
    return false;
  }
}

function openAssetDb(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    if (typeof indexedDB === 'undefined') {
      reject(new Error('IndexedDB unavailable in this browser.'));
      return;
    }
    const req = indexedDB.open(DB_NAME, 1);
    req.onupgradeneeded = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains(STORE_NAME)) {
        db.createObjectStore(STORE_NAME, { keyPath: 'id' });
      }
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error ?? new Error('Failed to open storage.'));
  });
}

export async function loadCustomLayerItems(): Promise<LayerItem[]> {
  try {
    const db = await openAssetDb();
    const records: StoredCustomLayer[] = await new Promise((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, 'readonly');
      const req = tx.objectStore(STORE_NAME).getAll();
      req.onsuccess = () => resolve(req.result as StoredCustomLayer[]);
      req.onerror = () => reject(req.error);
    });
    db.close();
    return records.map((rec) => ({
      id: rec.id,
      slot: rec.slot,
      name: rec.name,
      source: 'custom',
      assetUrl: rec.dataUrl,
      swatchHex: rec.swatchHex,
      notes: 'Custom uploaded PNG',
    }));
  } catch {
    return [];
  }
}

export async function saveCustomLayerItem(
  record: StoredCustomLayer
): Promise<void> {
  const db = await openAssetDb();
  await new Promise<void>((resolve, reject) => {
    const tx = db.transaction(STORE_NAME, 'readwrite');
    tx.objectStore(STORE_NAME).put(record);
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error ?? new Error('Failed to save custom layer.'));
  });
  db.close();
}

export async function deleteCustomLayerItem(id: string): Promise<void> {
  const db = await openAssetDb();
  await new Promise<void>((resolve, reject) => {
    const tx = db.transaction(STORE_NAME, 'readwrite');
    tx.objectStore(STORE_NAME).delete(id);
    tx.oncomplete = () => resolve();
    tx.onerror = () =>
      reject(tx.error ?? new Error('Failed to delete custom layer.'));
  });
  db.close();
}

/**
 * Normalize any user-uploaded PNG/WebP onto a canonical 1024x1024 transparent PNG data URL
 * preserving aspect ratio centered inside the canvas lock.
 */
export async function normalizeUploadedPng(file: File): Promise<string> {
  if (!['image/png', 'image/webp'].includes(file.type)) {
    throw new Error('Please upload a transparent PNG or WebP image.');
  }
  if (file.size > 12 * 1024 * 1024) {
    throw new Error('Image is larger than 12 MB. Please compress it first.');
  }

  const bitmapUrl = await new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result));
    reader.onerror = () => reject(new Error('Could not read uploaded file.'));
    reader.readAsDataURL(file);
  });

  const img = await new Promise<HTMLImageElement>((resolve, reject) => {
    const el = new window.Image();
    el.onload = () => resolve(el);
    el.onerror = () => reject(new Error('Uploaded image could not be decoded.'));
    el.src = bitmapUrl;
  });

  const canvas = document.createElement('canvas');
  canvas.width = 1024;
  canvas.height = 1024;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Canvas 2D context unavailable.');

  ctx.clearRect(0, 0, 1024, 1024);
  const scale = Math.min(1024 / img.naturalWidth, 1024 / img.naturalHeight);
  const drawW = img.naturalWidth * scale;
  const drawH = img.naturalHeight * scale;
  const dx = (1024 - drawW) / 2;
  const dy = (1024 - drawH) / 2;
  ctx.drawImage(img, dx, dy, drawW, drawH);

  return canvas.toDataURL('image/png');
}
