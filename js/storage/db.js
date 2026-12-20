// IndexedDB persistence layer for full game state (strictly excludes DeepSeek API key)

const DB_NAME = 'unknown-coordinates-db';
const DB_VERSION = 1;
const STORE_NAME = 'saves';
const MAIN_KEY = 'primary_save';

function openDb() {
  return new Promise((resolve, reject) => {
    if (typeof indexedDB === 'undefined') {
      reject(new Error('IndexedDB unavailable'));
      return;
    }
    const req = indexedDB.open(DB_NAME, DB_VERSION);
    req.onupgradeneeded = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains(STORE_NAME)) {
        db.createObjectStore(STORE_NAME);
      }
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error || new Error('Failed to open IndexedDB'));
  });
}

export async function saveGameState(state) {
  state.lastSavedAt = Date.now();
  try {
    const db = await openDb();
    await new Promise((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, 'readwrite');
      tx.objectStore(STORE_NAME).put(state, MAIN_KEY);
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });
    db.close();
    return true;
  } catch {
    // Graceful fallback if private mode blocks IndexedDB
    try {
      localStorage.setItem('uc_fallback_save', JSON.stringify(state));
      return true;
    } catch {
      return false;
    }
  }
}

export async function loadGameState() {
  try {
    const db = await openDb();
    const data = await new Promise((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, 'readonly');
      const req = tx.objectStore(STORE_NAME).get(MAIN_KEY);
      req.onsuccess = () => resolve(req.result || null);
      req.onerror = () => reject(req.error);
    });
    db.close();
    if (data) return data;
  } catch {
    // Fallback check
  }
  try {
    const raw = localStorage.getItem('uc_fallback_save');
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

export async function clearGameState() {
  try {
    const db = await openDb();
    await new Promise((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, 'readwrite');
      tx.objectStore(STORE_NAME).delete(MAIN_KEY);
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });
    db.close();
  } catch {
    // ignore
  }
  try {
    localStorage.removeItem('uc_fallback_save');
  } catch {
    // ignore
  }
}
