import type {Doc, Snapshot} from "./types";

const DB_NAME = "marknice-local";
const DB_VERSION = 1;
const STORE_DOCS = "docs";
const STORE_SNAPSHOTS = "snapshots";
const STORE_KV = "kv";

let dbPromise: Promise<IDBDatabase> | null = null;

const openDB = (): Promise<IDBDatabase> => {
  if (dbPromise) return dbPromise;
  dbPromise = new Promise((resolve, reject) => {
    if (typeof indexedDB === "undefined") {
      reject(new Error("IndexedDB unavailable"));
      return;
    }
    const req = indexedDB.open(DB_NAME, DB_VERSION);
    req.onupgradeneeded = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains(STORE_DOCS)) {
        db.createObjectStore(STORE_DOCS, {keyPath: "id"});
      }
      if (!db.objectStoreNames.contains(STORE_SNAPSHOTS)) {
        const store = db.createObjectStore(STORE_SNAPSHOTS, {keyPath: "id"});
        store.createIndex("docId", "docId", {unique: false});
      }
      if (!db.objectStoreNames.contains(STORE_KV)) {
        db.createObjectStore(STORE_KV, {keyPath: "key"});
      }
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error || new Error("IndexedDB open failed"));
    req.onblocked = () => reject(new Error("IndexedDB blocked"));
  });
  return dbPromise;
};

const requestToPromise = <T>(req: IDBRequest<T>): Promise<T> =>
  new Promise((resolve, reject) => {
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });

const txDone = (tx: IDBTransaction): Promise<void> =>
  new Promise((resolve, reject) => {
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
    tx.onabort = () => reject(tx.error || new Error("Transaction aborted"));
  });

/* ---------- localStorage 降级方案 ---------- */
const fallbackKey = (name: string) => `marknice-fallback-${name}`;
const fallbackRead = <T>(name: string, def: T): T => {
  try {
    const raw = localStorage.getItem(fallbackKey(name));
    return raw ? (JSON.parse(raw) as T) : def;
  } catch {
    return def;
  }
};
const fallbackWrite = (name: string, value: unknown): void => {
  try {
    localStorage.setItem(fallbackKey(name), JSON.stringify(value));
  } catch {
    // ignore quota errors
  }
};

/* ---------- 文档 ---------- */
export const loadDocs = async (): Promise<Doc[]> => {
  try {
    const db = await openDB();
    const tx = db.transaction(STORE_DOCS, "readonly");
    const docs = await requestToPromise(tx.objectStore(STORE_DOCS).getAll() as IDBRequest<Doc[]>);
    return docs.sort((a, b) => b.updatedAt - a.updatedAt);
  } catch {
    return fallbackRead<Doc[]>("docs", []).sort((a, b) => b.updatedAt - a.updatedAt);
  }
};

export const putDoc = async (doc: Doc): Promise<void> => {
  try {
    const db = await openDB();
    const tx = db.transaction(STORE_DOCS, "readwrite");
    tx.objectStore(STORE_DOCS).put(doc);
    await txDone(tx);
  } catch {
    const docs = fallbackRead<Doc[]>("docs", []);
    const idx = docs.findIndex((d) => d.id === doc.id);
    if (idx >= 0) docs[idx] = doc;
    else docs.push(doc);
    fallbackWrite("docs", docs);
  }
};

export const deleteDocFromDB = async (id: string): Promise<void> => {
  try {
    const db = await openDB();
    const tx = db.transaction([STORE_DOCS, STORE_SNAPSHOTS], "readwrite");
    tx.objectStore(STORE_DOCS).delete(id);
    const index = tx.objectStore(STORE_SNAPSHOTS).index("docId");
    const keysReq = index.getAllKeys(id);
    const keys = await requestToPromise(keysReq);
    for (const key of keys) tx.objectStore(STORE_SNAPSHOTS).delete(key);
    await txDone(tx);
  } catch {
    fallbackWrite(
      "docs",
      fallbackRead<Doc[]>("docs", []).filter((d) => d.id !== id)
    );
    fallbackWrite(
      "snapshots",
      fallbackRead<Snapshot[]>("snapshots", []).filter((s) => s.docId !== id)
    );
  }
};

