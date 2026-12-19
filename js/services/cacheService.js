/**
 * Caché híbrida cliente-side (IndexedDB para JSON + Cache API para sprites).
 * Degrada en silencio en modo file:// o navegación privada restringida.
 */

const _cacheSvcIdbName = "pokedata-api-cache-v1";
const _cacheSvcStore = "jsonCache";
const _cacheSvcSpriteBucket = "pokedata-sprites-v1";
const _cacheSvcDefaultTtlMs = 1000 * 60 * 60 * 24 * 7; // 7 días

let _cacheSvcDbPromise = null;

function _cacheSvcCanUseIdb() {
  try {
    return typeof indexedDB !== "undefined" && indexedDB !== null;
  } catch {
    return false;
  }
}

function _cacheSvcCanUseCacheApi() {
  try {
    return typeof caches !== "undefined" && caches !== null && location.protocol !== "file:";
  } catch {
    return false;
  }
}

function _cacheSvcOpenDb() {
  if (!_cacheSvcCanUseIdb()) return Promise.resolve(null);
  if (_cacheSvcDbPromise) return _cacheSvcDbPromise;

  _cacheSvcDbPromise = new Promise((resolve) => {
    try {
      const req = indexedDB.open(_cacheSvcIdbName, 1);
      req.onupgradeneeded = () => {
        const db = req.result;
        if (!db.objectStoreNames.contains(_cacheSvcStore)) {
          db.createObjectStore(_cacheSvcStore, { keyPath: "key" });
        }
      };
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => resolve(null);
    } catch {
      resolve(null);
    }
  });
  return _cacheSvcDbPromise;
}

export async function cacheGetJson(key, maxAgeMs = _cacheSvcDefaultTtlMs) {
  const db = await _cacheSvcOpenDb();
  if (!db) return null;
  return new Promise((resolve) => {
    try {
      const tx = db.transaction(_cacheSvcStore, "readonly");
      const store = tx.objectStore(_cacheSvcStore);
      const req = store.get(String(key));
      req.onsuccess = () => {
        const row = req.result;
        if (!row) return resolve(null);
        if (maxAgeMs > 0 && Date.now() - (row.ts || 0) > maxAgeMs) {
          return resolve(null);
        }
        resolve(row.value ?? null);
      };
      req.onerror = () => resolve(null);
    } catch {
      resolve(null);
    }
  });
}

export async function cacheSetJson(key, value) {
  const db = await _cacheSvcOpenDb();
  if (!db) return false;
  return new Promise((resolve) => {
    try {
      const tx = db.transaction(_cacheSvcStore, "readwrite");
      const store = tx.objectStore(_cacheSvcStore);
      store.put({ key: String(key), value, ts: Date.now() });
      tx.oncomplete = () => resolve(true);
      tx.onerror = () => resolve(false);
    } catch {
      resolve(false);
    }
  });
}

export async function cachedFetchJson(url, maxAgeMs = _cacheSvcDefaultTtlMs) {
  const key = `url:${url}`;
  const cached = await cacheGetJson(key, maxAgeMs);
  if (cached !== null) return cached;

  const res = await fetch(url);
  if (!res.ok) throw new Error(`HTTP ${res.status} al cargar ${url}`);
  const data = await res.json();
  await cacheSetJson(key, data);
  return data;
}

export async function warmImageCache(urls = []) {
  if (!_cacheSvcCanUseCacheApi() || !Array.isArray(urls) || urls.length === 0) return 0;
  try {
    const bucket = await caches.open(_cacheSvcSpriteBucket);
    let stored = 0;
    const unique = [...new Set(urls.filter((u) => typeof u === "string" && u.startsWith("http")))].slice(0, 48);
    await Promise.allSettled(
      unique.map(async (u) => {
        const hit = await bucket.match(u);
        if (hit) return;
        const resp = await fetch(u, { mode: "cors" });
        if (resp && resp.ok) {
          await bucket.put(u, resp.clone());
          stored += 1;
        }
      })
    );
    return stored;
  } catch {
    return 0;
  }
}

export async function getCacheStats() {
  let jsonEntries = 0;
  let spriteEntries = 0;

  const db = await _cacheSvcOpenDb();
  if (db) {
    jsonEntries = await new Promise((resolve) => {
      try {
        const tx = db.transaction(_cacheSvcStore, "readonly");
        const req = tx.objectStore(_cacheSvcStore).count();
        req.onsuccess = () => resolve(Number(req.result) || 0);
        req.onerror = () => resolve(0);
      } catch {
        resolve(0);
      }
    });
  }

  if (_cacheSvcCanUseCacheApi()) {
    try {
      const bucket = await caches.open(_cacheSvcSpriteBucket);
      const keys = await bucket.keys();
      spriteEntries = keys.length;
    } catch {
      spriteEntries = 0;
    }
  }

  return { jsonEntries, spriteEntries };
}

export async function clearAppCache() {
  const db = await _cacheSvcOpenDb();
  if (db) {
    await new Promise((resolve) => {
      try {
        const tx = db.transaction(_cacheSvcStore, "readwrite");
        tx.objectStore(_cacheSvcStore).clear();
        tx.oncomplete = () => resolve(true);
        tx.onerror = () => resolve(false);
      } catch {
        resolve(false);
      }
    });
  }
  if (_cacheSvcCanUseCacheApi()) {
    try {
      await caches.delete(_cacheSvcSpriteBucket);
    } catch {}
  }
  return true;
}
