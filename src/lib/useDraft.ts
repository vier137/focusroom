"use client";

import { useEffect, useState } from "react";

/** State form yang bertahan saat pengguna pindah halaman atau refresh. */
export function useDraft<T extends object>(key: string, initial: T) {
  const [value, setValue] = useState<T>(initial);

  useEffect(() => {
    try {
      const raw = localStorage.getItem(key);
      if (raw) setValue({ ...initial, ...(JSON.parse(raw) as Partial<T>) });
    } catch {
      /* draft rusak: abaikan */
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key]);

  const set = (next: T) => {
    setValue(next);
    try {
      localStorage.setItem(key, JSON.stringify(next));
    } catch {
      /* abaikan */
    }
  };

  const clear = () => {
    setValue(initial);
    try {
      localStorage.removeItem(key);
    } catch {
      /* abaikan */
    }
  };

  return [value, set, clear] as const;
}
