/**
 * IndexedDB helper untuk menyimpan file audio/lagu lokal pengguna.
 * Menggunakan IndexedDB agar dapat menampung file audio berukuran besar (MP3/WAV/M4A)
 * tanpa batasan kuota 5MB seperti pada localStorage.
 */

export type StoredTrack = {
  id: string;
  name: string;
  size: number;
  type: string;
  createdAt: number;
  blob: Blob;
};

export type TrackMeta = Omit<StoredTrack, "blob">;

const DB_NAME = "focusroom_audio_db";
const STORE_NAME = "tracks";
const DB_VERSION = 1;

function openDb(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    if (typeof window === "undefined" || !window.indexedDB) {
      return reject(new Error("IndexedDB tidak didukung pada browser ini."));
    }
    const request = window.indexedDB.open(DB_NAME, DB_VERSION);
    request.onupgradeneeded = () => {
      const db = request.result;
      if (!db.objectStoreNames.contains(STORE_NAME)) {
        db.createObjectStore(STORE_NAME, { keyPath: "id" });
      }
    };
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error ?? new Error("Gagal membuka IndexedDB."));
  });
}

export async function saveTrack(file: File): Promise<TrackMeta> {
  const db = await openDb();
  const id = `track_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
  const record: StoredTrack = {
    id,
    name: file.name.replace(/\.[^/.]+$/, ""), // nama tanpa ekstensi
    size: file.size,
    type: file.type || "audio/mpeg",
    createdAt: Date.now(),
    blob: file,
  };

  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE_NAME, "readwrite");
    const store = tx.objectStore(STORE_NAME);
    const req = store.put(record);
    req.onsuccess = () => {
      const { blob: _, ...meta } = record;
      resolve(meta);
    };
    req.onerror = () => reject(req.error ?? new Error("Gagal menyimpan file audio."));
  });
}

export async function getAllTracksMeta(): Promise<TrackMeta[]> {
  try {
    const db = await openDb();
    return new Promise((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, "readonly");
      const store = tx.objectStore(STORE_NAME);
      const req = store.getAll();
      req.onsuccess = () => {
        const records = (req.result as StoredTrack[]) || [];
        const metas = records.map(({ blob: _, ...meta }) => meta);
        // Urutkan dari yang terbaru ditambahkan
        metas.sort((a, b) => b.createdAt - a.createdAt);
        resolve(metas);
      };
      req.onerror = () => reject(req.error ?? new Error("Gagal membaca daftar lagu."));
    });
  } catch {
    return [];
  }
}

export async function getTrackBlob(id: string): Promise<Blob | null> {
  const db = await openDb();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE_NAME, "readonly");
    const store = tx.objectStore(STORE_NAME);
    const req = store.get(id);
    req.onsuccess = () => {
      const record = req.result as StoredTrack | undefined;
      resolve(record ? record.blob : null);
    };
    req.onerror = () => reject(req.error ?? new Error("Gagal mengambil file lagu."));
  });
}

export async function deleteTrack(id: string): Promise<void> {
  const db = await openDb();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE_NAME, "readwrite");
    const store = tx.objectStore(STORE_NAME);
    const req = store.delete(id);
    req.onsuccess = () => resolve();
    req.onerror = () => reject(req.error ?? new Error("Gagal menghapus lagu."));
  });
}
