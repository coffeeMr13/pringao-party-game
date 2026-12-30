"use client";

import { assetUrl } from "@/lib/assetPath";
import type { DifficultyLevel } from "@/types/game";

export type BgmScene = "off" | "creator" | "lobby" | "voting";
export type MiiSpeechMood = "happy" | "curious" | "shy" | "shock" | "panic";

let audioCtx: AudioContext | null = null;
let soundEnabled = true;
let musicEnabled = true;

let currentBgmScene: BgmScene = "off";
let bgmAudio: HTMLAudioElement | null = null;

function getAudioContext(): AudioContext | null {
  if (typeof window === "undefined") return null;
  if (!audioCtx) {
    const Ctx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext })
        .webkitAudioContext;
    if (Ctx) {
      audioCtx = new Ctx();
    }
  }
  if (audioCtx && audioCtx.state === "suspended") {
    audioCtx.resume().catch(() => {});
  }
  return audioCtx;
}

export function setSoundEnabled(enabled: boolean): void {
  soundEnabled = enabled;
  syncBgmPlayback();
}

export function isSoundEnabled(): boolean {
  return soundEnabled;
}

export function setMusicEnabled(enabled: boolean): void {
  musicEnabled = enabled;
  syncBgmPlayback();
}

export function isMusicEnabled(): boolean {
  return musicEnabled;
}

/** Call on first user click/tap so iOS Safari unlocks Web Audio playback. */
export function unlockAudio(): void {
  const ctx = getAudioContext();
  if (ctx) {
    try {
      const buffer = ctx.createBuffer(1, 1, 22050);
      const source = ctx.createBufferSource();
      source.buffer = buffer;
      source.connect(ctx.destination);
      source.start(0);
    } catch {
      // Ignore autoplay errors
    }
  }
  syncBgmPlayback();
}

