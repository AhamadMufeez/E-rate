// local-db.js
// A tiny stand-in for Firestore that stores everything in this browser's localStorage.
// It exposes the same function names app.js already uses (doc, collection, getDoc, setDoc,
// updateDoc, deleteDoc, onSnapshot, writeBatch, serverTimestamp), so no sign-in or server is needed.

const STORAGE_KEY = "erate_local_db_v1";

class LocalTimestamp {
  constructor(ms) {
    this.ms = ms;
  }
  toMillis() {
    return this.ms;
  }
  toDate() {
    return new Date(this.ms);
  }
  toJSON() {
    return { __ts: this.ms };
  }
}

const SERVER_TS = { __serverTimestamp: true };
export const serverTimestamp = () => SERVER_TS;

// ---- storage -------------------------------------------------------------

function load() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return {};
    return JSON.parse(raw, (_k, v) =>
      v && typeof v === "object" && typeof v.__ts === "number" ? new LocalTimestamp(v.__ts) : v
    );
  } catch {
    return {};
  }
}

let store = load();
const listeners = new Set();

function persist() {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(store));
}

function resolveValues(data, nowMs) {
  const out = {};
  for (const [k, v] of Object.entries(data)) {
    out[k] = v === SERVER_TS ? new LocalTimestamp(nowMs) : v;
  }
  return out;
}

function notify() {
  listeners.forEach((fn) => fn());
}

// Keep several open tabs in sync
window.addEventListener("storage", (ev) => {
  if (ev.key === STORAGE_KEY) {
    store = load();
    notify();
  }
});

// ---- references ----------------------------------------------------------

function newId() {
  const bytes = new Uint8Array(10);
  crypto.getRandomValues(bytes);
  return Array.from(bytes, (b) => b.toString(36).padStart(2, "0")).join("").slice(0, 20);
}

export function getLocalDb() {
  return { type: "localdb" };
}

export function collection(_parent, ...segments) {
  return { type: "collection", path: segments.join("/") };
}

export function doc(parent, ...segments) {
  if (parent && parent.type === "collection") {
    const id = segments[0] || newId();
    return { type: "doc", path: `${parent.path}/${id}`, id, parentPath: parent.path };
  }
  return {
    type: "doc",
    path: segments.join("/"),
    id: segments[segments.length - 1],
    parentPath: segments.slice(0, -1).join("/")
  };
}

// ---- reads ---------------------------------------------------------------

function docSnapshot(ref) {
  const data = store[ref.path];
  return {
    id: ref.id,
    exists: () => data !== undefined,
    data: () => (data === undefined ? undefined : { ...data })
  };
}

function collectionSnapshot(ref) {
  const prefix = `${ref.path}/`;
  const docs = Object.keys(store)
    .filter((p) => p.startsWith(prefix) && !p.slice(prefix.length).includes("/"))
    .map((p) => {
      const data = store[p];
      return { id: p.slice(prefix.length), data: () => ({ ...data }) };
    });
  return { docs };
}

export async function getDoc(ref) {
  return docSnapshot(ref);
}

export function onSnapshot(ref, callback) {
  let active = true;
  const fire = () => {
    if (!active) return;
    callback(ref.type === "collection" ? collectionSnapshot(ref) : docSnapshot(ref));
  };
  listeners.add(fire);
  setTimeout(fire, 0);
  return () => {
    active = false;
    listeners.delete(fire);
  };
}

// ---- writes --------------------------------------------------------------

function applyWrite(op, ref, data, nowMs) {
  if (op === "set") {
    store[ref.path] = resolveValues(data, nowMs);
  } else if (op === "update") {
    if (store[ref.path] === undefined) {
      throw new Error("No document to update.");
    }
    store[ref.path] = { ...store[ref.path], ...resolveValues(data, nowMs) };
  } else if (op === "delete") {
    delete store[ref.path];
  }
}

function commitOps(ops) {
  const backup = store;
  store = { ...store };
  try {
    const nowMs = Date.now();
    ops.forEach(([op, ref, data]) => applyWrite(op, ref, data, nowMs));
    persist();
  } catch (err) {
    store = backup;
    throw err;
  }
  notify();
}

export async function setDoc(ref, data) {
  commitOps([["set", ref, data]]);
}

export async function updateDoc(ref, data) {
  commitOps([["update", ref, data]]);
}

export async function deleteDoc(ref) {
  commitOps([["delete", ref]]);
}

export function writeBatch() {
  const ops = [];
  return {
    set(ref, data) {
      ops.push(["set", ref, data]);
    },
    update(ref, data) {
      ops.push(["update", ref, data]);
    },
    delete(ref) {
      ops.push(["delete", ref]);
    },
    async commit() {
      commitOps(ops);
    }
  };
}
