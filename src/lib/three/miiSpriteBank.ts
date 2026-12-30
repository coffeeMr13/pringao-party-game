"use client";

import { assetUrl } from "@/lib/assetPath";

type Listener = () => void;

const imgCache = new Map<string, HTMLImageElement | null>();
const pending = new Set<string>();
const listeners = new Set<Listener>();
const decodedCache = new Map<string, HTMLCanvasElement>();

export function onSpritesUpdated(cb: Listener): () => void {
  listeners.add(cb);
  return () => {
    listeners.delete(cb);
  };
}

function notify() {
  listeners.forEach((cb) => cb());
}

export function getSpriteImage(url: string): HTMLImageElement | null {
  if (typeof window === "undefined") return null;
  if (imgCache.has(url)) return imgCache.get(url) ?? null;
  if (pending.has(url)) return null;

  pending.add(url);
  const img = new Image();
  img.crossOrigin = "anonymous";
  img.onload = () => {
    pending.delete(url);
    imgCache.set(url, img);
    notify();
  };
  img.onerror = () => {
    pending.delete(url);
    imgCache.set(url, null);
  };
  img.src = assetUrl(url);
  return null;
}

function hexRgb(hex: string): [number, number, number] {
  const h = hex.replace("#", "");
  const full =
    h.length === 3
      ? h
          .split("")
          .map((c) => c + c)
          .join("")
      : h;
  const n = parseInt(full, 16) || 0;
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}

function centerAlphaAtOriginalScale(
  src: HTMLCanvasElement
): HTMLCanvasElement {
  const w = src.width;
  const h = src.height;
  const ctx = src.getContext("2d")!;
  const px = ctx.getImageData(0, 0, w, h).data;

  let minX = w;
  let minY = h;
  let maxX = -1;
  let maxY = -1;

  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      if (px[(y * w + x) * 4 + 3] > 16) {
        if (x < minX) minX = x;
        if (x > maxX) maxX = x;
        if (y < minY) minY = y;
        if (y > maxY) maxY = y;
      }
    }
  }

  if (maxX < minX || maxY < minY) return src;

  const dx = Math.round(w / 2 - (minX + maxX) / 2);
  const dy = Math.round(h / 2 - (minY + maxY) / 2);

  const out = document.createElement("canvas");
  out.width = w;
  out.height = h;
  const octx = out.getContext("2d")!;
  octx.drawImage(src, dx, dy);
  return out;
}

/**
 * Decodes an official Nintendo Switch Tomodachi Life Eye channel-mask PNG:
 * - Green = white sclera
 * - Blue  = customizable iris colour
 * - Red   = soft skin-shadow upper eyelid crease (never jet black!)
 * - Black = crisp eyelash, pupil & outline
 */
