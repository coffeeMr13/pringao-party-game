"use client";

import * as THREE from "three";
import { SKIN_TONES } from "@/lib/avatarPresets";
import {
  createMaskTexture,
  mixHex,
  type FaceExpression,
} from "@/lib/three/miiFace";
import {
  cloneMiiGlbInstance,
  loadMiiGlbTemplate,
  type MiiGlbTemplate,
} from "@/lib/three/miiGlbLoader";
import {
  FACE_MORPHS,
  HEAD_R,
  buildEyewear3D,
  buildGoatee3D,
  buildHairGroup,
  getBaldFaceOverlayGeo,
  getElfEarGeo,
  getMorphedGlbHeadGeo,
} from "@/lib/three/miiHead";
import { getSpriteImage, onSpritesUpdated } from "@/lib/three/miiSpriteBank";
import {
  getBubbleTexture,
  getNameplateTexture,
  getPaperAccessoryTexture,
  getPaperCardTexture,
} from "@/lib/three/textures";
import {
  addOutline,
  getBlobShadowMaterial,
  getToonGradient,
  toonMat,
} from "@/lib/three/toon";
import type { AvatarConfig, OutfitStyleId } from "@/types/game";

export type { FaceExpression };
export type BasePose = "stand" | "chair" | "floor" | "pushup" | "fainted";

// Authentic Tomodachi Life proportions (big head, cute body — not oversized!)
const BODY_SCALE = 0.8;
const CHIBI_HEAD_SCALE = 1.25;

export const MII = {
  STAND_HIP_Y: 0.58,
  CHAIR_HIP_Y: 0.36,
  FLOOR_HIP_Y: 0.085,
  CHAIR_SEAT_TOP: 0.31,
};

const LONG_SLEEVE_OUTFITS = new Set<OutfitStyleId>([
  "doodle",
  "jacket",
  "hoodie",
  "knit",
  "jester",
]);