/* ---------- 历史快照 ---------- */
export const loadAllSnapshots = async (): Promise<Snapshot[]> => {
  try {
    const db = await openDB();
    const tx = db.transaction(STORE_SNAPSHOTS, "readonly");
    const list = await requestToPromise(tx.objectStore(STORE_SNAPSHOTS).getAll() as IDBRequest<Snapshot[]>);
    return list.sort((a, b) => b.createdAt - a.createdAt);
  } catch {
    return fallbackRead<Snapshot[]>("snapshots", []).sort((a, b) => b.createdAt - a.createdAt);
  }
};

export const loadSnapshots = async (docId: string): Promise<Snapshot[]> => {
  const all = await loadAllSnapshots();
  return all.filter((s) => s.docId === docId).sort((a, b) => b.createdAt - a.createdAt);
};

export const putSnapshot = async (snapshot: Snapshot, maxPerDoc = 30): Promise<Snapshot[]> => {
  try {
    const db = await openDB();
    const tx = db.transaction(STORE_SNAPSHOTS, "readwrite");
    const store = tx.objectStore(STORE_SNAPSHOTS);
    store.put(snapshot);
    const index = store.index("docId");
    const existing = await requestToPromise(index.getAll(snapshot.docId) as IDBRequest<Snapshot[]>);
    existing.push(snapshot);
    existing.sort((a, b) => b.createdAt - a.createdAt);
    const overflow = existing.slice(maxPerDoc);
    for (const old of overflow) store.delete(old.id);
    await txDone(tx);
    return existing.slice(0, maxPerDoc);
  } catch {
    const all = fallbackRead<Snapshot[]>("snapshots", []);
    all.push(snapshot);
    all.sort((a, b) => b.createdAt - a.createdAt);
    const kept = all.filter((s) => s.docId === snapshot.docId).slice(0, maxPerDoc);
    const rest = all.filter((s) => s.docId !== snapshot.docId);
    fallbackWrite("snapshots", [...rest, ...kept]);
    return kept;
  }
};

export const deleteSnapshotFromDB = async (id: string): Promise<void> => {
  try {
    const db = await openDB();
    const tx = db.transaction(STORE_SNAPSHOTS, "readwrite");
    tx.objectStore(STORE_SNAPSHOTS).delete(id);
    await txDone(tx);
  } catch {
    fallbackWrite(
      "snapshots",
      fallbackRead<Snapshot[]>("snapshots", []).filter((s) => s.id !== id)
    );
  }
};

export const replaceAllData = async (docs: Doc[], snapshots: Snapshot[]): Promise<void> => {
  try {
    const db = await openDB();
    const tx = db.transaction([STORE_DOCS, STORE_SNAPSHOTS], "readwrite");
    const docStore = tx.objectStore(STORE_DOCS);
    const snapStore = tx.objectStore(STORE_SNAPSHOTS);
    docStore.clear();
    snapStore.clear();
    for (const d of docs) docStore.put(d);
    for (const s of snapshots) snapStore.put(s);
    await txDone(tx);
  } catch {
    fallbackWrite("docs", docs);
    fallbackWrite("snapshots", snapshots);
  }
};

/* ---------- 键值（设置等） ---------- */
export const getKV = async <T>(key: string, def: T): Promise<T> => {
  try {
    const db = await openDB();
    const tx = db.transaction(STORE_KV, "readonly");
    const row = await requestToPromise(
      tx.objectStore(STORE_KV).get(key) as IDBRequest<{key: string; value: T} | undefined>
    );
    return row ? row.value : def;
  } catch {
    return fallbackRead<T>(`kv-${key}`, def);
  }
};

export const setKV = async <T>(key: string, value: T): Promise<void> => {
  try {
    const db = await openDB();
    const tx = db.transaction(STORE_KV, "readwrite");
    tx.objectStore(STORE_KV).put({key, value});
    await txDone(tx);
  } catch {
    fallbackWrite(`kv-${key}`, value);
  }
};

export const clearAllData = async (): Promise<void> => {
  try {
    const db = await openDB();
    const tx = db.transaction([STORE_DOCS, STORE_SNAPSHOTS, STORE_KV], "readwrite");
    tx.objectStore(STORE_DOCS).clear();
    tx.objectStore(STORE_SNAPSHOTS).clear();
    tx.objectStore(STORE_KV).clear();
    await txDone(tx);
  } catch {
    // ignore
  }
  try {
    Object.keys(localStorage)
      .filter((k) => k.startsWith("marknice-fallback-"))
      .forEach((k) => localStorage.removeItem(k));
  } catch {
    // ignore
  }
};