export function getDecodedEyeCanvas(
  spriteId: string,
  irisHex: string,
  eyelidHex = "#C99372"
): HTMLCanvasElement | null {
  const key = `eye_${spriteId}_${irisHex}_${eyelidHex}`;
  const hit = decodedCache.get(key);
  if (hit) return hit;

  const img = getSpriteImage(`/mii-parts/eyes/${spriteId}.png`);
  if (!img) return null;

  const w = img.naturalWidth || 152;
  const h = img.naturalHeight || 128;
  const c = document.createElement("canvas");
  c.width = w;
  c.height = h;
  const ctx = c.getContext("2d")!;
  ctx.drawImage(img, 0, 0);

  const data = ctx.getImageData(0, 0, w, h);
  const px = data.data;
  const [ir, ig, ib] = hexRgb(irisHex);
  const [er, eg, eb] = hexRgb(eyelidHex);

  let irisSumX = 0;
  let irisSumY = 0;
  let irisCount = 0;

  for (let i = 0; i < px.length; i += 4) {
    const a = px[i + 3];
    if (a < 6) continue;

    const r = px[i] / 255;
    const g = px[i + 1] / 255;
    const b = px[i + 2] / 255;

    if (b > 0.35) {
      const pIdx = i / 4;
      irisSumX += pIdx % w;
      irisSumY += Math.floor(pIdx / w);
      irisCount++;
    }

    const sum = r + g + b;
    const k = Math.max(0, 1 - Math.min(1, sum));
    const norm = sum > 1 ? 1 / sum : 1;
    const wr = r * norm;
    const wg = g * norm;
    const wb = b * norm;

    // Fade outer red eyelid fold gently so eyes look clean & bright
    if (r > 0.55 && g < 0.15 && b < 0.15 && k < 0.25) {
      px[i + 3] = Math.round(a * 0.42);
    }

    // Blend sclera (white), iris, soft skin eyelid fold, and crisp dark lash/pupil
    px[i] = Math.round(wg * 255 + wb * ir + wr * er + k * 22);
    px[i + 1] = Math.round(wg * 255 + wb * ig + wr * eg + k * 16);
    px[i + 2] = Math.round(wg * 255 + wb * ib + wr * eb + k * 15);
  }
  ctx.putImageData(data, 0, 0);

  // Add glossy Tomodachi white catchlights when an iris/pupil is present
  if (irisCount > 25) {
    const cx = irisSumX / irisCount;
    const cy = irisSumY / irisCount;
    ctx.fillStyle = "rgba(255,255,255,0.96)";
    ctx.beginPath();
    ctx.arc(cx - w * 0.052, cy - h * 0.058, Math.max(4.2, w * 0.048), 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "rgba(255,255,255,0.82)";
    ctx.beginPath();
    ctx.arc(cx + w * 0.048, cy + h * 0.052, Math.max(2.1, w * 0.023), 0, Math.PI * 2);
    ctx.fill();
  }

  const centered = centerAlphaAtOriginalScale(c);
  decodedCache.set(key, centered);
  return centered;
}

/**
 * Decodes an official Tomodachi Life Mouth channel-mask PNG:
 * - Green = upper lip
 * - Red   = lower lip / tongue
 * - Blue  = white teeth
 * - Black = dark mouth interior & outline
 */
export function getDecodedMouthCanvas(
  spriteId: string,
  upperLipHex = "#D85C6C",
  lowerLipHex = "#EE7282"
): HTMLCanvasElement | null {
  const key = `mouth_${spriteId}_${upperLipHex}_${lowerLipHex}`;
  const hit = decodedCache.get(key);
  if (hit) return hit;

  const img = getSpriteImage(`/mii-parts/mouths/${spriteId}.png`);
  if (!img) return null;

  const w = img.naturalWidth || 176;
  const h = img.naturalHeight || 128;
  const c = document.createElement("canvas");
  c.width = w;
  c.height = h;
  const ctx = c.getContext("2d")!;
  ctx.drawImage(img, 0, 0);

  const data = ctx.getImageData(0, 0, w, h);
  const px = data.data;
  const [ur, ug, ub] = hexRgb(upperLipHex);
  const [lr, lg, lb] = hexRgb(lowerLipHex);

  for (let i = 0; i < px.length; i += 4) {
    const a = px[i + 3];
    if (a < 6) continue;

    const r = px[i] / 255;
    const g = px[i + 1] / 255;
    const b = px[i + 2] / 255;

    const sum = r + g + b;
    const k = Math.max(0, 1 - Math.min(1, sum));
    const norm = sum > 1 ? 1 / sum : 1;
    const wr = r * norm;
    const wg = g * norm;
    const wb = b * norm;

    px[i] = Math.round(wg * ur + wr * lr + wb * 255 + k * 42);
    px[i + 1] = Math.round(wg * ug + wr * lg + wb * 255 + k * 18);
    px[i + 2] = Math.round(wg * ub + wr * lb + wb * 255 + k * 22);
  }
  ctx.putImageData(data, 0, 0);

  const centeredMouth = centerAlphaAtOriginalScale(c);
  decodedCache.set(key, centeredMouth);
  return centeredMouth;
}

/**
 * Converts an official white-on-black Eyebrow PNG mask into a clean tinted
 * transparent eyebrow sprite (handles both opaque black & transparent PNGs).
 */
export function getDecodedBrowCanvas(
  spriteId: string,
  browHex: string
): HTMLCanvasElement | null {
  const key = `brow_${spriteId}_${browHex}`;
  const hit = decodedCache.get(key);
  if (hit) return hit;

  const img = getSpriteImage(`/mii-parts/brows/${spriteId}.png`);
  if (!img) return null;

  const w = img.naturalWidth || 144;
  const h = img.naturalHeight || 128;
  const c = document.createElement("canvas");
  c.width = w;
  c.height = h;
  const ctx = c.getContext("2d")!;
  ctx.drawImage(img, 0, 0);

  const data = ctx.getImageData(0, 0, w, h);
  const px = data.data;
  const [br, bg, bb] = hexRgb(browHex);

  for (let i = 0; i < px.length; i += 4) {
    const origAlpha = px[i + 3] / 255;
    if (origAlpha < 0.02) {
      px[i + 3] = 0;
      continue;
    }
    // White stroke on opaque black background -> use luminance as alpha!
    const lum = (0.299 * px[i] + 0.587 * px[i + 1] + 0.114 * px[i + 2]) / 255;
    const alpha = Math.max(0, Math.min(255, Math.round(lum * origAlpha * 255)));
    px[i] = br;
    px[i + 1] = bg;
    px[i + 2] = bb;
    px[i + 3] = alpha < 12 ? 0 : alpha;
  }
  ctx.putImageData(data, 0, 0);

  const centeredBrow = centerAlphaAtOriginalScale(c);
  decodedCache.set(key, centeredBrow);
  return centeredBrow;
}
