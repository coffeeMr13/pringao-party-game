"use client";

import * as THREE from "three";
import {
  BROW_STYLES,
  EYE_STYLES,
  MOUTH_STYLES,
  SKIN_TONES,
} from "@/lib/avatarPresets";
import {
  getDecodedBrowCanvas,
  getDecodedEyeCanvas,
  getDecodedMouthCanvas,
} from "@/lib/three/miiSpriteBank";
import type {
  AvatarConfig,
  BrowStyleId,
  ExpressionId,
  EyeStyleId,
  MouthStyleId,
} from "@/types/game";

export type FaceExpression =
  | ExpressionId
  | "panic"
  | "closed"
  | "sleep"
  | "shock"
  | "shy"
  | "sad"
  | "laugh";

const INK = "#1E1512";

function hexToRgb(hex: string): [number, number, number] {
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

export function mixHex(a: string, b: string, t: number): string {
  const A = hexToRgb(a);
  const B = hexToRgb(b);
  const c = A.map((v, i) => Math.round(v + (B[i] - v) * t));
  return `rgb(${c[0]},${c[1]},${c[2]})`;
}

// Landmarks in 512x512 GLB Mask UV space (clipped to Faceline front surface x∈[160,352]!)
const CX = 256;
const EYE_Y = 262;
const EYE_DX = 46;
const BROW_Y = 227;
const NOSE_Y = 297;
const MOUTH_Y = 338;

function resolveEyeStyle(avatar: AvatarConfig): EyeStyleId {
  if (avatar.eyeStyle) return avatar.eyeStyle;
  const map: Record<ExpressionId, EyeStyleId> = {
    happy: "kawaii_lash",
    wink: "wink_cute",
    mischievous: "sly_narrow",
    surprised: "wide_shock",
    cool: "half_cool",
    starry: "starry_pop",
  };
  return map[avatar.expression] ?? "kawaii_lash";
}

function resolveMouthStyle(avatar: AvatarConfig): MouthStyleId {
  if (avatar.mouthStyle) return avatar.mouthStyle;
  const map: Record<ExpressionId, MouthStyleId> = {
    happy: "smile_mii",
    wink: "tongue_blep",
    mischievous: "smirk_side",
    surprised: "o_surprise",
    cool: "calm_line",
    starry: "grin_open",
  };
  return map[avatar.expression] ?? "smile_mii";
}

function resolveBrowStyle(avatar: AvatarConfig): BrowStyleId {
  return avatar.browStyle ?? "arch_soft";
}

type Ctx = CanvasRenderingContext2D;

function drawKawaiiLashedEyes(ctx: Ctx, irisColor: string, eyelidColor: string) {
  // Signature sparkling Tomodachi Life chibi eyes (refined to stay cleanly inside head!)
  [-1, 1].forEach((side) => {
    const cx = CX + side * EYE_DX;
    const cy = EYE_Y;

    // Soft upper eyelid crease
    ctx.strokeStyle = eyelidColor;
    ctx.lineWidth = 2.6;
    ctx.beginPath();
    ctx.arc(cx, cy + 4, 27, Math.PI * 1.16, Math.PI * 1.84);
    ctx.stroke();

    // Crisp almond-round white sclera
    ctx.fillStyle = "#FFFFFF";
    ctx.strokeStyle = INK;
    ctx.lineWidth = 4.2;
    ctx.beginPath();
    ctx.ellipse(cx, cy + 1, 26, 22, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Big glossy iris + darker limbal ring
    ctx.fillStyle = irisColor;
    ctx.beginPath();
    ctx.ellipse(cx - side * 1.5, cy + 1, 15.5, 17, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = mixHex(irisColor, "#0E0908", 0.55);
    ctx.lineWidth = 2.2;
    ctx.stroke();

    // Deep pupil
    ctx.fillStyle = "#140D0B";
    ctx.beginPath();
    ctx.ellipse(cx - side * 1.5, cy + 2, 8, 9, 0, 0, Math.PI * 2);
    ctx.fill();

    // Bold upper lash arch + winged outer flick
    ctx.strokeStyle = INK;
    ctx.lineWidth = 6.2;
    ctx.beginPath();
    ctx.moveTo(cx - side * 24, cy + 1);
    ctx.quadraticCurveTo(cx, cy - 22, cx + side * 26, cy - 1);
    ctx.stroke();

    // Delicate outer eyelashes (pointing outward)
    ctx.lineWidth = 3.2;
    [
      [22, -6, 30, -13],
      [25, 0, 33, -3],
    ].forEach(([x0, y0, x1, y1]) => {
      ctx.beginPath();
      ctx.moveTo(cx + side * x0, cy + y0);
      ctx.lineTo(cx + side * x1, cy + y1);
      ctx.stroke();
    });

    // Double anime / Tomodachi white catchlights
    ctx.fillStyle = "#FFFFFF";
    ctx.beginPath();
    ctx.arc(cx - 5, cy - 5, 4.6, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(cx + 5, cy + 6, 2.3, 0, Math.PI * 2);
    ctx.fill();
  });
}

function drawCatGiantEyes(ctx: Ctx, irisColor: string) {
  // Image 1: Cute oversized cartoon oval white eyes with vertical pupils (kept inside head!)
  [-1, 1].forEach((side) => {
    const x = CX + side * 47;
    const y = EYE_Y - 1;
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(side * 0.05);
    ctx.fillStyle = "#FFFFFF";
    ctx.strokeStyle = INK;
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.ellipse(0, 0, 30, 36, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = irisColor;
    ctx.beginPath();
    ctx.ellipse(-side * 4.5, 2, 10, 16, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = "#FFFFFF";
    ctx.beginPath();
    ctx.arc(-side * 4.5 - 3, -4, 3.6, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  });
}

function drawStarryEyes(ctx: Ctx, irisColor: string) {
  [-1, 1].forEach((side) => {
    const cx = CX + side * EYE_DX;
    ctx.fillStyle = "#FFFFFF";
    ctx.strokeStyle = INK;
    ctx.lineWidth = 4.2;
    ctx.beginPath();
    ctx.ellipse(cx, EYE_Y, 26, 22, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = irisColor;
    ctx.beginPath();
    ctx.arc(cx, EYE_Y + 1, 14, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = "#FFD12A";
    ctx.beginPath();
    for (let i = 0; i < 10; i++) {
      const r = i % 2 === 0 ? 11 : 5;
      const a = (i * Math.PI) / 5 - Math.PI / 2;
      const px = cx + Math.cos(a) * r;
      const py = EYE_Y + 1 + Math.sin(a) * r;
      if (i === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.closePath();
    ctx.fill();
  });
}

function drawClosedEyeArc(ctx: Ctx, cx: number, happyUp: boolean) {
  ctx.strokeStyle = INK;
  ctx.lineWidth = 6;
  ctx.beginPath();
  if (happyUp) {
    ctx.arc(cx, EYE_Y + 9, 21, Math.PI * 1.15, Math.PI * 1.85);
  } else {
    ctx.arc(cx, EYE_Y - 7, 21, Math.PI * 0.15, Math.PI * 0.85);
  }
  ctx.stroke();
}

function drawFallbackVectorEye(ctx: Ctx, cx: number, irisHex: string) {
  ctx.fillStyle = "#FFFFFF";
  ctx.strokeStyle = INK;
  ctx.lineWidth = 4.2;
  ctx.beginPath();
  ctx.ellipse(cx, EYE_Y, 26, 22, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = irisHex;
  ctx.beginPath();
  ctx.arc(cx, EYE_Y + 1, 14, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = "#140E0C";
  ctx.beginPath();
  ctx.arc(cx, EYE_Y + 1, 7.2, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = "#FFFFFF";
  ctx.beginPath();
  ctx.arc(cx - 4.5, EYE_Y - 4.5, 4.2, 0, Math.PI * 2);
  ctx.fill();
}

function drawCustomMouth(ctx: Ctx, style: MouthStyleId) {
  ctx.strokeStyle = INK;
  ctx.lineWidth = 4.8;

  if (style === "cat_w") {
    ctx.beginPath();
    ctx.moveTo(CX - 21, MOUTH_Y - 3);
    ctx.quadraticCurveTo(CX - 10.5, MOUTH_Y + 10, CX, MOUTH_Y - 1);
    ctx.quadraticCurveTo(CX + 10.5, MOUTH_Y + 10, CX + 21, MOUTH_Y - 3);
    ctx.stroke();
  } else if (style === "fang_cute") {
    ctx.beginPath();
    ctx.moveTo(CX - 21, MOUTH_Y + 2);
    ctx.quadraticCurveTo(CX, MOUTH_Y - 5, CX + 21, MOUTH_Y + 2);
    ctx.stroke();

    ctx.fillStyle = "#FFFFFF";
    ctx.lineWidth = 2.6;
    ctx.beginPath();
    ctx.moveTo(CX - 4.5, MOUTH_Y);
    ctx.lineTo(CX + 4.5, MOUTH_Y);
    ctx.lineTo(CX, MOUTH_Y + 13);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  } else if (style === "tongue_blep") {
    ctx.fillStyle = "#EF476F";
    ctx.lineWidth = 3.5;
    ctx.beginPath();
    ctx.ellipse(CX - 13, MOUTH_Y - 2, 9, 12, -0.45, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    ctx.lineWidth = 4.8;
    ctx.beginPath();
    ctx.moveTo(CX - 21, MOUTH_Y + 1);
    ctx.quadraticCurveTo(CX + 1, MOUTH_Y + 12, CX + 21, MOUTH_Y - 2);
    ctx.stroke();
  } else {
    ctx.beginPath();
    ctx.moveTo(CX - 21, MOUTH_Y);
    ctx.quadraticCurveTo(CX, MOUTH_Y + 14, CX + 21, MOUTH_Y);
    ctx.stroke();
  }
}

function drawPaintedNose(
  ctx: Ctx,
  noseStyle: NonNullable<AvatarConfig["noseStyle"]>,
  skinShadow: string
) {
  if (noseStyle === "mii3d") return;

  if (noseStyle === "cat_pink") {
    ctx.fillStyle = "#F7B2BD";
    ctx.strokeStyle = INK;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(CX - 11, NOSE_Y - 7);
    ctx.lineTo(CX + 11, NOSE_Y - 7);
    ctx.lineTo(CX, NOSE_Y + 10);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  } else if (noseStyle === "villager_red") {
    ctx.fillStyle = "#D94E28";
    ctx.beginPath();
    ctx.moveTo(CX, NOSE_Y - 11);
    ctx.lineTo(CX - 8, NOSE_Y + 7);
    ctx.lineTo(CX + 8, NOSE_Y + 7);
    ctx.closePath();
    ctx.fill();
  } else if (noseStyle === "button") {
    ctx.strokeStyle = INK;
    ctx.lineWidth = 3.8;
    ctx.beginPath();
    ctx.arc(CX, NOSE_Y + 3, 8.5, Math.PI * 1.12, Math.PI * 1.88);
    ctx.stroke();
  } else if (noseStyle === "sketch") {
    ctx.strokeStyle = mixHex(skinShadow, INK, 0.55);
    ctx.lineWidth = 3.8;
    ctx.beginPath();
    ctx.moveTo(CX - 1.5, NOSE_Y - 10);
    ctx.quadraticCurveTo(CX - 8, NOSE_Y + 4, CX - 2.5, NOSE_Y + 7);
    ctx.quadraticCurveTo(CX + 3.5, NOSE_Y + 8.5, CX + 7.5, NOSE_Y + 4);
    ctx.stroke();
  } else {
    ctx.fillStyle = mixHex(skinShadow, INK, 0.35);
    ctx.beginPath();
    ctx.ellipse(CX, NOSE_Y + 1, 5, 3.5, 0, 0, Math.PI * 2);
    ctx.fill();
  }
}

export interface FaceMaskOptions {
  overrideExpr?: FaceExpression | null;
  blink: boolean;
  blush: number;
  selfieImg?: HTMLImageElement | null;
  res: 512 | 1024;
}

/**
 * Paints the transparent GLB `Mask` texture (`flipY = false`) using BIG chibi
 * proportions and real decoded Nintendo Switch Tomodachi Life face sprites!
 */
export function createMaskTexture(
  avatar: AvatarConfig,
  opts: FaceMaskOptions
): THREE.CanvasTexture {
  const W = opts.res;
  const canvas = document.createElement("canvas");
  canvas.width = W;
  canvas.height = W;
  const ctx = canvas.getContext("2d")!;
  ctx.scale(W / 512, W / 512);
  ctx.lineCap = "round";
  ctx.lineJoin = "round";
  ctx.clearRect(0, 0, 512, 512);

  const skin = SKIN_TONES.find((s) => s.id === avatar.skinTone) ?? SKIN_TONES[1];
  const blush = Math.max(0, Math.min(1, opts.blush));
  const ov = opts.overrideExpr ?? null;

  // Optional Selfie fitted cleanly onto the front of the Mii head!
  if (opts.selfieImg) {
    ctx.save();
    ctx.beginPath();
    ctx.ellipse(CX, 272, 148, 162, 0, 0, Math.PI * 2);
    ctx.clip();
    ctx.drawImage(opts.selfieImg, CX - 156, 106, 312, 328);
    if (blush > 0.12 || ov === "panic") {
      ctx.fillStyle = `rgba(255, 45, 60, ${Math.min(0.46, blush * 0.44 + (ov === "panic" ? 0.25 : 0))})`;
      ctx.fillRect(0, 0, 512, 512);
    }
    ctx.restore();

    const tex = new THREE.CanvasTexture(canvas);
    tex.flipY = false;
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.needsUpdate = true;
    return tex;
  }

  // Clip all non-selfie face artwork strictly inside the 3D Faceline front silhouette
  // so no eyebrow, lash, cheek, or beard can EVER float off the edges of the head!
  ctx.save();
  ctx.beginPath();
  ctx.ellipse(CX, 278, 100, 138, 0, 0, Math.PI * 2);
  ctx.clip();

  // Soft rosy Tomodachi cheeks
  const cheekAlpha = Math.min(0.85, 0.3 + blush * 0.55 + (ov === "shy" ? 0.25 : 0));
  ctx.fillStyle = blush > 0.3 || ov === "panic" ? "#FF4255" : skin.cheek;
  ctx.globalAlpha = cheekAlpha;
  [CX - 72, CX + 72].forEach((x) => {
    ctx.beginPath();
    ctx.ellipse(x, 300, 18 + blush * 8, 10.5 + blush * 4, 0, 0, Math.PI * 2);
    ctx.fill();
  });
  ctx.globalAlpha = 1;

  if (blush > 0.45 || ov === "shy") {
    ctx.strokeStyle = "#E02E46";
    ctx.lineWidth = 2.6;
    [CX - 72, CX + 72].forEach((x) => {
      for (let i = 0; i < 3; i++) {
        ctx.beginPath();
        ctx.moveTo(x - 7 + i * 6.5, 295);
        ctx.lineTo(x - 11 + i * 6.5, 305);
        ctx.stroke();
      }
    });
  }

  // Cute optional beauty mark / mole (Images 3 & 5!)
  if (avatar.mole) {
    ctx.fillStyle = INK;
    ctx.beginPath();
    ctx.arc(CX - 64, 310, 3.1, 0, Math.PI * 2);
    ctx.fill();
  }

  // Flat facial hair (beard) clipped tightly to chin/jaw
  if (avatar.facialHair === "beard") {
    ctx.fillStyle = avatar.hairColor || "#1B181F";
    ctx.beginPath();
    ctx.moveTo(CX - 90, 298);
    ctx.quadraticCurveTo(CX - 92, 396, CX, 408);
    ctx.quadraticCurveTo(CX + 92, 396, CX + 90, 298);
    ctx.lineTo(CX + 68, 312);
    ctx.quadraticCurveTo(CX + 56, 360, CX, 365);
    ctx.quadraticCurveTo(CX - 56, 360, CX - 68, 312);
    ctx.closePath();
    ctx.fill();
  }

  // Choose active eye & mouth styles (respecting temporary cutscene/reveal emotions!)
  let eyeStyle: EyeStyleId = resolveEyeStyle(avatar);
  let mouthStyle: MouthStyleId = resolveMouthStyle(avatar);
  const browStyle: BrowStyleId = resolveBrowStyle(avatar);

  if (ov === "panic") {
    eyeStyle = "wide_shock";
    mouthStyle = "o_surprise";
  } else if (ov === "laugh") {
    eyeStyle = "happy_arc";
    mouthStyle = "grin_open";
  } else if (ov === "shy") {
    eyeStyle = "happy_arc";
    mouthStyle = "smile_mii";
  } else if (ov === "shock") {
    eyeStyle = "wide_shock";
    mouthStyle = "o_surprise";
  } else if (ov === "sad") {
    eyeStyle = "puppy_soft";
    mouthStyle = "pout_wavy";
  } else if (ov === "closed") {
    mouthStyle = "kiss_heart";
  }

  // ---------------- 1. BIG EXPRESSIVE EYES ----------------
  const irisColor = avatar.eyeColor || "#4D2D1B";
  const eyelidColor = mixHex(skin.shadow, "#4A2A1E", 0.25);
  const forceClosed = opts.blink || ov === "sleep" || ov === "closed";

  if (forceClosed) {
    drawClosedEyeArc(ctx, CX - EYE_DX, false);
    drawClosedEyeArc(ctx, CX + EYE_DX, false);
  } else if (eyeStyle === "kawaii_lash") {
    drawKawaiiLashedEyes(ctx, irisColor, eyelidColor);
  } else if (eyeStyle === "cat_giant") {
    drawCatGiantEyes(ctx, irisColor);
  } else if (eyeStyle === "starry_pop") {
    drawStarryEyes(ctx, irisColor);
  } else {
    const eyeMeta = EYE_STYLES.find((e) => e.id === eyeStyle);
    const eyeCanvas = eyeMeta?.sprite
      ? getDecodedEyeCanvas(eyeMeta.sprite, irisColor, eyelidColor)
      : null;

    if (eyeCanvas) {
      // Official Nintendo Switch Mii sprites store Viewer's LEFT eye (x=0 outer left temple, x=w nose bridge):
      // -> Draw UNFLIPPED on viewer's LEFT (CX - EYE_DX) and MIRRORED scale(-1, 1) on viewer's RIGHT (CX + EYE_DX)!
      const ew = 76;
      const eh = 64;
      // Viewer's LEFT eye (unflipped!)
      ctx.drawImage(eyeCanvas, CX - EYE_DX - ew / 2, EYE_Y - eh / 2, ew, eh);

      // Viewer's RIGHT eye (mirrored so outer lashes point outward right!)
      if (eyeStyle === "wink_cute") {
        const openEye = getDecodedEyeCanvas("Eye004", irisColor, eyelidColor);
        if (openEye) {
          ctx.save();
          ctx.translate(CX + EYE_DX, EYE_Y);
          ctx.scale(-1, 1);
          ctx.drawImage(openEye, -ew / 2, -eh / 2, ew, eh);
          ctx.restore();
        } else {
          drawFallbackVectorEye(ctx, CX + EYE_DX, irisColor);
        }
      } else {
        ctx.save();
        ctx.translate(CX + EYE_DX, EYE_Y);
        ctx.scale(-1, 1);
        ctx.drawImage(eyeCanvas, -ew / 2, -eh / 2, ew, eh);
        ctx.restore();
      }
    } else {
      drawFallbackVectorEye(ctx, CX - EYE_DX, irisColor);
      drawFallbackVectorEye(ctx, CX + EYE_DX, irisColor);
    }
  }

  // ---------------- 2. EYEBROWS ----------------
  if (browStyle !== "none") {
    const browColor = mixHex(avatar.hairColor || "#1B181F", INK, 0.25);
    const browMeta = BROW_STYLES.find((b) => b.id === browStyle);
    const browCanvas = browMeta?.sprite
      ? getDecodedBrowCanvas(browMeta.sprite, browColor)
      : null;

    const by =
      ov === "shock" || ov === "panic"
        ? BROW_Y - 8
        : eyeStyle === "cat_giant"
          ? BROW_Y - 12
          : BROW_Y;

    if (browCanvas) {
      const bw = 62;
      const bh = 55;
      // Official Nintendo Eyebrow sprite has outer tail on LEFT (x=0) & inner head on RIGHT (x=w):
      // -> Draw UNFLIPPED on viewer's LEFT (CX - EYE_DX) and MIRRORED on viewer's RIGHT (CX + EYE_DX)!
      ctx.drawImage(browCanvas, CX - EYE_DX - bw / 2, by - bh / 2, bw, bh);
      ctx.save();
      ctx.translate(CX + EYE_DX, by);
      ctx.scale(-1, 1);
      ctx.drawImage(browCanvas, -bw / 2, -bh / 2, bw, bh);
      ctx.restore();
    } else {
      ctx.strokeStyle = browColor;
      ctx.lineWidth = 5.5;
      [-1, 1].forEach((side) => {
        const bx = CX + side * EYE_DX;
        ctx.beginPath();
        ctx.moveTo(bx - 19, by + 3);
        ctx.quadraticCurveTo(bx, by - 8, bx + 19, by + 3);
        ctx.stroke();
      });
    }
  }

  // ---------------- 3. PAINTED CHIBI NOSE ----------------
  drawPaintedNose(ctx, avatar.noseStyle ?? "sketch", skin.shadow);

  // ---------------- 4. MUSTACHE ----------------
  if (avatar.facialHair === "mustache") {
    ctx.fillStyle = avatar.hairColor || "#1B181F";
    ctx.beginPath();
    ctx.moveTo(CX, 318);
    ctx.bezierCurveTo(CX - 12, 309, CX - 36, 312, CX - 42, 326);
    ctx.bezierCurveTo(CX - 26, 332, CX - 12, 329, CX, 324);
    ctx.bezierCurveTo(CX + 12, 329, CX + 26, 332, CX + 42, 326);
    ctx.bezierCurveTo(CX + 36, 312, CX + 12, 309, CX, 318);
    ctx.closePath();
    ctx.fill();
  }

  // ---------------- 5. EXPRESSIVE MOUTH ----------------
  const mouthMeta = MOUTH_STYLES.find((m) => m.id === mouthStyle);
  if (mouthMeta?.sprite) {
    const mCanvas = getDecodedMouthCanvas(mouthMeta.sprite);
    if (mCanvas) {
      const mw = 68;
      const mh = 50;
      ctx.drawImage(mCanvas, CX - mw / 2, MOUTH_Y - mh / 2 + 2, mw, mh);
    } else {
      drawCustomMouth(ctx, mouthStyle);
    }
  } else {
    drawCustomMouth(ctx, mouthStyle);
  }

  // Panic sweat drop (kept neatly inside cheek silhouette)
  if (ov === "panic") {
    ctx.fillStyle = "#5EC8F8";
    ctx.strokeStyle = INK;
    ctx.lineWidth = 2.8;
    ctx.beginPath();
    ctx.moveTo(CX + 78, 212);
    ctx.quadraticCurveTo(CX + 90, 232, CX + 78, 240);
    ctx.quadraticCurveTo(CX + 66, 232, CX + 78, 212);
    ctx.fill();
    ctx.stroke();
  }

  ctx.restore();

  const tex = new THREE.CanvasTexture(canvas);
  tex.flipY = false;
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  tex.needsUpdate = true;
  return tex;
}
