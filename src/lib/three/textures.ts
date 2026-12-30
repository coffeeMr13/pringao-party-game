"use client";

import * as THREE from "three";
import type {
  DifficultyLevel,
  EyewearId,
  FacialHairId,
  HeadwearId,
  OutfitStyleId,
} from "@/types/game";

const wallpaperCache = new Map<DifficultyLevel, THREE.CanvasTexture>();
let woodFloorCache: THREE.CanvasTexture | null = null;
const paperAccessoryCache = new Map<string, THREE.CanvasTexture>();
const propTextureCache = new Map<string, THREE.CanvasTexture>();

/** Tomodachi corner-room wallpaper with soft squiggles, rings, capsules & triangles. */
export function getWallpaperTexture(level: DifficultyLevel): THREE.CanvasTexture {
  const cached = wallpaperCache.get(level);
  if (cached) return cached;

  const size = 256;
  const canvas = document.createElement("canvas");
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext("2d")!;

  const palette: Record<DifficultyLevel, { bg: string; weave: string; doodle: string }> = {
    normal: { bg: "#FF8B6A", weave: "rgba(255,255,255,0.06)", doodle: "rgba(255, 224, 200, 0.3)" },
    picante: { bg: "#D63447", weave: "rgba(255,230,200,0.06)", doodle: "rgba(255, 198, 178, 0.3)" },
    caotico: { bg: "#6D35C9", weave: "rgba(255,255,255,0.06)", doodle: "rgba(233, 213, 255, 0.3)" },
  };

  const p = palette[level];
  ctx.fillStyle = p.bg;
  ctx.fillRect(0, 0, size, size);

  ctx.fillStyle = p.weave;
  for (let y = 0; y < size; y += 8) ctx.fillRect(0, y, size, 1);
  for (let x = 0; x < size; x += 8) ctx.fillRect(x, 0, 1, size);

  ctx.strokeStyle = p.doodle;
  ctx.lineWidth = 7;
  ctx.lineCap = "round";
  ctx.lineJoin = "round";

  const squiggle = (x: number, y: number, rot: number) => {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(rot);
    ctx.beginPath();
    ctx.moveTo(-26, 6);
    ctx.quadraticCurveTo(-8, -16, 10, 0);
    ctx.quadraticCurveTo(22, 10, 32, -4);
    ctx.stroke();
    ctx.restore();
  };
  squiggle(54, 48, 0.35);
  squiggle(196, 134, -0.55);
  squiggle(78, 206, 0.7);
  squiggle(205, 36, 0.2);

  ctx.lineWidth = 6;
  ctx.beginPath();
  ctx.arc(146, 68, 17, 0, Math.PI * 2);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(38, 138, 13, 0, Math.PI * 2);
  ctx.stroke();

  ctx.save();
  ctx.translate(148, 198);
  ctx.rotate(-0.4);
  ctx.beginPath();
  ctx.roundRect(-18, -8, 36, 16, 8);
  ctx.stroke();
  ctx.restore();

  ctx.beginPath();
  ctx.moveTo(224, 210);
  ctx.lineTo(240, 236);
  ctx.lineTo(208, 236);
  ctx.closePath();
  ctx.stroke();

  ctx.beginPath();
  ctx.moveTo(116, 128);
  ctx.lineTo(130, 150);
  ctx.lineTo(102, 150);
  ctx.closePath();
  ctx.stroke();

  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(9, 2);
  tex.colorSpace = THREE.SRGBColorSpace;
  wallpaperCache.set(level, tex);
  return tex;
}

