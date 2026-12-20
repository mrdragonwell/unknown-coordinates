// IndexedDB multi-slot persistence layer (autosave + slot1/slot2/slot3)
// Losslessly migrates legacy `primary_save` -> `autosave`, falls back to localStorage when IndexedDB is unavailable,
// and strictly strips device-level settings (API key, model, custom prompt).

import { formatClock, SAVE_SCHEMA_VERSION, stripDeviceLevelFields } from '../sim/state.js';
import { formatMl } from '../sim/economy.js';

const DB_NAME = 'unknown-coordinates-db';
const DB_VERSION = 1;
const STORE_NAME = 'saves';

export const LEGACY_MAIN_KEY = 'primary_save';
export const AUTOSAVE_KEY = 'autosave';
export const MANUAL_SLOT_KEYS = ['slot1', 'slot2', 'slot3'];
export const SLOT_KEYS = [AUTOSAVE_KEY, ...MANUAL_SLOT_KEYS];

const SLOT_LABELS = {
  autosave: '自动存档',
  slot1: '槽位 1',
  slot2: '槽位 2',
  slot3: '槽位 3'
};

const LOCAL_PREFIX = 'uc_save_slot_';
const LEGACY_FALLBACK_KEY = 'uc_fallback_save';

let lastBackend = 'indexeddb';
let lastFallbackReason = '';

export function getStorageStatus() {
  const usingFallback = lastBackend !== 'indexeddb';
  return {
    backend: lastBackend,
    usingFallback,
    notice: usingFallback
      ? (lastFallbackReason || '当前浏览器禁用或不支持 IndexedDB，已自动回落到 localStorage 存储（容量较低，建议定期导出 JSON 备份）。')
      : ''
  };
}

