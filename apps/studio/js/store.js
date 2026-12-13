const DB_NAME = 'pocket-maps';
const STORE = 'maps';

function openDb() {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open(DB_NAME, 1);
    request.onupgradeneeded = () => {
      const db = request.result;
      if (!db.objectStoreNames.contains(STORE)) db.createObjectStore(STORE, { keyPath: 'id' });
    };
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
}

export const colors = {
  frontend: '#22d3ee',
  backend: '#34d399',
  database: '#a78bfa',
  cloud: '#fbbf24',
  security: '#fb7185',
  messagebus: '#fb923c',
  external: '#94a3b8',
};

export function seedMap() {
  return {
    id: 'seed-your-fork',
    title: 'Your fork, mapped',
    updatedAt: Date.now(),
    nodes: [
      { id: 'you', type: 'external', label: 'You', sublabel: 'idea · plan', x: 12, y: 12 },
      { id: 'agent', type: 'external', label: 'This phone', sublabel: 'Pocket Maps', x: 204, y: 12 },
      { id: 'canvas', type: 'frontend', label: 'Local canvas', sublabel: 'on this device', x: 12, y: 112 },
      { id: 'store', type: 'database', label: 'IndexedDB', sublabel: 'never uploaded', x: 204, y: 112 },
      { id: 'export', type: 'backend', label: 'Export', sublabel: 'JSON or HTML file', x: 12, y: 212 },
    ],
    edges: [
      { id: 'e1', from: 'you', to: 'agent', label: 'describe', variant: 'emphasis' },
      { id: 'e2', from: 'agent', to: 'canvas', label: 'draw' },
      { id: 'e3', from: 'canvas', to: 'store', label: 'save', variant: 'dashed' },
      { id: 'e4', from: 'canvas', to: 'export', label: 'keep a copy' },
    ],
  };
}

export async function listMaps() {
  const db = await openDb();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE, 'readonly');
    const request = tx.objectStore(STORE).getAll();
    request.onsuccess = () => {
      const rows = request.result.sort((a, b) => b.updatedAt - a.updatedAt);
      resolve(rows);
    };
    request.onerror = () => reject(request.error);
  });
}

export async function saveMap(map) {
  const db = await openDb();
  const record = { ...map, updatedAt: Date.now() };
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE, 'readwrite');
    tx.objectStore(STORE).put(record);
    tx.oncomplete = () => resolve(record);
    tx.onerror = () => reject(tx.error);
  });
}

export async function deleteMap(id) {
  const db = await openDb();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE, 'readwrite');
    tx.objectStore(STORE).delete(id);
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
  });
}

export async function ensureSeed() {
  const maps = await listMaps();
  if (maps.length === 0) await saveMap(seedMap());
}

export function blankMap() {
  return {
    id: `map-${Date.now()}`,
    title: 'New map',
    updatedAt: Date.now(),
    nodes: [
      { id: 'start', type: 'external', label: 'Start', sublabel: 'you', x: 48, y: 160 },
      { id: 'next', type: 'backend', label: 'Next step', sublabel: 'rename me', x: 250, y: 160 },
    ],
    edges: [{ id: 'e-start', from: 'start', to: 'next', label: 'then' }],
  };
}