/** Warm wooden parquet floor. */
export function getWoodFloorTexture(): THREE.CanvasTexture {
  if (woodFloorCache) return woodFloorCache;

  const size = 256;
  const canvas = document.createElement("canvas");
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext("2d")!;

  ctx.fillStyle = "#D48836";
  ctx.fillRect(0, 0, size, size);

  const plankH = 32;
  const plankColors = ["#D98E3A", "#CD7F2E", "#DF9642", "#C97A2B"];
  for (let row = 0; row < size / plankH; row++) {
    const y = row * plankH;
    const offset = (row % 2) * 64;
    for (let col = -1; col < 3; col++) {
      const x = col * 128 + offset;
      ctx.fillStyle = plankColors[(row + Math.abs(col)) % plankColors.length];
      ctx.fillRect(x, y, 126, plankH - 2);
      ctx.fillStyle = "rgba(120, 62, 16, 0.14)";
      ctx.fillRect(x + 8, y + 8, 92, 2);
      ctx.fillRect(x + 28, y + 19, 76, 1.5);
    }
    ctx.fillStyle = "rgba(105, 52, 12, 0.35)";
    ctx.fillRect(0, y + plankH - 2, size, 2);
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(12, 12);
  tex.colorSpace = THREE.SRGBColorSpace;
  woodFloorCache = tex;
  return tex;
}

/**
 * Clothing texture wrapped around the lathe torso (front = canvas centre).
 * The bottom band is painted with the trousers colour so the hips read as pants.
 */
export function createOutfitTexture(
  style: OutfitStyleId,
  color: string,
  pantsColor = "#354A6A"
): THREE.CanvasTexture {
  const w = 256;
  const h = 128;
  const canvas = document.createElement("canvas");
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext("2d")!;

  ctx.fillStyle = color;
  ctx.fillRect(0, 0, w, h);

  switch (style) {
    case "doodle": {
      ctx.strokeStyle = "rgba(255,255,255,0.3)";
      ctx.lineWidth = 4;
      ctx.lineCap = "round";
      for (let x = 16; x < w; x += 44) {
        for (let y = 22; y < 96; y += 36) {
          ctx.beginPath();
          ctx.arc(x, y, 5, 0, Math.PI * 2);
          ctx.stroke();
          ctx.beginPath();
          ctx.moveTo(x + 14, y + 10);
          ctx.quadraticCurveTo(x + 22, y, x + 30, y + 12);
          ctx.stroke();
        }
      }
      ctx.fillStyle = "rgba(255,255,255,0.35)";
      ctx.fillRect(0, 0, w, 8);
      break;
    }
    case "jacket": {
      ctx.fillStyle = "#F5F0E1";
      ctx.fillRect(104, 0, 48, 100);
      ctx.fillStyle = "rgba(0,0,0,0.22)";
      ctx.beginPath();
      ctx.moveTo(104, 0);
      ctx.lineTo(90, 44);
      ctx.lineTo(104, 50);
      ctx.closePath();
      ctx.fill();
      ctx.beginPath();
      ctx.moveTo(152, 0);
      ctx.lineTo(166, 44);
      ctx.lineTo(152, 50);
      ctx.closePath();
      ctx.fill();
      break;
    }
    case "hoodie": {
      ctx.fillStyle = "rgba(0,0,0,0.16)";
      ctx.beginPath();
      ctx.roundRect(94, 60, 68, 34, 12);
      ctx.fill();
      ctx.strokeStyle = "#FFFFFF";
      ctx.lineWidth = 4;
      ctx.lineCap = "round";
      ctx.beginPath();
      ctx.moveTo(118, 8);
      ctx.lineTo(116, 46);
      ctx.moveTo(138, 8);
      ctx.lineTo(140, 46);
      ctx.stroke();
      break;
    }
    case "stripes": {
      ctx.fillStyle = "rgba(255,255,255,0.85)";
      for (let y = 14; y < 96; y += 22) ctx.fillRect(0, y, w, 9);
      break;
    }
    case "vest": {
      ctx.fillStyle = "#FFFFFF";
      ctx.beginPath();
      ctx.moveTo(104, 0);
      ctx.lineTo(152, 0);
      ctx.lineTo(128, 42);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = "#FF8A00";
      ctx.beginPath();
      ctx.moveTo(123, 10);
      ctx.lineTo(133, 10);
      ctx.lineTo(135, 38);
      ctx.lineTo(128, 48);
      ctx.lineTo(121, 38);
      ctx.closePath();
      ctx.fill();
      break;
    }
  }

  // Trousers band + belt line
  ctx.fillStyle = pantsColor;
  ctx.fillRect(0, 100, w, 28);
  ctx.fillStyle = "rgba(0,0,0,0.18)";
  ctx.fillRect(0, 98, w, 3);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

/** Flat "paper cut-out" accessory textures (crown, bow…). */
export function getPaperAccessoryTexture(
  kind: EyewearId | HeadwearId | FacialHairId
): THREE.CanvasTexture | null {
  if (kind !== "crown" && kind !== "bow") return null;
  const cached = paperAccessoryCache.get(kind);
  if (cached) return cached;

  const w = 192;
  const h = 128;
  const canvas = document.createElement("canvas");
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext("2d")!;
  const ink = "#2A1E18";
  ctx.lineJoin = "round";
  ctx.lineCap = "round";

  if (kind === "crown") {
    // White paper border
    ctx.strokeStyle = "#FFFFFF";
    ctx.lineWidth = 14;
    ctx.beginPath();
    ctx.moveTo(34, 102);
    ctx.lineTo(24, 34);
    ctx.lineTo(64, 62);
    ctx.lineTo(96, 20);
    ctx.lineTo(128, 62);
    ctx.lineTo(168, 34);
    ctx.lineTo(158, 102);
    ctx.closePath();
    ctx.stroke();

    ctx.fillStyle = "#FFB703";
    ctx.strokeStyle = ink;
    ctx.lineWidth = 5;
    ctx.fill();
    ctx.stroke();
    const jewels: [number, number, string][] = [
      [96, 76, "#E11D48"],
      [58, 82, "#2EA8F2"],
      [134, 82, "#29B87A"],
    ];
    jewels.forEach(([x, y, c]) => {
      ctx.fillStyle = c;
      ctx.beginPath();
      ctx.arc(x, y, 8, 0, Math.PI * 2);
      ctx.fill();
    });
  } else {
    ctx.strokeStyle = "#FFFFFF";
    ctx.lineWidth = 14;
    ctx.beginPath();
    ctx.moveTo(96, 64);
    ctx.lineTo(32, 26);
    ctx.quadraticCurveTo(20, 64, 34, 102);
    ctx.closePath();
    ctx.moveTo(96, 64);
    ctx.lineTo(160, 26);
    ctx.quadraticCurveTo(172, 64, 158, 102);
    ctx.closePath();
    ctx.stroke();

    ctx.fillStyle = "#FF6B9D";
    ctx.strokeStyle = ink;
    ctx.lineWidth = 5;
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = "#FF9EBD";
    ctx.beginPath();
    ctx.arc(96, 64, 18, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  paperAccessoryCache.set(kind, tex);
  return tex;
}

/** Speech bubble sprite. "…" renders the neutral "they're chatting" dots. */
export function getBubbleTexture(text: string, bg = "#FFFFFF"): THREE.CanvasTexture {
  const key = `bubble_${text}_${bg}`;
  const cached = propTextureCache.get(key);
  if (cached) return cached;

  const size = 128;
  const canvas = document.createElement("canvas");
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext("2d")!;

  ctx.fillStyle = bg;
  ctx.strokeStyle = "#2B2638";
  ctx.lineWidth = 6;
  ctx.beginPath();
  ctx.roundRect(14, 14, 100, 78, 34);
  ctx.fill();
  ctx.stroke();

  ctx.beginPath();
  ctx.moveTo(50, 90);
  ctx.lineTo(58, 114);
  ctx.lineTo(74, 90);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = bg;
  ctx.fillRect(48, 82, 30, 12);

  if (text === "…") {
    ctx.fillStyle = "#2B2638";
    [42, 64, 86].forEach((x) => {
      ctx.beginPath();
      ctx.arc(x, 54, 7, 0, Math.PI * 2);
      ctx.fill();
    });
  } else {
    ctx.font = "48px 'Segoe UI Emoji', 'Apple Color Emoji', sans-serif";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(text, 64, 55);
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  propTextureCache.set(key, tex);
  return tex;
}

export function getNameplateTexture(
  name: string,
  isHost: boolean,
  isPringado = false
): THREE.CanvasTexture {
  const w = 256;
  const h = 64;
  const canvas = document.createElement("canvas");
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext("2d")!;

  ctx.fillStyle = isPringado ? "#DC2626" : isHost ? "#FF8A00" : "rgba(255, 253, 244, 0.95)";
  ctx.strokeStyle = isPringado ? "#FEF08A" : "#2B2638";
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.roundRect(14, 8, w - 28, h - 16, 24);
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = isPringado || isHost ? "#FFFFFF" : "#2B2638";
  ctx.font = "bold 26px system-ui, -apple-system, sans-serif";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  const label = isHost ? `★ ${name}` : name;
  ctx.fillText(label.slice(0, 14), w / 2, h / 2 + 1);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function getPaperCardTexture(): THREE.CanvasTexture {
  const key = "prop_playing_card";
  const cached = propTextureCache.get(key);
  if (cached) return cached;

  const canvas = document.createElement("canvas");
  canvas.width = 64;
  canvas.height = 96;
  const ctx = canvas.getContext("2d")!;
  ctx.fillStyle = "#FFFFFF";
  ctx.strokeStyle = "#2B2638";
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.roundRect(4, 4, 56, 88, 10);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = "#E11D48";
  ctx.font = "bold 36px sans-serif";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText("♥", 32, 50);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  propTextureCache.set(key, tex);
  return tex;
}