function openDb(idbFactory = globalThis.indexedDB) {
  return new Promise((resolve, reject) => {
    if (!idbFactory) {
      reject(new Error('IndexedDB unavailable'));
      return;
    }
    const req = idbFactory.open(DB_NAME, DB_VERSION);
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

function cloneForSlot(state) {
  const clean = stripDeviceLevelFields(JSON.parse(JSON.stringify(state)));
  clean.lastSavedAt = Date.now();
  clean.schemaVersion = clean.schemaVersion || SAVE_SCHEMA_VERSION;
  return clean;
}

function formatSavedTime(ts) {
  if (!ts || !Number.isFinite(ts)) return '未知时间';
  const d = new Date(ts);
  const pad = (n) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())} ${pad(d.getHours())}:${pad(d.getMinutes())}:${pad(d.getSeconds())}`;
}

export function extractSaveMeta(state, zonesData = []) {
  if (!state || typeof state !== 'object') return null;
  const zoneId = state.activeZoneId || state.npcs?.justin?.zone || 'atrium';
  const zoneObj = zonesData.find((z) => z.id === zoneId);
  const persona = state.currentPersona === 'justin' ? 'justin' : 'molong';
  const essenceDeciml = state.economy?.essenceDeciml ?? 0;
  return {
    day: state.clock?.day ?? 1,
    clockText: state.clock ? formatClock(state.clock) : '00:00',
    funds: state.metrics?.funds ?? 0,
    essenceMl: formatMl(essenceDeciml),
    persona,
    personaLabel: persona === 'justin' ? 'Justin' : '墨龙',
    zoneId,
    zoneName: zoneObj?.name || zoneId,
    savedAt: state.lastSavedAt || 0,
    savedAtText: formatSavedTime(state.lastSavedAt)
  };
}

function readLocalSlot(slotKey, ls = globalThis.localStorage) {
  if (!ls) return null;
  try {
    const raw = ls.getItem(`${LOCAL_PREFIX}${slotKey}`);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

function writeLocalSlot(slotKey, cleanState, ls = globalThis.localStorage) {
  if (!ls) return false;
  try {
    ls.setItem(`${LOCAL_PREFIX}${slotKey}`, JSON.stringify(cleanState));
    return true;
  } catch {
    return false;
  }
}

function deleteLocalSlot(slotKey, ls = globalThis.localStorage) {
  if (!ls) return false;
  try {
    ls.removeItem(`${LOCAL_PREFIX}${slotKey}`);
    return true;
  } catch {
    return false;
  }
}

function migrateLegacyLocal(ls = globalThis.localStorage) {
  if (!ls) return false;
  try {
    if (!ls.getItem(`${LOCAL_PREFIX}${AUTOSAVE_KEY}`)) {
      const legacy = ls.getItem(LEGACY_FALLBACK_KEY);
      if (legacy) {
        ls.setItem(`${LOCAL_PREFIX}${AUTOSAVE_KEY}`, legacy);
        ls.removeItem(LEGACY_FALLBACK_KEY);
        return true;
      }
    }
  } catch {
    // ignore storage errors
  }
  return false;
}

async function migrateLegacyIndexedDb(db) {
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE_NAME, 'readwrite');
    const store = tx.objectStore(STORE_NAME);
    let migrated = false;
    const autoReq = store.get(AUTOSAVE_KEY);
    autoReq.onsuccess = () => {
      if (autoReq.result) return;
      const legacyReq = store.get(LEGACY_MAIN_KEY);
      legacyReq.onsuccess = () => {
        if (!legacyReq.result) return;
        store.put(legacyReq.result, AUTOSAVE_KEY);
        store.delete(LEGACY_MAIN_KEY);
        migrated = true;
      };
    };
    tx.oncomplete = () => resolve(migrated);
    tx.onerror = () => reject(tx.error);
  });
}

export async function saveSlot(slotKey, state, { indexedDBImpl = globalThis.indexedDB, localStorageImpl = globalThis.localStorage } = {}) {
  if (!SLOT_KEYS.includes(slotKey)) {
    return { ok: false, message: `无效存档槽：${slotKey}` };
  }
  const clean = cloneForSlot(state);
  try {
    const db = await openDb(indexedDBImpl);
    await new Promise((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, 'readwrite');
      tx.objectStore(STORE_NAME).put(clean, slotKey);
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });
    db.close();
    lastBackend = 'indexeddb';
    lastFallbackReason = '';
    if (state && typeof state === 'object') state.lastSavedAt = clean.lastSavedAt;
    return { ok: true, backend: 'indexeddb', slotKey, savedAt: clean.lastSavedAt };
  } catch {
    lastBackend = 'localstorage';
    lastFallbackReason = '当前浏览器禁用或不支持 IndexedDB，已自动回落到 localStorage 存储（容量较低，建议定期导出 JSON 备份）。';
    const ok = writeLocalSlot(slotKey, clean, localStorageImpl);
    if (ok && state && typeof state === 'object') state.lastSavedAt = clean.lastSavedAt;
    return { ok, backend: 'localstorage', slotKey, savedAt: clean.lastSavedAt, message: ok ? '' : 'localStorage 写入失败，可能空间已满。' };
  }
}

export async function saveManualSlot(slotKey, state, opts) {
  if (!MANUAL_SLOT_KEYS.includes(slotKey)) {
    return { ok: false, message: '自动存档不可手动覆盖，请选择手动槽位 1~3。' };
  }
  return saveSlot(slotKey, state, opts);
}

export async function loadSlot(slotKey, { indexedDBImpl = globalThis.indexedDB, localStorageImpl = globalThis.localStorage } = {}) {
  if (!SLOT_KEYS.includes(slotKey)) return null;
  try {
    const db = await openDb(indexedDBImpl);
    if (slotKey === AUTOSAVE_KEY) {
      await migrateLegacyIndexedDb(db);
    }
    const data = await new Promise((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, 'readonly');
      const req = tx.objectStore(STORE_NAME).get(slotKey);
      req.onsuccess = () => resolve(req.result || null);
      req.onerror = () => reject(req.error);
    });
    db.close();
    lastBackend = 'indexeddb';
    lastFallbackReason = '';
    if (data) return stripDeviceLevelFields(data);
  } catch {
    lastBackend = 'localstorage';
    lastFallbackReason = '当前浏览器禁用或不支持 IndexedDB，已自动回落到 localStorage 存储（容量较低，建议定期导出 JSON 备份）。';
  }
  if (slotKey === AUTOSAVE_KEY) {
    migrateLegacyLocal(localStorageImpl);
  }
  const fb = readLocalSlot(slotKey, localStorageImpl);
  return fb ? stripDeviceLevelFields(fb) : null;
}

export async function deleteManualSlot(slotKey, { indexedDBImpl = globalThis.indexedDB, localStorageImpl = globalThis.localStorage } = {}) {
  if (!MANUAL_SLOT_KEYS.includes(slotKey)) {
    return { ok: false, message: '自动存档不可手动删除。' };
  }
  try {
    const db = await openDb(indexedDBImpl);
    await new Promise((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, 'readwrite');
      tx.objectStore(STORE_NAME).delete(slotKey);
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });
    db.close();
    lastBackend = 'indexeddb';
    lastFallbackReason = '';
  } catch {
    lastBackend = 'localstorage';
    lastFallbackReason = '当前浏览器禁用或不支持 IndexedDB，已自动回落到 localStorage 存储（容量较低，建议定期导出 JSON 备份）。';
  }
  deleteLocalSlot(slotKey, localStorageImpl);
  return { ok: true, slotKey };
}

export async function listSaveSlots(zonesData = [], opts = {}) {
  const out = [];
  for (const key of SLOT_KEYS) {
    const data = await loadSlot(key, opts);
    out.push({
      key,
      label: SLOT_LABELS[key] || key,
      isAuto: key === AUTOSAVE_KEY,
      exists: Boolean(data),
      meta: data ? extractSaveMeta(data, zonesData) : null
    });
  }
  return out;
}

// Backwards-compatible aliases targeting autosave
export async function saveGameState(state, opts) {
  const res = await saveSlot(AUTOSAVE_KEY, state, opts);
  return res.ok;
}

export async function loadGameState(opts) {
  return loadSlot(AUTOSAVE_KEY, opts);
}

export async function clearGameState({ indexedDBImpl = globalThis.indexedDB, localStorageImpl = globalThis.localStorage } = {}) {
  try {
    const db = await openDb(indexedDBImpl);
    await new Promise((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, 'readwrite');
      const store = tx.objectStore(STORE_NAME);
      store.delete(AUTOSAVE_KEY);
      store.delete(LEGACY_MAIN_KEY);
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });
    db.close();
  } catch {
    // ignore
  }
  deleteLocalSlot(AUTOSAVE_KEY, localStorageImpl);
  try {
    localStorageImpl?.removeItem(LEGACY_FALLBACK_KEY);
  } catch {
    // ignore
  }
}
