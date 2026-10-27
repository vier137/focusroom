"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import {
  deleteTrack as dbDeleteTrack,
  getAllTracksMeta,
  getTrackBlob,
  saveTrack as dbSaveTrack,
  type TrackMeta,
} from "./customAudioDb";

export type CustomMusicApi = {
  tracks: TrackMeta[];
  currentTrackId: string | null;
  currentTrack: TrackMeta | null;
  isPlaying: boolean;
  currentTime: number;
  duration: number;
  volume: number;
  isLoop: boolean;
  isLoading: boolean;
  addTrack: (file: File) => Promise<TrackMeta>;
  deleteTrack: (id: string) => Promise<void>;
  playTrack: (id: string) => Promise<void>;
  pauseTrack: () => void;
  resumeTrack: () => Promise<void>;
  togglePlay: (id?: string) => Promise<void>;
  seek: (seconds: number) => void;
  setVolume: (vol: number) => void;
  toggleLoop: () => void;
  playNext: () => Promise<void>;
  playPrev: () => Promise<void>;
};

export function useCustomMusic(initialVolume = 0.7): CustomMusicApi {
  const [tracks, setTracks] = useState<TrackMeta[]>([]);
  const [currentTrackId, setCurrentTrackId] = useState<string | null>(null);
  const [isPlaying, setIsPlaying] = useState(false);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(0);
  const [volume, setVolumeState] = useState(initialVolume);
  const [isLoop, setIsLoop] = useState(false);
  const [isLoading, setIsLoading] = useState(false);

  const audioRef = useRef<HTMLAudioElement | null>(null);
  const objectUrlRef = useRef<string | null>(null);

  // Inisialisasi audio element dan muat daftar track
  useEffect(() => {
    if (typeof window === "undefined") return;
    const audio = new Audio();
    audio.preload = "auto";
    audio.volume = volume;
    audioRef.current = audio;

    const onTimeUpdate = () => {
      setCurrentTime(audio.currentTime);
    };
    const onLoadedMetadata = () => {
      setDuration(audio.duration || 0);
    };
    const onPlay = () => setIsPlaying(true);
    const onPause = () => setIsPlaying(false);

    audio.addEventListener("timeupdate", onTimeUpdate);
    audio.addEventListener("loadedmetadata", onLoadedMetadata);
    audio.addEventListener("play", onPlay);
    audio.addEventListener("pause", onPause);

    // Ambil track yang tersimpan dari IndexedDB
    void getAllTracksMeta().then((list) => {
      setTracks(list);
    });

    return () => {
      audio.removeEventListener("timeupdate", onTimeUpdate);
      audio.removeEventListener("loadedmetadata", onLoadedMetadata);
      audio.removeEventListener("play", onPlay);
      audio.removeEventListener("pause", onPause);
      audio.pause();
      if (objectUrlRef.current) {
        URL.revokeObjectURL(objectUrlRef.current);
      }
    };
  }, []);

  const currentTrack = tracks.find((t) => t.id === currentTrackId) ?? null;

  // Cleanup object url lama
  const cleanupUrl = () => {
    if (objectUrlRef.current) {
      URL.revokeObjectURL(objectUrlRef.current);
      objectUrlRef.current = null;
    }
  };

  const playTrack = useCallback(
    async (id: string) => {
      const audio = audioRef.current;
      if (!audio) return;

      setIsLoading(true);
      try {
        const blob = await getTrackBlob(id);
        if (!blob) {
          throw new Error("File lagu tidak ditemukan di penyimpanan.");
        }
        cleanupUrl();
        const url = URL.createObjectURL(blob);
        objectUrlRef.current = url;
        audio.src = url;
        audio.loop = isLoop;
        audio.volume = volume;
        await audio.play();
        setCurrentTrackId(id);
        setIsPlaying(true);
      } catch (err) {
        console.error("Gagal memutar lagu:", err);
      } finally {
        setIsLoading(false);
      }
    },
    [isLoop, volume]
  );

  const pauseTrack = useCallback(() => {
    if (audioRef.current) {
      audioRef.current.pause();
      setIsPlaying(false);
    }
  }, []);

  const resumeTrack = useCallback(async () => {
    if (!audioRef.current) return;
    if (!audioRef.current.src && currentTrackId) {
      await playTrack(currentTrackId);
    } else {
      try {
        await audioRef.current.play();
        setIsPlaying(true);
      } catch (err) {
        console.error("Gagal melanjutkan lagu:", err);
      }
    }
  }, [currentTrackId, playTrack]);

  const togglePlay = useCallback(
    async (id?: string) => {
      if (id && id !== currentTrackId) {
        await playTrack(id);
        return;
      }
      if (isPlaying) {
        pauseTrack();
      } else {
        if (currentTrackId) {
          await resumeTrack();
        } else if (tracks.length > 0) {
          await playTrack(tracks[0].id);
        }
      }
    },
    [currentTrackId, isPlaying, pauseTrack, playTrack, resumeTrack, tracks]
  );

  // Penanganan saat lagu selesai
  useEffect(() => {
    const audio = audioRef.current;
    if (!audio) return;

    const onEnded = () => {
      if (isLoop) {
        audio.currentTime = 0;
        void audio.play();
      } else {
        // Putar lagu berikutnya di playlist
        const idx = tracks.findIndex((t) => t.id === currentTrackId);
        if (idx !== -1 && idx < tracks.length - 1) {
          void playTrack(tracks[idx + 1].id);
        } else if (tracks.length > 0) {
          // Balik ke awal playlist
          void playTrack(tracks[0].id);
        } else {
          setIsPlaying(false);
        }
      }
    };

    audio.addEventListener("ended", onEnded);
    return () => audio.removeEventListener("ended", onEnded);
  }, [currentTrackId, isLoop, playTrack, tracks]);

  const playNext = useCallback(async () => {
    if (tracks.length === 0) return;
    const idx = tracks.findIndex((t) => t.id === currentTrackId);
    const nextIdx = idx === -1 || idx >= tracks.length - 1 ? 0 : idx + 1;
    await playTrack(tracks[nextIdx].id);
  }, [currentTrackId, playTrack, tracks]);

  const playPrev = useCallback(async () => {
    if (tracks.length === 0) return;
    const idx = tracks.findIndex((t) => t.id === currentTrackId);
    const prevIdx = idx <= 0 ? tracks.length - 1 : idx - 1;
    await playTrack(tracks[prevIdx].id);
  }, [currentTrackId, playTrack, tracks]);

  const seek = useCallback((seconds: number) => {
    if (audioRef.current) {
      audioRef.current.currentTime = Math.max(0, Math.min(seconds, audioRef.current.duration || seconds));
      setCurrentTime(audioRef.current.currentTime);
    }
  }, []);

  const setVolume = useCallback((vol: number) => {
    const clamped = Math.max(0, Math.min(1, vol));
    setVolumeState(clamped);
    if (audioRef.current) {
      audioRef.current.volume = clamped;
    }
  }, []);

  const toggleLoop = useCallback(() => {
    setIsLoop((prev) => {
      const next = !prev;
      if (audioRef.current) audioRef.current.loop = next;
      return next;
    });
  }, []);

  const addTrack = useCallback(
    async (file: File) => {
      const meta = await dbSaveTrack(file);
      setTracks((prev) => [meta, ...prev.filter((t) => t.id !== meta.id)]);
      return meta;
    },
    []
  );

  const deleteTrack = useCallback(
    async (id: string) => {
      if (currentTrackId === id) {
        pauseTrack();
        cleanupUrl();
        setCurrentTrackId(null);
      }
      await dbDeleteTrack(id);
      setTracks((prev) => prev.filter((t) => t.id !== id));
    },
    [currentTrackId, pauseTrack]
  );

  return {
    tracks,
    currentTrackId,
    currentTrack,
    isPlaying,
    currentTime,
    duration,
    volume,
    isLoop,
    isLoading,
    addTrack,
    deleteTrack,
    playTrack,
    pauseTrack,
    resumeTrack,
    togglePlay,
    seek,
    setVolume,
    toggleLoop,
    playNext,
    playPrev,
  };
}
