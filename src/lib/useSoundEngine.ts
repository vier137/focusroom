"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import type { SoundId } from "./types";
import { getAudioCtor } from "./audio";

export const SOUNDS: { id: SoundId; name: string; desc: string }[] = [
  { id: "rain", name: "Hujan Lembut", desc: "Rintik hujan alami yang tenang tanpa desis kasar." },
  { id: "waves", name: "Ombak Samudra", desc: "Deru ombak pasang surut yang dalam dan berirama." },
  { id: "cafe", name: "Kedai Kopi", desc: "Suasana hangat ruangan kafe dengan resonansi samar." },
  { id: "white", name: "Noise Cokelat", desc: "Frekuensi rendah yang dalam dan hangat untuk fokus total." },
];

export type SoundApi = {
  playingId: SoundId | null;
  supported: boolean;
  play: (id: SoundId) => void;
  stop: () => void;
};

type NoiseKind = "white" | "pink" | "brown";

/**
 * Generator suara sintetis Web Audio API.
 * Dioptimalkan dengan filter akustik hangat dan multi-layer
 * agar tidak terdengar seperti desis/kresek kasar.
 */
export function useSoundEngine(volume: number): SoundApi {
  const ctxRef = useRef<AudioContext | null>(null);
  const masterRef = useRef<GainNode | null>(null);
  const nodesRef = useRef<(AudioNode | { stop: () => void; disconnect: () => void })[]>([]);
  const intervalsRef = useRef<number[]>([]);
  const [playingId, setPlayingId] = useState<SoundId | null>(null);
  const [supported, setSupported] = useState(true);

  useEffect(() => {
    setSupported(getAudioCtor() !== null);
  }, []);

  useEffect(() => {
    const ctx = ctxRef.current;
    const master = masterRef.current;
    if (ctx && master) {
      master.gain.setTargetAtTime(volume * 0.7, ctx.currentTime, 0.05);
    }
  }, [volume]);

  const teardown = () => {
    intervalsRef.current.forEach((id) => window.clearInterval(id));
    intervalsRef.current = [];

    nodesRef.current.forEach((n) => {
      try {
        if ("stop" in n && typeof n.stop === "function") {
          n.stop();
        }
      } catch {
        /* sudah berhenti */
      }
      try {
        n.disconnect();
      } catch {
        /* sudah terputus */
      }
    });
    nodesRef.current = [];
  };

  const stop = useCallback(() => {
    teardown();
    setPlayingId(null);
  }, []);

  const play = useCallback(
    (id: SoundId) => {
      const Ctor = getAudioCtor();
      if (!Ctor) return;
      if (!ctxRef.current) {
        const c = new Ctor();
        const m = c.createGain();
        m.gain.value = volume * 0.7;
        m.connect(c.destination);
        ctxRef.current = c;
        masterRef.current = m;
      }
      const ctx = ctxRef.current;
      const master = masterRef.current as GainNode;
      void ctx.resume();
      teardown();

      // Helper pembuat buffer noise berkualitas
      const makeNoiseBuffer = (kind: NoiseKind) => {
        const len = ctx.sampleRate * 5;
        const buf = ctx.createBuffer(1, len, ctx.sampleRate);
        const d = buf.getChannelData(0);
        let b0 = 0, b1 = 0, b2 = 0, b3 = 0, b4 = 0, b5 = 0, b6 = 0, last = 0;
        for (let i = 0; i < len; i++) {
          const w = Math.random() * 2 - 1;
          if (kind === "white") {
            d[i] = w * 0.5;
          } else if (kind === "pink") {
            b0 = 0.99886 * b0 + w * 0.0555179;
            b1 = 0.99332 * b1 + w * 0.0750759;
            b2 = 0.969 * b2 + w * 0.153852;
            b3 = 0.8665 * b3 + w * 0.3104856;
            b4 = 0.55 * b4 + w * 0.5329522;
            b5 = -0.7616 * b5 - w * 0.016898;
            d[i] = (b0 + b1 + b2 + b3 + b4 + b5 + b6 + w * 0.5362) * 0.09;
            b6 = w * 0.115926;
          } else {
            // Brown noise: integrasi acak yang menghasilkan frekuensi rendah hangat
            last = (last + 0.02 * w) / 1.02;
            d[i] = last * 2.8;
          }
        }
        const src = ctx.createBufferSource();
        src.buffer = buf;
        src.loop = true;
        src.start();
        nodesRef.current.push(src);
        return src;
      };

      const makeFilter = (type: BiquadFilterType, freq: number, q = 0.7) => {
        const f = ctx.createBiquadFilter();
        f.type = type;
        f.frequency.value = freq;
        f.Q.value = q;
        nodesRef.current.push(f);
        return f;
      };

      if (id === "rain") {
        // HUJAN ALAMI: Pink noise lembut dengan pemotongan desis tajam & rintik tetesan
        const bodyGain = ctx.createGain();
        bodyGain.gain.value = 0.75;
        nodesRef.current.push(bodyGain);

        // Filter dasar: potong desis kasar di atas 1000Hz, angkat frekuensi air
        const lowpass = makeFilter("lowpass", 950, 0.6);
        const highpass = makeFilter("highpass", 180, 0.5);

        makeNoiseBuffer("pink").connect(highpass).connect(lowpass).connect(bodyGain);

        // Layer rintik tetesan air lembut
        const patterGain = ctx.createGain();
        patterGain.gain.value = 0.22;
        nodesRef.current.push(patterGain);

        const patterFilter = makeFilter("bandpass", 1400, 1.2);
        const patterLfo = ctx.createOscillator();
        patterLfo.frequency.value = 0.35;
        const patterMod = ctx.createGain();
        patterMod.gain.value = 0.12;
        patterLfo.connect(patterMod).connect(patterGain.gain);
        patterLfo.start();
        nodesRef.current.push(patterLfo, patterMod);

        makeNoiseBuffer("pink").connect(patterFilter).connect(patterGain);

        bodyGain.connect(master);
        patterGain.connect(master);
      } else if (id === "waves") {
        // OMBAK LAUT: Brown noise dalam dengan ayunan LFO lambat menyerupai deburan ombak
        const lowpass = makeFilter("lowpass", 320, 0.9);
        const swellGain = ctx.createGain();
        swellGain.gain.value = 0.45;
        nodesRef.current.push(swellGain);

        // LFO ganda untuk gelombang alami yang tidak monoton
        const lfo1 = ctx.createOscillator();
        lfo1.frequency.value = 0.065;
        const depth1 = ctx.createGain();
        depth1.gain.value = 0.35;
        lfo1.connect(depth1).connect(swellGain.gain);
        lfo1.start();

        const lfo2 = ctx.createOscillator();
        lfo2.frequency.value = 0.04;
        const depth2 = ctx.createGain();
        depth2.gain.value = 0.15;
        lfo2.connect(depth2).connect(swellGain.gain);
        lfo2.start();

        nodesRef.current.push(lfo1, depth1, lfo2, depth2);

        makeNoiseBuffer("brown").connect(lowpass).connect(swellGain).connect(master);
      } else if (id === "cafe") {
        // KAFE: Resonansi hangat ruang kopi dan gumam samar (bukan sekadar kresek)
        const roomTone = makeFilter("lowpass", 280, 0.7);
        const roomGain = ctx.createGain();
        roomGain.gain.value = 0.45;
        nodesRef.current.push(roomGain);
        makeNoiseBuffer("brown").connect(roomTone).connect(roomGain).connect(master);

        // Gumaman akustik ruang
        const murmur = makeFilter("bandpass", 480, 1.4);
        const murmurGain = ctx.createGain();
        murmurGain.gain.value = 0.3;
        nodesRef.current.push(murmurGain);

        const murmurLfo = ctx.createOscillator();
        murmurLfo.frequency.value = 0.2;
        const murmurDepth = ctx.createGain();
        murmurDepth.gain.value = 0.12;
        murmurLfo.connect(murmurDepth).connect(murmurGain.gain);
        murmurLfo.start();
        nodesRef.current.push(murmurLfo, murmurDepth);

        makeNoiseBuffer("pink").connect(murmur).connect(murmurGain).connect(master);

        // Efek denting halus cangkir/kopi yang sesekali muncul secara periodik
        const playSoftClink = () => {
          if (!ctxRef.current || ctxRef.current.state !== "running") return;
          try {
            const osc = ctx.createOscillator();
            const gain = ctx.createGain();
            osc.type = "sine";
            // Frekuensi denting cangkir keramik lembut
            osc.frequency.setValueAtTime(1450 + Math.random() * 200, ctx.currentTime);
            gain.gain.setValueAtTime(0.0001, ctx.currentTime);
            gain.gain.exponentialRampToValueAtTime(0.04 * (volume * 0.7), ctx.currentTime + 0.02);
            gain.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + 0.35);
            osc.connect(gain).connect(master);
            osc.start();
            osc.stop(ctx.currentTime + 0.4);
          } catch {
            /* abaikan */
          }
        };

        const intervalId = window.setInterval(() => {
          if (Math.random() > 0.35) playSoftClink();
        }, 8000);
        intervalsRef.current.push(intervalId);
      } else {
        // NOISE COKELAT / DEEP FOCUS: Frekuensi rendah tebal dan lembut peredam bising
        const lowpass = makeFilter("lowpass", 380, 0.8);
        const gain = ctx.createGain();
        gain.gain.value = 0.65;
        nodesRef.current.push(gain);
        makeNoiseBuffer("brown").connect(lowpass).connect(gain).connect(master);
      }

      setPlayingId(id);
    },
    [volume]
  );

  useEffect(
    () => () => {
      teardown();
      void ctxRef.current?.close();
    },
    []
  );

  return { playingId, supported, play, stop };
}
