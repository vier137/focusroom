import type { AppData } from "./types";
import { DEFAULT_SETTINGS, IDLE_TIMER } from "./defaults";
import { makeEmptyData, makeSeedData } from "./seed";

const KEY = "fr:data:v1";
const FAIL_KEY = "fr:simulate-error";
const wait = (ms: number) => new Promise((r) => setTimeout(r, ms));

export async function loadData(): Promise<AppData> {
  await wait(450);
  if (localStorage.getItem(FAIL_KEY) === "1") {
    localStorage.removeItem(FAIL_KEY);
    throw new Error("Tidak dapat terhubung ke server. Periksa koneksi internet, lalu coba lagi.");
  }
  const raw = localStorage.getItem(KEY);
  if (!raw) {
    const seed = makeSeedData();
    saveData(seed);
    return seed;
  }
  try {
    const parsed = JSON.parse(raw) as Partial<AppData>;
    return {
      tasks: parsed.tasks ?? [],
      sessions: parsed.sessions ?? [],
      settings: { ...DEFAULT_SETTINGS, ...(parsed.settings ?? {}) },
      timer: { ...IDLE_TIMER, ...(parsed.timer ?? {}) },
    };
  } catch {
    const seed = makeSeedData();
    saveData(seed);
    return seed;
  }
}

export function saveData(data: AppData): void {
  try {
    localStorage.setItem(KEY, JSON.stringify(data));
  } catch {
    /* penyimpanan penuh / diblokir: abaikan */
  }
}

export function armNetworkError(): void {
  localStorage.setItem(FAIL_KEY, "1");
}

export { makeEmptyData, makeSeedData };
