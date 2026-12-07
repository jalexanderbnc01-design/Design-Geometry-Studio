export interface SavedProjectMeta {
  id: string;
  name: string;
  updatedAt: string;
  surface: string;
  regionCount: number;
}

const DB_NAME = 'xelime_dgs_v4';
const STORE_NAME = 'projects';
const AUTOSAVE_KEY = 'xelime_dgs_autosave';
const LOCAL_INDEX_KEY = 'xelime_dgs_project_index';

function openDB(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    if (typeof indexedDB === 'undefined') {
      reject(new Error('IndexedDB unavailable'));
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
    req.onerror = () => reject(req.error);
  });
}

export async function saveAutosave(payload: Record<string, unknown>): Promise<void> {
  try {
    const json = JSON.stringify(payload);
    localStorage.setItem(AUTOSAVE_KEY, json);
    const db = await openDB();
    const tx = db.transaction(STORE_NAME, 'readwrite');
    tx.objectStore(STORE_NAME).put({ id: '__autosave__', updatedAt: new Date().toISOString(), payload: json });
  } catch {
    // Storage quota or private mode fallback
  }
}

export async function loadAutosave(): Promise<Record<string, unknown> | null> {
  try {
    const db = await openDB();
    const res = await new Promise<{ payload?: string } | undefined>(resolve => {
      const tx = db.transaction(STORE_NAME, 'readonly');
      const req = tx.objectStore(STORE_NAME).get('__autosave__');
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => resolve(undefined);
    });
    if (res?.payload) return JSON.parse(res.payload);
  } catch {
    // Fallback to localStorage
  }
  try {
    const raw = localStorage.getItem(AUTOSAVE_KEY);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

export async function saveNamedProject(
  id: string,
  meta: Omit<SavedProjectMeta, 'id' | 'updatedAt'>,
  payload: Record<string, unknown>
): Promise<SavedProjectMeta> {
  const fullMeta: SavedProjectMeta = {
    id,
    ...meta,
    updatedAt: new Date().toISOString()
  };
  const serialized = JSON.stringify(payload);

  try {
    const db = await openDB();
    const tx = db.transaction(STORE_NAME, 'readwrite');
    tx.objectStore(STORE_NAME).put({ id, meta: fullMeta, payload: serialized });
  } catch {
    localStorage.setItem(`xelime_proj_${id}`, serialized);
  }

  const index = await listSavedProjects();
  const next = [fullMeta, ...index.filter(i => i.id !== id)].slice(0, 20);
  localStorage.setItem(LOCAL_INDEX_KEY, JSON.stringify(next));
  return fullMeta;
}

export async function listSavedProjects(): Promise<SavedProjectMeta[]> {
  try {
    const raw = localStorage.getItem(LOCAL_INDEX_KEY);
    return raw ? JSON.parse(raw) : [];
  } catch {
    return [];
  }
}

export async function loadNamedProject(id: string): Promise<Record<string, unknown> | null> {
  try {
    const db = await openDB();
    const res = await new Promise<{ payload?: string } | undefined>(resolve => {
      const tx = db.transaction(STORE_NAME, 'readonly');
      const req = tx.objectStore(STORE_NAME).get(id);
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => resolve(undefined);
    });
    if (res?.payload) return JSON.parse(res.payload);
  } catch {
    // Fallback
  }
  try {
    const raw = localStorage.getItem(`xelime_proj_${id}`);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}