function paintGlbArmsTexture(
  avatar: AvatarConfig,
  skinHex: string
): THREE.CanvasTexture {
  const w = 256;
  const h = 128;
  const c = document.createElement("canvas");
  c.width = w;
  c.height = h;
  const ctx = c.getContext("2d")!;

  ctx.fillStyle = skinHex;
  ctx.fillRect(0, 0, w, h);

  // Strapless bandana tube top leaves arms & shoulders bare
  if (avatar.outfitStyle === "bandana") {
    const tex = new THREE.CanvasTexture(c);
    tex.flipY = false;
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.needsUpdate = true;
    return tex;
  }

  const shirtHex = avatar.shirtColor || "#F48742";
  const isLong = LONG_SLEEVE_OUTFITS.has(avatar.outfitStyle);

  if (isLong) {
    // Mesh 6 UVs: short-sleeve 0..0.35, forearm runs elbow 0.59 -> wrist 0.36, hand 0.74..1.00
    const sleeveColor =
      avatar.outfitStyle === "jester" ? "#D62828" : shirtHex;
    ctx.fillStyle = sleeveColor;
    ctx.fillRect(0, 0, 162, h);

    if (avatar.outfitStyle === "doodle") {
      ctx.strokeStyle = "rgba(255,255,255,0.45)";
      ctx.lineWidth = 2.6;
      ctx.lineCap = "round";
      for (let x = 14; x < 152; x += 28) {
        for (let y = 16; y < h - 8; y += 30) {
          ctx.beginPath();
          if (((x + y) / 2) % 2 === 0) {
            ctx.arc(x, y, 4.5, 0, Math.PI * 2);
          } else {
            ctx.arc(x, y + 3, 6, Math.PI * 1.1, Math.PI * 1.9);
          }
          ctx.stroke();
        }
      }
      // Ribbed cuff right at actual 3D wrist (u = 0.352..0.406)
      ctx.fillStyle = mixHex(shirtHex, "#000000", 0.18);
      ctx.fillRect(90, 0, 14, h);
    } else if (avatar.outfitStyle === "jester") {
      ctx.fillStyle = "#F4B41A";
      ctx.fillRect(90, 0, 14, h);
    } else if (avatar.outfitStyle === "hoodie") {
      ctx.fillStyle = "#F5EFE0";
      ctx.fillRect(92, 0, 7, h);
    } else if (avatar.outfitStyle === "knit") {
      ctx.fillStyle = mixHex(shirtHex, "#000000", 0.18);
      ctx.fillRect(90, 0, 14, h);
    }
  } else {
    // Short sleeves: u = 0..0.35 (x = 0..90)
    const sleeveColor =
      avatar.outfitStyle === "vest" ? "#FFFFFF" : shirtHex;
    ctx.fillStyle = sleeveColor;
    ctx.fillRect(0, 0, 90, h);
    if (avatar.outfitStyle === "stripes") {
      ctx.fillStyle = "rgba(255,255,255,0.88)";
      ctx.fillRect(18, 0, 12, h);
      ctx.fillRect(50, 0, 12, h);
    }
  }

  const tex = new THREE.CanvasTexture(c);
  tex.flipY = false;
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

function paintGlbShirtTexture(
  avatar: AvatarConfig,
  skinHex: string,
  shirtMaskImg: CanvasImageSource | null
): THREE.CanvasTexture {
  const S = 512;
  const c = document.createElement("canvas");
  c.width = S;
  c.height = S;
  const ctx = c.getContext("2d")!;

  const shirtHex = avatar.shirtColor || "#F48742";
  ctx.fillStyle = avatar.outfitStyle === "jester" ? "#7B2CBF" : shirtHex;
  ctx.fillRect(0, 0, S, S);

  /**
   * Mesh 7 UV layout verified from GLB vertices:
   * - Front torso: u in [0.63, 0.97] (center u=0.80) -> x0 = 322, w = 175
   * - Back torso:  u in [0.27, 0.61] (center u=0.44) -> x0 = 138, w = 175
   * - Vertical v is inverted: collar v=0.60 (y=307) -> waist v=0.11 (y=56), h=251
   * Inside `fn(w, h)`, (0,0) is top-left collar and (w,h) is bottom-right waist (upright!).
   */
  const drawTorsoPanel = (
    side: "front" | "back",
    fn: (w: number, h: number) => void
  ) => {
    const x0 = side === "front" ? 322 : 138;
    const w = 175;
    const yCollar = 307;
    const h = 251;
    ctx.save();
    ctx.translate(x0, yCollar);
    ctx.scale(1, -1);
    ctx.beginPath();
    ctx.rect(0, 0, w, h);
    ctx.clip();
    fn(w, h);
    ctx.restore();
  };

  const renderOutfitPanel = (side: "front" | "back", w: number, h: number) => {
    if (avatar.outfitStyle === "doodle") {
      const isWarmOrange =
        shirtHex.toLowerCase() === "#f48742" ||
        shirtHex.toLowerCase() === "#f97316";
      const orangeImg = getSpriteImage("/mii-parts/clothes/jumper_orange.png");
      if (isWarmOrange && orangeImg) {
        ctx.drawImage(
          orangeImg,
          side === "front" ? 0 : 192,
          0,
          192,
          240,
          0,
          0,
          w,
          h
        );
      } else {
        ctx.fillStyle = shirtHex;
        ctx.fillRect(0, 0, w, h);
        const rib = mixHex(shirtHex, "#000000", 0.16);
        ctx.fillStyle = rib;
        ctx.fillRect(0, 0, w, 18);
        ctx.fillRect(0, h - 26, w, 26);

        ctx.strokeStyle = "rgba(255,255,255,0.55)";
        ctx.lineWidth = 3.2;
        ctx.lineCap = "round";
        ctx.lineJoin = "round";
        for (let x = 22; x < w - 12; x += 36) {
          for (let y = 36; y < h - 38; y += 36) {
            const kind = ((x + y) / 2) % 3;
            ctx.beginPath();
            if (kind < 1) {
              ctx.arc(x, y, 6.5, 0, Math.PI * 2);
            } else if (kind < 2) {
              ctx.arc(x, y + 4, 8.5, Math.PI * 1.1, Math.PI * 1.9);
            } else {
              ctx.moveTo(x - 6, y + 5);
              ctx.lineTo(x + 6, y + 5);
              ctx.lineTo(x, y - 6);
              ctx.closePath();
            }
            ctx.stroke();
          }
        }
      }
    } else if (avatar.outfitStyle === "jester") {
      const jesterImg = getSpriteImage("/mii-parts/clothes/jester.png");
      if (jesterImg) {
        // Draw ONLY the upper tunic (y = 0..362) so the black waist void never appears!
        ctx.drawImage(jesterImg, 0, 0, 384, 362, 0, 0, w, h);
      } else {
        ctx.fillStyle = "#7B2CBF";
        ctx.fillRect(0, 0, w / 2, h);
        ctx.fillStyle = "#D62828";
        ctx.fillRect(w / 2, 0, w / 2, h);
        // Gold zigzag collar
        ctx.fillStyle = "#F4B41A";
        ctx.beginPath();
        ctx.moveTo(0, 0);
        for (let x = 0; x <= w; x += w / 6) {
          ctx.lineTo(x, x % (w / 3) === 0 ? 18 : 42);
        }
        ctx.lineTo(w, 0);
        ctx.closePath();
        ctx.fill();
        if (side === "front") {
          for (let i = 0; i < 3; i++) {
            ctx.beginPath();
            ctx.arc(w / 2, 78 + i * 42, 8, 0, Math.PI * 2);
            ctx.fill();
          }
        }
      }
    } else if (avatar.outfitStyle === "bandana") {
      // Strapless tube top: upper shoulders are bare skin!
      ctx.fillStyle = skinHex;
      ctx.fillRect(0, 0, w, 54);
      const bandanaImg = getSpriteImage("/mii-parts/clothes/bandana.png");
      if (bandanaImg) {
        ctx.drawImage(bandanaImg, 0, 18, 384, 220, 0, 54, w, h - 54);
      } else {
        ctx.fillStyle = "#C1121F";
        ctx.fillRect(0, 54, w, h - 54);
        ctx.strokeStyle = "rgba(255,255,255,0.65)";
        ctx.lineWidth = 2.5;
        for (let x = 22; x < w; x += 36) {
          for (let y = 84; y < h - 20; y += 34) {
            ctx.beginPath();
            ctx.arc(x, y, 7, 0, Math.PI * 2);
            ctx.stroke();
          }
        }
      }
      // Crisp white & navy top hem band
      ctx.fillStyle = "#FFFFFF";
      ctx.fillRect(0, 54, w, 5);
      ctx.fillStyle = "#1D3557";
      ctx.fillRect(0, 59, w, 3);
    } else if (avatar.outfitStyle === "jacket") {
      ctx.fillStyle = shirtHex;
      ctx.fillRect(0, 0, w, h);
      if (side === "front") {
        // Upright cream inner tee
        ctx.fillStyle = "#F5F0E1";
        ctx.fillRect(w / 2 - 32, 0, 64, h);
        // Dark lapels
        ctx.fillStyle = mixHex(shirtHex, "#000000", 0.28);
        ctx.fillRect(w / 2 - 44, 0, 12, h * 0.72);
        ctx.fillRect(w / 2 + 32, 0, 12, h * 0.72);
        // Stitched blazer pockets
        ctx.strokeStyle = mixHex(shirtHex, "#000000", 0.35);
        ctx.lineWidth = 3;
        ctx.strokeRect(16, h - 58, 34, 24);
        ctx.strokeRect(w - 50, h - 58, 34, 24);
        // Button
        ctx.fillStyle = mixHex(shirtHex, "#000000", 0.45);
        ctx.beginPath();
        ctx.arc(w / 2 - 38, h * 0.68, 5, 0, Math.PI * 2);
        ctx.fill();
      }
    } else if (avatar.outfitStyle === "hoodie") {
      ctx.fillStyle = shirtHex;
      ctx.fillRect(0, 0, w, h);
      // Double cream waist stripes
      ctx.fillStyle = "#F5EFE0";
      ctx.fillRect(0, h - 26, w, 6);
      ctx.fillRect(0, h - 14, w, 6);
      if (side === "front") {
        // Drawstrings
        ctx.strokeStyle = "#F5EFE0";
        ctx.lineWidth = 5;
        ctx.lineCap = "round";
        ctx.beginPath();
        ctx.moveTo(w / 2 - 16, 20);
        ctx.lineTo(w / 2 - 16, 92);
        ctx.moveTo(w / 2 + 16, 20);
        ctx.lineTo(w / 2 + 16, 92);
        ctx.stroke();
        // Bold upright "33"
        ctx.fillStyle = "#F5EFE0";
        ctx.font = "900 54px sans-serif";
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        ctx.fillText("33", w / 2, 148);
        // Subtle kangaroo pocket trapezoid
        ctx.strokeStyle = "rgba(255,255,255,0.28)";
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.moveTo(34, h - 38);
        ctx.lineTo(48, 178);
        ctx.lineTo(w - 48, 178);
        ctx.lineTo(w - 34, h - 38);
        ctx.stroke();
      } else {
        // Rounded hood seam on back
        ctx.strokeStyle = mixHex(shirtHex, "#000000", 0.26);
        ctx.lineWidth = 4;
        ctx.beginPath();
        ctx.arc(w / 2, 12, 50, 0, Math.PI);
        ctx.stroke();
      }
    } else if (avatar.outfitStyle === "knit") {
      ctx.fillStyle = shirtHex;
      ctx.fillRect(0, 0, w, h);
      ctx.strokeStyle = "rgba(255,255,255,0.22)";
      ctx.lineWidth = 4;
      for (let x = 10; x < w; x += 16) {
        ctx.beginPath();
        ctx.moveTo(x, 0);
        ctx.lineTo(x, h);
        ctx.stroke();
      }
      const rib = mixHex(shirtHex, "#000000", 0.14);
      ctx.fillStyle = rib;
      ctx.fillRect(0, 0, w, 16);
      ctx.fillRect(0, h - 26, w, 26);
    } else if (avatar.outfitStyle === "tee") {
      ctx.fillStyle = shirtHex;
      ctx.fillRect(0, 0, w, h);
      ctx.fillStyle = mixHex(shirtHex, "#000000", 0.16);
      ctx.fillRect(0, 0, w, 14);
      if (side === "front") {
        // Cute stitched pocket badge
        ctx.fillStyle = "#FFF4D2";
        ctx.strokeStyle = mixHex(shirtHex, "#000000", 0.25);
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.roundRect(w / 2 + 24, 68, 28, 30, 5);
        ctx.fill();
        ctx.stroke();
      }
    } else if (avatar.outfitStyle === "stripes") {
      ctx.fillStyle = shirtHex;
      ctx.fillRect(0, 0, w, h);
      ctx.fillStyle = "#FAF6EC";
      for (let i = 0; i < 6; i++) {
        ctx.fillRect(0, 34 + i * 34, w, 16);
      }
    } else if (avatar.outfitStyle === "vest") {
      ctx.fillStyle = shirtHex;
      ctx.fillRect(0, 0, w, h);
      if (side === "front") {
        // Crisp white dress-shirt V opening
        ctx.fillStyle = "#FFFFFF";
        ctx.beginPath();
        ctx.moveTo(w / 2 - 40, 0);
        ctx.lineTo(w / 2 + 40, 0);
        ctx.lineTo(w / 2, 118);
        ctx.closePath();
        ctx.fill();
        // Orange/coral tie
        ctx.fillStyle = "#FF7A00";
        ctx.beginPath();
        ctx.moveTo(w / 2 - 10, 14);
        ctx.lineTo(w / 2 + 10, 14);
        ctx.lineTo(w / 2 + 12, 86);
        ctx.lineTo(w / 2, 108);
        ctx.lineTo(w / 2 - 12, 86);
        ctx.closePath();
        ctx.fill();
      }
    }
  };

  drawTorsoPanel("front", (w, h) => renderOutfitPanel("front", w, h));
  drawTorsoPanel("back", (w, h) => renderOutfitPanel("back", w, h));

  // Stamp exact skin-tone neck cutout using the GLB's original shirt mask!
  if (shirtMaskImg) {
    const mc = document.createElement("canvas");
    mc.width = S;
    mc.height = S;
    const mctx = mc.getContext("2d")!;
    mctx.drawImage(shirtMaskImg, 0, 0, S, S);
    const mData = mctx.getImageData(0, 0, S, S);
    const outData = ctx.getImageData(0, 0, S, S);
    const mp = mData.data;
    const op = outData.data;

    const cTmp = new THREE.Color(skinHex);
    const sr = Math.round(cTmp.r * 255);
    const sg = Math.round(cTmp.g * 255);
    const sb = Math.round(cTmp.b * 255);

    for (let i = 0; i < mp.length; i += 4) {
      if (mp[i] > 90 && mp[i] > mp[i + 2] * 1.6) {
        op[i] = sr;
        op[i + 1] = sg;
        op[i + 2] = sb;
      }
    }
    ctx.putImageData(outData, 0, 0);
  }

  const tex = new THREE.CanvasTexture(c);
  tex.flipY = false;
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

const BARE_SHIN_OUTFITS = new Set<OutfitStyleId>([
  "hoodie",
  "knit",
  "tee",
  "bandana",
]);

function paintGlbPantsTexture(
  avatar: AvatarConfig,
  skinHex: string,
  pantsMaskImg: CanvasImageSource | null
): THREE.CanvasTexture {
  const S = 512;
  const c = document.createElement("canvas");
  c.width = S;
  c.height = S;
  const ctx = c.getContext("2d")!;

  const isJester = avatar.outfitStyle === "jester";
  const pantsHex = avatar.pantsColor || "#262730";
  const bareShins = BARE_SHIN_OUTFITS.has(avatar.outfitStyle);

  if (isJester) {
    ctx.fillStyle = "#6D28D9";
    ctx.fillRect(0, 0, S / 2, S);
    ctx.fillStyle = "#D62828";
    ctx.fillRect(S / 2, 0, S / 2, S);
  } else {
    ctx.fillStyle = pantsHex;
    ctx.fillRect(0, 0, S, S);
  }

  if (pantsMaskImg) {
    const mc = document.createElement("canvas");
    mc.width = S;
    mc.height = S;
    const mctx = mc.getContext("2d")!;
    mctx.drawImage(pantsMaskImg, 0, 0, S, S);
    const mData = mctx.getImageData(0, 0, S, S);
    const outData = ctx.getImageData(0, 0, S, S);
    const mp = mData.data;
    const op = outData.data;

    const cSkin = new THREE.Color(skinHex);
    const sr = Math.round(cSkin.r * 255);
    const sg = Math.round(cSkin.g * 255);
    const sb = Math.round(cSkin.b * 255);

    const cPants = new THREE.Color(pantsHex);
    const pr = Math.round(cPants.r * 255);
    const pg = Math.round(cPants.g * 255);
    const pb = Math.round(cPants.b * 255);

    const shoeUpper =
      avatar.outfitStyle === "hoodie" || avatar.outfitStyle === "knit"
        ? [52, 54, 66]
        : isJester
          ? [244, 180, 26]
          : [226, 82, 68];

    for (let y = 0; y < S; y++) {
      for (let x = 0; x < S; x++) {
        const i = (y * S + x) * 4;
        const isOrigSkin = mp[i] > 90 && mp[i] > mp[i + 2] * 1.6;
        const inTopRightShoeIsland = x >= 296 && y <= 156;
        const inBottomLeftSoleIsland = x <= 268 && y >= 456;

        if (inTopRightShoeIsland) {
          if (isOrigSkin) {
            op[i] = bareShins ? 245 : isJester ? 214 : pr;
            op[i + 1] = bareShins ? 243 : isJester ? 40 : pg;
            op[i + 2] = bareShins ? 236 : isJester ? 40 : pb;
          } else {
            op[i] = shoeUpper[0];
            op[i + 1] = shoeUpper[1];
            op[i + 2] = shoeUpper[2];
          }
        } else if (inBottomLeftSoleIsland && !isOrigSkin) {
          op[i] = 248;
          op[i + 1] = 245;
          op[i + 2] = 236;
        } else if (isOrigSkin) {
          if (bareShins) {
            op[i] = sr;
            op[i + 1] = sg;
            op[i + 2] = sb;
          } else if (!isJester) {
            op[i] = pr;
            op[i + 1] = pg;
            op[i + 2] = pb;
          }
        }
      }
    }
    ctx.putImageData(outData, 0, 0);
  }

  const tex = new THREE.CanvasTexture(c);
  tex.flipY = false;
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

export interface MiiBuildOptions {
  name?: string;
  isHost?: boolean;
  highlight?: boolean;
  showNameplate?: boolean;
  faceRes?: 512 | 1024;
}

export interface FaceState {
  expression?: FaceExpression | null;
  blush?: number;
  panic?: boolean;
}

export interface MiiRig {
  root: THREE.Group;
  hips: THREE.Group;
  spine: THREE.Group;
  head: THREE.Group;
  headInner: THREE.Group;
  lShoulder: THREE.Group;
  lElbow: THREE.Group;
  rShoulder: THREE.Group;
  rElbow: THREE.Group;
  lHip: THREE.Group;
  lKnee: THREE.Group;
  rHip: THREE.Group;
  rKnee: THREE.Group;
  propCard: THREE.Mesh;
  propPaperRoll: THREE.Group;
  steamGroup: THREE.Group;
  dizzyStars: THREE.Group;
  bubbleSprite: THREE.Sprite;
  ready: Promise<void>;
  applyBase: (pose: BasePose) => void;
  setFace: (state?: FaceState) => void;
  tick: (t: number) => void;
  setBubble: (text: string | null, bg?: string) => void;
  dispose: () => void;
}

interface BoneBinding {
  bone: THREE.Object3D;
  restLocalQuat: THREE.Quaternion;
  parentWorldInv: THREE.Quaternion;
  parentWorld: THREE.Quaternion;
}

const _qWorld = new THREE.Quaternion();
const _qTmp = new THREE.Quaternion();
const _eulerTmp = new THREE.Euler();

function applyWorldDeltaToBone(
  binding: BoneBinding | null,
  rx: number,
  ry: number,
  rz: number,
  order: THREE.EulerOrder = "XYZ"
) {
  if (!binding) return;
  if (Math.abs(rx) < 1e-4 && Math.abs(ry) < 1e-4 && Math.abs(rz) < 1e-4) {
    binding.bone.quaternion.copy(binding.restLocalQuat);
    return;
  }
  _eulerTmp.set(rx, ry, rz, order);
  _qWorld.setFromEuler(_eulerTmp);
  // L_new = W_p^{-1} * Q_world * W_p * L_0
  _qTmp
    .copy(binding.parentWorldInv)
    .multiply(_qWorld)
    .multiply(binding.parentWorld)
    .multiply(binding.restLocalQuat);
  binding.bone.quaternion.copy(_qTmp);
}

/**
 * Builds a Chibi Big-Head / Small-Body Tomodachi Mii powered by the real
 * rigged Nintendo Mii `.glb` skeleton & body + official Mii face/clothing sprites!
 */
export function buildMii3D(
  avatar: AvatarConfig,
  options: MiiBuildOptions = {}
): MiiRig {
  const owned: Array<{ dispose: () => void }> = [];
  const faceRes = options.faceRes ?? 512;
  let disposed = false;

  const skin = SKIN_TONES.find((t) => t.id === avatar.skinTone) ?? SKIN_TONES[1];
  const baseSkinColor = new THREE.Color(skin.base);
  const blushRedColor = new THREE.Color("#F43F4E");
  const hairColor = avatar.hairColor || "#1B181F";

  const root = new THREE.Group();

  // Blob shadow under feet
  const shadowGeo = new THREE.CircleGeometry(0.4, 24);
  owned.push(shadowGeo);
  const shadow = new THREE.Mesh(shadowGeo, getBlobShadowMaterial());
  shadow.rotation.x = -Math.PI / 2;
  shadow.position.y = 0.012;
  root.add(shadow);

  // Virtual animation proxy joints (standard Three.js axes, compatible with all room/cutscene poses!)
  const hips = new THREE.Group();
  hips.position.y = MII.STAND_HIP_Y;
  const spine = new THREE.Group();
  const head = new THREE.Group();
  const headInner = new THREE.Group();
  const lShoulder = new THREE.Group();
  const lElbow = new THREE.Group();
  const rShoulder = new THREE.Group();
  const rElbow = new THREE.Group();
  const lHip = new THREE.Group();
  const lKnee = new THREE.Group();
  const rHip = new THREE.Group();
  const rKnee = new THREE.Group();

  // Props & FX containers (re-parented into the GLB wrist/head once loaded)
  const cardGeo = new THREE.PlaneGeometry(0.22, 0.3);
  const cardMat = new THREE.MeshToonMaterial({
    map: getPaperCardTexture(),
    transparent: true,
    alphaTest: 0.1,
    side: THREE.DoubleSide,
    gradientMap: getToonGradient(),
  });
  owned.push(cardGeo, cardMat);
  const propCard = new THREE.Mesh(cardGeo, cardMat);
  propCard.visible = false;

  const propPaperRoll = new THREE.Group();
  const rollCylGeo = new THREE.CylinderGeometry(0.1, 0.1, 0.18, 14);
  const rollCoreGeo = new THREE.CylinderGeometry(0.036, 0.036, 0.185, 10);
  owned.push(rollCylGeo, rollCoreGeo);
  propPaperRoll.add(new THREE.Mesh(rollCylGeo, toonMat("#FFFFFF")));
  propPaperRoll.add(new THREE.Mesh(rollCoreGeo, toonMat("#C8B8A6")));
  propPaperRoll.visible = false;

  const steamGroup = new THREE.Group();
  const steamGeo = new THREE.SphereGeometry(1, 10, 8);
  owned.push(steamGeo);
  [-1, 1].forEach((side) => {
    for (let i = 0; i < 3; i++) {
      const puff = new THREE.Mesh(steamGeo, toonMat("#FFFFFF"));
      puff.scale.setScalar(0.095 - i * 0.015);
      puff.position.set(side * (0.5 + i * 0.13), 0.1 + i * 0.12, 0);
      steamGroup.add(puff);
    }
  });
  steamGroup.visible = false;

  const dizzyStars = new THREE.Group();
  const starGeo = new THREE.OctahedronGeometry(0.075, 0);
  owned.push(starGeo);
  for (let i = 0; i < 4; i++) {
    const a = (i / 4) * Math.PI * 2;
    const st = new THREE.Mesh(starGeo, toonMat("#FFD60A"));
    st.position.set(Math.cos(a) * 0.45, 0.54, Math.sin(a) * 0.45);
    dizzyStars.add(st);
  }
  dizzyStars.visible = false;

  // Speech bubble & Nameplate
  const bubbleMat = new THREE.SpriteMaterial({
    transparent: true,
    depthTest: false,
  });
  owned.push(bubbleMat);
  const bubbleSprite = new THREE.Sprite(bubbleMat);
  bubbleSprite.scale.set(0.62, 0.62, 1);
  bubbleSprite.renderOrder = 10;
  bubbleSprite.visible = false;
  root.add(bubbleSprite);

  let nameplate: THREE.Sprite | null = null;
  if (options.showNameplate && options.name) {
    const npTex = getNameplateTexture(
      options.name,
      Boolean(options.isHost),
      Boolean(options.highlight)
    );
    const npMat = new THREE.SpriteMaterial({
      map: npTex,
      transparent: true,
      depthTest: false,
    });
    owned.push(npTex, npMat);
    nameplate = new THREE.Sprite(npMat);
    nameplate.scale.set(1.02, 0.255, 1);
    nameplate.renderOrder = 9;
    root.add(nameplate);
  }

  // Materials driven dynamically by face / blush / sprite loading
  const headSkinMat = new THREE.MeshToonMaterial({
    color: baseSkinColor.clone(),
    gradientMap: getToonGradient(),
  });
  const maskMat = new THREE.MeshToonMaterial({
    transparent: true,
    alphaTest: 0.03,
    depthWrite: false,
    gradientMap: getToonGradient(),
  });
  const armsMat = new THREE.MeshToonMaterial({
    gradientMap: getToonGradient(),
  });
  const shirtMat = new THREE.MeshToonMaterial({
    gradientMap: getToonGradient(),
  });
  const pantsMat = new THREE.MeshToonMaterial({
    gradientMap: getToonGradient(),
  });
  owned.push(headSkinMat, maskMat, armsMat, shirtMat, pantsMat);

  let shirtMaskImgRef: CanvasImageSource | null = null;
  let pantsMaskImgRef: CanvasImageSource | null = null;
  let armsTex: THREE.CanvasTexture | null = null;
  let shirtTex: THREE.CanvasTexture | null = null;
  let pantsTex: THREE.CanvasTexture | null = null;

  const rebuildBodyTextures = () => {
    if (disposed) return;
    armsTex?.dispose();
    shirtTex?.dispose();
    pantsTex?.dispose();

    armsTex = paintGlbArmsTexture(avatar, skin.base);
    shirtTex = paintGlbShirtTexture(avatar, skin.base, shirtMaskImgRef);
    pantsTex = paintGlbPantsTexture(avatar, skin.base, pantsMaskImgRef);

    armsMat.map = armsTex;
    armsMat.needsUpdate = true;
    shirtMat.map = shirtTex;
    shirtMat.needsUpdate = true;
    pantsMat.map = pantsTex;
    pantsMat.needsUpdate = true;
  };

  // Face cache & dynamic expressions / blinking
  const faceCache = new Map<string, THREE.CanvasTexture>();
  let selfieImg: HTMLImageElement | null = null;
  const face = {
    expr: null as FaceExpression | null,
    blush: 0,
    panic: false,
    blink: false,
  };
  let faceKey = "";

  const refreshFace = () => {
    if (disposed) return;
    const ov: FaceExpression | null = face.panic ? "panic" : face.expr;
    const b = Math.round(face.blush * 5);
    const blushVal = b / 5;
    headSkinMat.color
      .copy(baseSkinColor)
      .lerp(blushRedColor, blushVal * 0.55);

    const key = `${ov ?? "base"}|${b}|${face.blink ? 1 : 0}`;
    if (key === faceKey) return;
    faceKey = key;

    let tex = faceCache.get(key);
    if (!tex) {
      tex = createMaskTexture(avatar, {
        overrideExpr: ov,
        blink: face.blink,
        blush: blushVal,
        selfieImg,
        res: faceRes,
      });
      faceCache.set(key, tex);
    }
    maskMat.map = tex;
    maskMat.needsUpdate = true;
  };

  // Re-paint face & clothing automatically as soon as official PNG sprites finish loading
  const unsubSprites = onSpritesUpdated(() => {
    if (disposed) return;
    faceCache.forEach((t) => t.dispose());
    faceCache.clear();
    faceKey = "";
    refreshFace();
    rebuildBodyTextures();
  });

  // Bone bindings populated when GLB finishes cloning
  let glbHolder: THREE.Group | null = null;
  let bRoot: BoneBinding | null = null;
  let bSpine: BoneBinding | null = null;
  let bHead: BoneBinding | null = null;
  let bHeadBoneObj: THREE.Object3D | null = null;
  let bArmVR: BoneBinding | null = null; // Viewer Right = GLB Arm_1_L
  let bForeVR: BoneBinding | null = null; // Viewer Right = GLB Arm_2_L
  let bArmVL: BoneBinding | null = null; // Viewer Left  = GLB Arm_1_R
  let bForeVL: BoneBinding | null = null; // Viewer Left  = GLB Arm_2_R
  let bLegVR: BoneBinding | null = null; // Viewer Right = GLB Leg_1_L
  let bKneeVR: BoneBinding | null = null; // Viewer Right = GLB Leg_2_L
  let bLegVL: BoneBinding | null = null; // Viewer Left  = GLB Leg_1_R
  let bKneeVL: BoneBinding | null = null; // Viewer Left  = GLB Leg_2_R

  const morph = FACE_MORPHS[avatar.faceShape] ?? FACE_MORPHS.round;

  const syncSkeletonToProxies = () => {
    if (!glbHolder) return;

    // Position & full-body tilt (chair, floor, push-up, fainted, jump)
    glbHolder.position.set(
      hips.position.x,
      hips.position.y - MII.STAND_HIP_Y,
      hips.position.z
    );

    applyWorldDeltaToBone(
      bRoot,
      hips.rotation.x,
      hips.rotation.y,
      hips.rotation.z
    );
    applyWorldDeltaToBone(
      bSpine,
      spine.rotation.x,
      spine.rotation.y,
      spine.rotation.z
    );
    applyWorldDeltaToBone(
      bHead,
      head.rotation.x,
      head.rotation.y,
      head.rotation.z
    );

    // Chibi Big-Head scale + tomato swell on Head bone!
    // Note: in Head bone space, local X is UP, local Y is LEFT/RIGHT, local Z is FORWARD
    if (bHeadBoneObj) {
      const swell = headInner.scale.x;
      const hs = CHIBI_HEAD_SCALE * swell;
      bHeadBoneObj.scale.set(
        hs * morph.sy,
        hs * morph.sx,
        hs * morph.sz
      );
    }

    // Viewer-Left arm (lShoulder / lElbow -> GLB Arm_1_R / Arm_2_R; rest z flare was -0.2)
    applyWorldDeltaToBone(
      bArmVL,
      lShoulder.rotation.x,
      lShoulder.rotation.y,
      lShoulder.rotation.z + 0.2
    );
    applyWorldDeltaToBone(
      bForeVL,
      lElbow.rotation.x,
      lElbow.rotation.y,
      lElbow.rotation.z
    );

    // Viewer-Right arm (rShoulder / rElbow -> GLB Arm_1_L / Arm_2_L; rest z flare was +0.2)
    applyWorldDeltaToBone(
      bArmVR,
      rShoulder.rotation.x,
      rShoulder.rotation.y,
      rShoulder.rotation.z - 0.2
    );
    applyWorldDeltaToBone(
      bForeVR,
      rElbow.rotation.x,
      rElbow.rotation.y,
      rElbow.rotation.z
    );

    // Legs (viewer-left -> Leg_R, viewer-right -> Leg_L)
    applyWorldDeltaToBone(
      bLegVL,
      lHip.rotation.x,
      lHip.rotation.y,
      lHip.rotation.z + 0.02
    );
    applyWorldDeltaToBone(
      bKneeVL,
      lKnee.rotation.x,
      lKnee.rotation.y,
      lKnee.rotation.z
    );
    applyWorldDeltaToBone(
      bLegVR,
      rHip.rotation.x,
      rHip.rotation.y,
      rHip.rotation.z - 0.02
    );
    applyWorldDeltaToBone(
      bKneeVR,
      rKnee.rotation.x,
      rKnee.rotation.y,
      rKnee.rotation.z
    );
  };

  const mountGlb = (tpl: MiiGlbTemplate) => {
    if (disposed) return;
    shirtMaskImgRef = tpl.shirtMaskImg;
    pantsMaskImgRef = tpl.pantsMaskImg;
    rebuildBodyTextures();
    refreshFace();

    const model = cloneMiiGlbInstance(tpl);
    model.scale.setScalar(BODY_SCALE);

    const holder = new THREE.Group();
    holder.add(model);
    root.add(holder);
    glbHolder = holder;

    // Ensure world matrices are fresh in rest pose before capturing bone frames!
    holder.updateMatrixWorld(true);

    const captureBone = (name: string): BoneBinding | null => {
      const b = model.getObjectByName(name);
      if (!b || !b.parent) return null;
      const pw = new THREE.Quaternion();
      b.parent.getWorldQuaternion(pw);
      return {
        bone: b,
        restLocalQuat: b.quaternion.clone(),
        parentWorld: pw.clone(),
        parentWorldInv: pw.clone().invert(),
      };
    };

    bRoot = captureBone("Skl_Root");
    bSpine = captureBone("Spine_1");
    bHead = captureBone("Head");
    bHeadBoneObj = model.getObjectByName("Head") ?? null;
    bArmVR = captureBone("Arm_1_L");
    bForeVR = captureBone("Arm_2_L");
    bArmVL = captureBone("Arm_1_R");
    bForeVL = captureBone("Arm_2_R");
    bLegVR = captureBone("Leg_1_L");
    bKneeVR = captureBone("Leg_2_L");
    bLegVL = captureBone("Leg_1_R");
    bKneeVL = captureBone("Leg_2_R");

    const show3dNose = (avatar.noseStyle ?? "sketch") === "mii3d" && !avatar.selfieDataUrl;

    // Swap materials on all GLB meshes & add subtle Nintendo cel-outlines!
    model.traverse((obj) => {
      if (!(obj instanceof THREE.Mesh)) return;
      obj.frustumCulled = false;

      if (obj.name === "Faceline") {
        // Hide open-back GLB Faceline when bald so our single-piece smooth head renders with zero seams
        if (avatar.hairStyle === "bald") {
          obj.visible = false;
        } else {
          obj.visible = true;
          obj.geometry = getMorphedGlbHeadGeo(
            obj.geometry,
            "Faceline",
            avatar.faceShape
          );
        }
        obj.material = headSkinMat;
      } else if (obj.name === "Forehead") {
        obj.material = headSkinMat;
        // Forehead strip in mii_base.glb is only meant for the GLB slick hairline; hide it on bald & custom hair!
        obj.visible = avatar.hairStyle === "slick";
      } else if (obj.name === "Nose") {
        obj.material = headSkinMat;
        obj.visible = show3dNose;
      } else if (obj.name === "Noseline") {
        obj.visible = show3dNose;
      } else if (obj.name === "Mask") {
        // When bald, hide coarse GLB Mask and render sagitta-free 40x34 face decal inside headSpace!
        if (avatar.hairStyle === "bald") {
          obj.visible = false;
        } else {
          obj.visible = true;
          obj.geometry = getMorphedGlbHeadGeo(
            obj.geometry,
            "Mask",
            avatar.faceShape
          );
          obj.material = maskMat;
          obj.renderOrder = 2;
        }
      } else if (obj.name === "Hair") {
        // Hide raw baked Hair mesh; we attach clean selectable Hair & Goatee below!
        obj.visible = false;
      } else if (obj.name === "clothes_m_ArmsShortsleeve") {
        obj.material = armsMat;
      } else if (obj.name === "clothes_m_ShirtShortsleeve") {
        obj.material = shirtMat;
      } else if (obj.name === "clothes_m_Shorts") {
        obj.material = pantsMat;
      }
    });

    // Create standard Three.js coordinate attachment frame centered on the GLB skull!
    // In Head bone space: X=0.45 (up), Y=0 (L/R), Z=-0.01 (fwd/back); rotZ = -PI/2 maps +X->right, +Y->up, +Z->fwd
    if (bHeadBoneObj) {
      const headSpace = new THREE.Group();
      headSpace.position.set(0.45, 0, -0.01);
      headSpace.rotation.z = -Math.PI / 2;
      bHeadBoneObj.add(headSpace);

      const hasCap = avatar.headwear === "cap";
      const hairGroup = buildHairGroup(
        avatar.hairStyle,
        hairColor,
        headSkinMat,
        hasCap,
        tpl.slickHairGeo,
        avatar.faceShape
      );
      headSpace.add(hairGroup);

      if (avatar.hairStyle === "bald") {
        const baldMaskMesh = new THREE.Mesh(
          getBaldFaceOverlayGeo(avatar.faceShape),
          maskMat
        );
        baldMaskMesh.renderOrder = 2;
        headSpace.add(baldMaskMesh);
      }

      // Sculpted 3D Chin Goatee (Image 6!)
      if (avatar.facialHair === "goatee") {
        headSpace.add(buildGoatee3D(hairColor, morph.chinLift));
      }

      // Cute pointed Elf / Cat ears (Image 1!)
      if (morph.elfEars) {
        [-1, 1].forEach((side) => {
          const ear = new THREE.Mesh(getElfEarGeo(), headSkinMat);
          ear.position.set(side * 0.44, -0.04, 0.04);
          ear.rotation.set(0.1, 0, -side * 1.12);
          headSpace.add(ear);
          addOutline(ear, 1.05);
        });
      }

      // 3D Eyewear (including Image 6 blue rectangular Mii frames!)
      const glassesGroup = buildEyewear3D(avatar.eyewear);
      if (glassesGroup) {
        headSpace.add(glassesGroup);
      }

      // Headwear (3D cap or paper crown/bow)
      if (hasCap) {
        const capR = HEAD_R * 1.13;
        const domeGeo = new THREE.SphereGeometry(
          capR,
          26,
          14,
          0,
          Math.PI * 2,
          0,
          Math.PI * 0.52
        );
        const visorGeo = new THREE.CylinderGeometry(1, 1, 0.03, 22);
        owned.push(domeGeo, visorGeo);
        const capMat = toonMat("#E8453C");
        const dome = new THREE.Mesh(domeGeo, capMat);
        dome.rotation.x = -0.18;
        dome.position.y = 0.04;
        headSpace.add(dome);
        addOutline(dome, 1.025);

        const visor = new THREE.Mesh(visorGeo, capMat);
        visor.scale.set(capR * 0.75, 1, capR * 0.58);
        visor.position.set(0, 0.14, capR * 0.86);
        visor.rotation.x = 0.16;
        headSpace.add(visor);
      } else if (avatar.headwear === "crown" || avatar.headwear === "bow") {
        const tex = getPaperAccessoryTexture(avatar.headwear);
        if (tex) {
          const isCrown = avatar.headwear === "crown";
          const pGeo = new THREE.PlaneGeometry(
            isCrown ? 0.44 : 0.38,
            isCrown ? 0.3 : 0.26
          );
          const pMat = new THREE.MeshToonMaterial({
            map: tex,
            transparent: true,
            alphaTest: 0.15,
            side: THREE.DoubleSide,
            gradientMap: getToonGradient(),
          });
          owned.push(pGeo, pMat);
          const paper = new THREE.Mesh(pGeo, pMat);
          if (isCrown) {
            paper.position.set(0, HEAD_R * 1.18, 0.04);
          } else {
            paper.position.set(HEAD_R * 0.65, HEAD_R * 0.92, HEAD_R * 0.32);
            paper.rotation.set(0, 0.45, -0.3);
          }
          headSpace.add(paper);
        }
      }

      headSpace.add(steamGroup);
      headSpace.add(dizzyStars);
    }

    // Attach hand props to viewer-right wrist (Wrist_L)
    const wristNode = model.getObjectByName("Wrist_L");
    if (wristNode) {
      propCard.position.set(0.08, 0, 0.06);
      propPaperRoll.position.set(0.08, 0, 0.04);
      wristNode.add(propCard);
      wristNode.add(propPaperRoll);
    }

    // Hook into an invisible child mesh's onBeforeRender so bone poses ALWAYS sync
    // right before rendering even if a parent loop forgets to call tick()!
    const syncHookGeo = new THREE.BufferGeometry();
    syncHookGeo.setAttribute(
      "position",
      new THREE.Float32BufferAttribute([0, 0, 0], 3)
    );
    const syncHookMat = new THREE.PointsMaterial({
      size: 0,
      transparent: true,
      opacity: 0,
    });
    owned.push(syncHookGeo, syncHookMat);
    const syncHook = new THREE.Points(syncHookGeo, syncHookMat);
    syncHook.frustumCulled = false;
    syncHook.onBeforeRender = () => {
      syncSkeletonToProxies();
    };
    root.add(syncHook);

    syncSkeletonToProxies();
  };

  // Load selfie + GLB template
  const selfiePromise = new Promise<void>((resolve) => {
    if (!avatar.selfieDataUrl) {
      resolve();
      return;
    }
    const img = new Image();
    img.onload = () => {
      if (!disposed) {
        selfieImg = img;
        faceCache.forEach((t) => t.dispose());
        faceCache.clear();
        faceKey = "";
        refreshFace();
      }
      resolve();
    };
    img.onerror = () => resolve();
    img.src = avatar.selfieDataUrl;
  });

  const glbPromise = loadMiiGlbTemplate()
    .then((tpl) => {
      mountGlb(tpl);
    })
    .catch(() => {});

  const ready = Promise.all([selfiePromise, glbPromise]).then(() => {});

  let nextBlink = 1.0 + Math.random() * 3.2;
  let blinkEnd = 0;
  const tick = (t: number) => {
    if (!face.blink && t >= nextBlink) {
      face.blink = true;
      blinkEnd = t + 0.13;
      refreshFace();
    } else if (face.blink && t >= blinkEnd) {
      face.blink = false;
      nextBlink = t + 2.4 + Math.random() * 3.4;
      refreshFace();
    }
    syncSkeletonToProxies();
  };

  const setFace = (state: FaceState = {}) => {
    face.expr = state.expression ?? null;
    face.blush = state.blush ?? 0;
    face.panic = Boolean(state.panic);
    refreshFace();
  };

  let lastBubble: string | null = null;
  const setBubble = (text: string | null, bg = "#FFFFFF") => {
    const key = text ? `${text}|${bg}` : null;
    if (key === lastBubble) return;
    lastBubble = key;
    if (!text) {
      bubbleSprite.visible = false;
      return;
    }
    bubbleMat.map = getBubbleTexture(text, bg);
    bubbleMat.needsUpdate = true;
    bubbleSprite.visible = true;
  };

  const applyBase = (pose: BasePose) => {
    hips.position.set(0, MII.STAND_HIP_Y, 0);
    hips.rotation.set(0, 0, 0);
    spine.rotation.set(0, 0, 0);
    head.rotation.set(0, 0, 0);
    headInner.scale.setScalar(1);
    lShoulder.rotation.set(0, 0, -0.2);
    rShoulder.rotation.set(0, 0, 0.2);
    lElbow.rotation.set(-0.14, 0, 0);
    rElbow.rotation.set(-0.14, 0, 0);
    lHip.rotation.set(0, 0, -0.02);
    rHip.rotation.set(0, 0, 0.02);
    lKnee.rotation.set(0, 0, 0);
    rKnee.rotation.set(0, 0, 0);
    shadow.scale.setScalar(1);

    let labelBase = MII.STAND_HIP_Y;

    switch (pose) {
      case "chair":
        hips.position.y = MII.CHAIR_HIP_Y;
        lHip.rotation.set(-1.45, 0, -0.06);
        rHip.rotation.set(-1.45, 0, 0.06);
        lKnee.rotation.x = 1.45;
        rKnee.rotation.x = 1.45;
        lShoulder.rotation.set(-0.42, 0, -0.14);
        rShoulder.rotation.set(-0.42, 0, 0.14);
        lElbow.rotation.x = -0.62;
        rElbow.rotation.x = -0.62;
        labelBase = MII.CHAIR_HIP_Y;
        break;
      case "floor":
        hips.position.y = MII.FLOOR_HIP_Y;
        spine.rotation.x = -0.05;
        lHip.rotation.set(-1.46, 0, -0.22);
        rHip.rotation.set(-1.46, 0, 0.22);
        lKnee.rotation.x = 0.1;
        rKnee.rotation.x = 0.1;
        lShoulder.rotation.set(0.2, 0, -0.34);
        rShoulder.rotation.set(0.2, 0, 0.34);
        lElbow.rotation.x = -0.15;
        rElbow.rotation.x = -0.15;
        labelBase = MII.FLOOR_HIP_Y;
        break;
      case "pushup":
        hips.position.y = 0.28;
        hips.rotation.x = 1.15;
        head.rotation.x = -0.9;
        lShoulder.rotation.set(-1.15, 0, -0.14);
        rShoulder.rotation.set(-1.15, 0, 0.14);
        lElbow.rotation.x = 0;
        rElbow.rotation.x = 0;
        shadow.scale.setScalar(1.45);
        labelBase = -0.3;
        break;
      case "fainted":
        hips.position.y = 0.2;
        hips.rotation.x = -1.5;
        lShoulder.rotation.set(0, 0, -1.25);
        rShoulder.rotation.set(0, 0, 1.25);
        lHip.rotation.z = -0.15;
        rHip.rotation.z = 0.15;
        shadow.scale.setScalar(1.45);
        labelBase = -0.4;
        break;
    }

    bubbleSprite.position.set(0.48, labelBase + 1.5, 0.12);
    if (nameplate) nameplate.position.set(0, labelBase + 1.36, 0);
    syncSkeletonToProxies();
  };
  applyBase("stand");

  const dispose = () => {
    disposed = true;
    unsubSprites();
    owned.forEach((d) => d.dispose());
    armsTex?.dispose();
    shirtTex?.dispose();
    pantsTex?.dispose();
    faceCache.forEach((t) => t.dispose());
    faceCache.clear();
  };

  return {
    root,
    hips,
    spine,
    head,
    headInner,
    lShoulder,
    lElbow,
    rShoulder,
    rElbow,
    lHip,
    lKnee,
    rHip,
    rKnee,
    propCard,
    propPaperRoll,
    steamGroup,
    dizzyStars,
    bubbleSprite,
    ready,
    applyBase,
    setFace,
    tick,
    setBubble,
    dispose,
  };
}