function hashSeed(seed = "mii"): number {
  let h = 2166136261;
  for (let i = 0; i < seed.length; i++) {
    h ^= seed.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return Math.abs(h);
}

/** Play a soft wooden marimba note (core Tomodachi Life instrument). */
function playMarimbaNote(
  ctx: AudioContext,
  freq: number,
  startTime: number,
  duration: number,
  volume: number,
  type: OscillatorType = "triangle"
): void {
  const osc = ctx.createOscillator();
  const overtone = ctx.createOscillator();
  const gain = ctx.createGain();
  const overGain = ctx.createGain();

  osc.type = type;
  osc.frequency.setValueAtTime(freq, startTime);

  overtone.type = "sine";
  overtone.frequency.setValueAtTime(freq * 2, startTime);

  gain.gain.setValueAtTime(0.0001, startTime);
  gain.gain.linearRampToValueAtTime(volume, startTime + 0.01);
  gain.gain.exponentialRampToValueAtTime(0.0001, startTime + duration);

  overGain.gain.setValueAtTime(0.0001, startTime);
  overGain.gain.linearRampToValueAtTime(volume * 0.25, startTime + 0.008);
  overGain.gain.exponentialRampToValueAtTime(0.0001, startTime + duration * 0.55);

  osc.connect(gain);
  overtone.connect(overGain);
  overGain.connect(gain);
  gain.connect(ctx.destination);

  osc.start(startTime);
  overtone.start(startTime);
  osc.stop(startTime + duration + 0.02);
  overtone.stop(startTime + duration + 0.02);
}

/** Warm Nintendo Tomodachi Life wooden bubble pop! */
export function playPop(): void {
  if (!soundEnabled) return;
  const ctx = getAudioContext();
  if (!ctx) return;

  const now = ctx.currentTime;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();

  osc.type = "sine";
  osc.frequency.setValueAtTime(580, now);
  osc.frequency.exponentialRampToValueAtTime(920, now + 0.055);

  gain.gain.setValueAtTime(0.001, now);
  gain.gain.linearRampToValueAtTime(0.13, now + 0.008);
  gain.gain.exponentialRampToValueAtTime(0.001, now + 0.085);

  osc.connect(gain);
  gain.connect(ctx.destination);
  osc.start(now);
  osc.stop(now + 0.09);

  playMarimbaNote(ctx, 783.99, now, 0.06, 0.045, "triangle");
}

/** Bouncy 2-note wooden marimba step for switching creator tabs. */
export function playTabSwitch(): void {
  if (!soundEnabled) return;
  const ctx = getAudioContext();
  if (!ctx) return;

  const now = ctx.currentTime;
  playMarimbaNote(ctx, 587.33, now, 0.09, 0.085, "triangle");
  playMarimbaNote(ctx, 783.99, now + 0.045, 0.11, 0.075, "triangle");
}

const PLUCK_SCALE = [523.25, 587.33, 659.25, 783.99, 880.0, 1046.5];
let pluckIdx = 0;

/** Playful pentatonic kalimba/pizzicato pluck when customizing Mii features. */
export function playCustomizePluck(hint?: number): void {
  if (!soundEnabled) return;
  const ctx = getAudioContext();
  if (!ctx) return;

  const idx =
    hint !== undefined
      ? Math.abs(Math.floor(hint)) % PLUCK_SCALE.length
      : pluckIdx++ % PLUCK_SCALE.length;
  const freq = PLUCK_SCALE[idx];
  const now = ctx.currentTime;
  playMarimbaNote(ctx, freq, now, 0.14, 0.095, "triangle");
}

/** Light airy camera shutter chime for 3D camera presets/zoom/rotate. */
export function playCameraTick(): void {
  if (!soundEnabled) return;
  const ctx = getAudioContext();
  if (!ctx) return;

  const now = ctx.currentTime;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();

  osc.type = "sine";
  osc.frequency.setValueAtTime(1046.5, now);
  osc.frequency.exponentialRampToValueAtTime(1318.5, now + 0.04);

  gain.gain.setValueAtTime(0.001, now);
  gain.gain.linearRampToValueAtTime(0.06, now + 0.006);
  gain.gain.exponentialRampToValueAtTime(0.001, now + 0.07);

  osc.connect(gain);
  gain.connect(ctx.destination);
  osc.start(now);
  osc.stop(now + 0.08);
}

/** Playful 5-note Mii-Maker arpeggio + happy Mii voice chirp! */
export function playRandomizeJingle(seed = "random"): void {
  if (!soundEnabled) return;
  const ctx = getAudioContext();
  if (!ctx) return;

  const now = ctx.currentTime;
  const notes = [523.25, 659.25, 783.99, 987.77, 1046.5];
  notes.forEach((f, i) => {
    playMarimbaNote(ctx, f, now + i * 0.048, 0.16, 0.075, "triangle");
  });
  window.setTimeout(() => playMiiSpeech(seed, "happy"), 190);
}

/**
 * Formant-filtered synthetic Tomodachi Life Mii voice babble!
 * Deterministic base pitch per player/seed so each Mii has its own signature voice.
 */
export function playMiiSpeech(
  seed = "mii",
  mood: MiiSpeechMood = "happy"
): void {
  if (!soundEnabled) return;
  const ctx = getAudioContext();
  if (!ctx) return;

  const h = hashSeed(seed);
  const basePitch = 175 + (h % 156); // 175..330 Hz
  const syllableCount =
    mood === "shock" || mood === "panic" ? 4 : 3 + (h % 3); // 3..5

  const vowels: [number, number][] = [
    [680, 1320], // a
    [500, 1850], // e
    [420, 2180], // i
    [520, 1120], // o
    [480, 1450], // u
  ];

  const now = ctx.currentTime;
  let t = now + 0.01;

  for (let i = 0; i < syllableCount; i++) {
    const dur =
      mood === "panic"
        ? 0.055 + ((h + i * 17) % 20) / 1000
        : 0.062 + ((h + i * 29) % 26) / 1000;
    const gap = 0.018 + ((h + i * 13) % 16) / 1000;

    const [f1Base, f2Base] = vowels[(h + i * 3) % vowels.length];
    const osc = ctx.createOscillator();
    osc.type = "sawtooth";

    const f1 = ctx.createBiquadFilter();
    f1.type = "bandpass";
    f1.frequency.setValueAtTime(f1Base, t);
    f1.Q.setValueAtTime(5.5, t);

    const f2 = ctx.createBiquadFilter();
    f2.type = "bandpass";
    f2.frequency.setValueAtTime(f2Base, t);
    f2.Q.setValueAtTime(5.5, t);

    const f1Gain = ctx.createGain();
    f1Gain.gain.value = 0.85;
    const f2Gain = ctx.createGain();
    f2Gain.gain.value = 0.55;

    const env = ctx.createGain();
    env.gain.setValueAtTime(0.0001, t);
    env.gain.linearRampToValueAtTime(0.11, t + 0.012);
    env.gain.setValueAtTime(0.095, t + dur * 0.6);
    env.gain.exponentialRampToValueAtTime(0.0001, t + dur);

    // Pitch contour per mood
    const jitter = 0.92 + (((h + i * 41) % 19) / 100);
    let pStart = basePitch * jitter;
    let pEnd = pStart;

    if (mood === "happy") {
      pEnd = pStart * (i === syllableCount - 1 ? 1.28 : 1.08);
    } else if (mood === "curious") {
      pEnd = pStart * (i === syllableCount - 1 ? 1.42 : 1.04);
    } else if (mood === "shy") {
      pStart *= 1.08;
      pEnd = pStart * 0.92;
    } else if (mood === "shock") {
      pStart *= 1.24;
      pEnd = pStart * 1.18;
    } else if (mood === "panic") {
      pStart *= i % 2 === 0 ? 1.38 : 1.18;
      pEnd = pStart * 0.86;
    }

    osc.frequency.setValueAtTime(pStart, t);
    osc.frequency.exponentialRampToValueAtTime(Math.max(100, pEnd), t + dur);

    osc.connect(f1);
    osc.connect(f2);
    f1.connect(f1Gain);
    f2.connect(f2Gain);
    f1Gain.connect(env);
    f2Gain.connect(env);
    env.connect(ctx.destination);

    osc.start(t);
    osc.stop(t + dur + 0.015);

    t += dur + gap;
  }
}

/** Tomodachi Apartment "Ding-Dong!" marimba doorbell when someone joins. */
export function playJoinChime(): void {
  if (!soundEnabled) return;
  const ctx = getAudioContext();
  if (!ctx) return;

  const now = ctx.currentTime;
  // Classic Ding-Dong (E5 -> C5)
  playMarimbaNote(ctx, 659.25, now, 0.22, 0.12, "triangle");
  playMarimbaNote(ctx, 523.25, now + 0.16, 0.34, 0.12, "triangle");
  // Warm C-E-G-C6 shimmer tail
  [523.25, 659.25, 783.99, 1046.5].forEach((freq, i) => {
    playMarimbaNote(ctx, freq, now + 0.32 + i * 0.045, 0.26, 0.06, "sine");
  });
}

export function playThemeChangeSound(level: DifficultyLevel): void {
  if (!soundEnabled) return;
  const ctx = getAudioContext();
  if (!ctx) return;

  const now = ctx.currentTime;
  const sequences: Record<DifficultyLevel, number[]> = {
    normal: [523.25, 659.25, 783.99],
    picante: [440, 554.37, 659.25, 880],
    caotico: [311.13, 466.16, 622.25, 932.33],
  };
  const wave: OscillatorType =
    level === "normal"
      ? "triangle"
      : level === "picante"
        ? "sawtooth"
        : "square";

  sequences[level].forEach((freq, i) => {
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    const filter = ctx.createBiquadFilter();
    filter.type = "lowpass";
    filter.frequency.value = 1800;

    const t = now + i * 0.07;
    osc.type = wave;
    osc.frequency.setValueAtTime(freq, t);

    gain.gain.setValueAtTime(0.001, t);
    gain.gain.linearRampToValueAtTime(0.1, t + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.001, t + 0.22);

    osc.connect(filter);
    filter.connect(gain);
    gain.connect(ctx.destination);
    osc.start(t);
    osc.stop(t + 0.24);
  });
}

export function playVoteLock(): void {
  if (!soundEnabled) return;
  const ctx = getAudioContext();
  if (!ctx) return;

  const now = ctx.currentTime;
  playMarimbaNote(ctx, 523.25, now, 0.11, 0.12, "triangle");
  playMarimbaNote(ctx, 783.99, now + 0.07, 0.16, 0.12, "triangle");
}

export function playCountdownTick(step: 3 | 2 | 1): void {
  if (!soundEnabled) return;
  const ctx = getAudioContext();
  if (!ctx) return;

  const now = ctx.currentTime;
  const freqMap: Record<3 | 2 | 1, number> = {
    3: 392.0,
    2: 493.88,
    1: 659.25,
  };

  playMarimbaNote(ctx, freqMap[step], now, 0.24, 0.16, "triangle");
}

/** Dramatic pulsing siren alarm for the Red Screen climax! */
export function playRedScreenSiren(): void {
  if (!soundEnabled) return;
  const ctx = getAudioContext();
  if (!ctx) return;

  const now = ctx.currentTime;
  const pulses = 3;
  const pulseDur = 0.65;

  for (let i = 0; i < pulses; i++) {
    const start = now + i * pulseDur;
    const mid = start + pulseDur * 0.48;
    const end = start + pulseDur * 0.96;

    const osc = ctx.createOscillator();
    const gain = ctx.createGain();

    osc.type = "sawtooth";
    osc.frequency.setValueAtTime(580, start);
    osc.frequency.exponentialRampToValueAtTime(1040, mid);
    osc.frequency.exponentialRampToValueAtTime(560, end);

    const filter = ctx.createBiquadFilter();
    filter.type = "lowpass";
    filter.frequency.setValueAtTime(1700, start);

    gain.gain.setValueAtTime(0.001, start);
    gain.gain.linearRampToValueAtTime(0.15, start + 0.05);
    gain.gain.setValueAtTime(0.14, mid);
    gain.gain.exponentialRampToValueAtTime(0.001, end);

    osc.connect(filter);
    filter.connect(gain);
    gain.connect(ctx.destination);

    osc.start(start);
    osc.stop(end + 0.02);
  }
}

/** Cheerful Nintendo-style fanfare for players who dodged the Red Screen! */
export function playSafeFanfare(): void {
  if (!soundEnabled) return;
  const ctx = getAudioContext();
  if (!ctx) return;

  const now = ctx.currentTime;
  const chord = [523.25, 659.25, 783.99, 1046.5];

  chord.forEach((freq, i) => {
    playMarimbaNote(ctx, freq, now + i * 0.065, 0.36, 0.11, "triangle");
  });
}

// =========================================================================
// User-Provided Tomodachi Background Song (/audio/tomodachi_bgm.mp3)
// =========================================================================

function syncBgmPlayback(): void {
  if (typeof window === "undefined") return;
  if (!bgmAudio) {
    bgmAudio = new Audio(assetUrl("/audio/tomodachi_bgm.mp3"));
    bgmAudio.loop = true;
    bgmAudio.preload = "auto";
  }

  const shouldPlay =
    soundEnabled && musicEnabled && currentBgmScene !== "off";

  if (!shouldPlay) {
    if (!bgmAudio.paused) {
      bgmAudio.pause();
    }
    return;
  }

  bgmAudio.volume = currentBgmScene === "voting" ? 0.24 : 0.36;
  if (bgmAudio.paused) {
    bgmAudio.play().catch(() => {});
  }
}

/** Controls continuous playback of the uploaded Tomodachi BGM song across screens. */
export function setBgmScene(scene: BgmScene): void {
  if (currentBgmScene === scene) return;
  currentBgmScene = scene;
  syncBgmPlayback();
}

export function vibrateDevice(pattern: number | number[]): void {
  if (typeof navigator === "undefined") return;
  try {
    if ("vibrate" in navigator && typeof navigator.vibrate === "function") {
      navigator.vibrate(pattern);
    }
  } catch {
    // Ignore unsupported or gesture-locked vibration
  }
}
