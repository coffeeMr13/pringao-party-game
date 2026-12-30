"use client";

import * as THREE from "three";
import { addOutline, smoothSeams, toonMat } from "@/lib/three/toon";
import type { EyewearId, FaceShapeId, HairStyleId } from "@/types/game";

/**
 * Radius & alignment inside `headSpace` (standard Three.js coords: +X right,
 * +Y up, +Z forward, origin centered at the GLB skull center X_bone=0.45, Z=-0.01).
 */
export const HEAD_R = 0.395;

export interface FaceMorph {
  sx: number;
  sy: number;
  sz: number;
  /** Plumps lower-cheek & jaw curve so chibi heads look round & soft instead of V-pointed! */
  cheekWiden: number;
  chinWiden: number;
  chinLift: number;
  elfEars?: boolean;
}

export const FACE_MORPHS: Record<FaceShapeId, FaceMorph> = {
  round: {
    sx: 1.04,
    sy: 0.96,
    sz: 1.0,
    cheekWiden: 0.24,
    chinWiden: 0.2,
    chinLift: 0.068,
  },
  chubby: {
    sx: 1.1,
    sy: 0.93,
    sz: 1.03,
    cheekWiden: 0.34,
    chinWiden: 0.28,
    chinLift: 0.082,
  },
  heart: {
    sx: 1.04,
    sy: 0.96,
    sz: 1.0,
    cheekWiden: 0.2,
    chinWiden: 0.14,
    chinLift: 0.062,
  },
  oval: {
    sx: 0.97,
    sy: 1.02,
    sz: 0.98,
    cheekWiden: 0.11,
    chinWiden: 0.08,
    chinLift: 0.03,
  },
  square: {
    sx: 1.04,
    sy: 0.97,
    sz: 1.0,
    cheekWiden: 0.26,
    chinWiden: 0.3,
    chinLift: 0.055,
  },
  elf: {
    sx: 1.04,
    sy: 0.96,
    sz: 1.0,
    cheekWiden: 0.21,
    chinWiden: 0.15,
    chinLift: 0.062,
    elfEars: true,
  },
};

const morphedGlbHeadGeoCache = new Map<string, THREE.BufferGeometry>();

/**
 * Applies an identical, smooth chibi cheek/jaw roundness morph to the GLB's
 * `Faceline` and `Mask` meshes (in `miiHead` local space: X=up 0..0.72, Y=left/right)
 * so `Mask` stays 100% flush with `Faceline` and eliminates the narrow V-cone chin!
 */
export function getMorphedGlbHeadGeo(
  baseGeo: THREE.BufferGeometry,
  meshKey: "Faceline" | "Mask",
  shape: FaceShapeId
): THREE.BufferGeometry {
  const key = `${meshKey}_${shape}`;
  const hit = morphedGlbHeadGeoCache.get(key);
  if (hit) return hit;

  const morph = FACE_MORPHS[shape] ?? FACE_MORPHS.round;
  const geo = baseGeo.clone();
  const pos = geo.getAttribute("position") as THREE.BufferAttribute;

  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const y = pos.getY(i);
    const z = pos.getZ(i);

    const low = 1 - smoothstep(x, 0.02, 0.44);
    const tJaw = Math.min(1, Math.max(0, (x + 0.02) / 0.46));
    const jawBell = Math.sin(Math.PI * tJaw);

    const widen = 1 + morph.cheekWiden * jawBell + morph.chinWiden * low;
    const nx = x + morph.chinLift * low;
    const ny = y * widen;
    const nz = z >= 0 ? z * (1 + 0.04 * jawBell) : z;

    pos.setXYZ(i, nx, ny, nz);
  }

  pos.needsUpdate = true;
  geo.computeVertexNormals();
  morphedGlbHeadGeoCache.set(key, geo);
  return geo;
}

function smoothstep(x: number, a: number, b: number): number {
  const t = Math.min(1, Math.max(0, (x - a) / (b - a)));
  return t * t * (3 - 2 * t);
}

function lerp(a: number, b: number, t: number): number {
  return a + (b - a) * t;
}

interface ShellSpec {
  F: number;
  S: number;
  B: number;
  vol: number;
  spikes?: number;
  bulge?: number;
  bumps?: number;
  part?: number;
  zigzag?: number;
}

const SHELL_SPECS: Partial<Record<HairStyleId, ShellSpec>> = {
  emo: { F: 0.46, S: -0.05, B: -0.62, vol: 1.1, part: 0.14 },
  spiky: { F: 0.44, S: 0.1, B: -0.58, vol: 1.08, spikes: 0.25, zigzag: 0.08 },
  braids: { F: 0.39, S: -0.1, B: -0.66, vol: 1.1, part: 0.1 },
  wavy: { F: 0.41, S: -0.28, B: -0.75, vol: 1.1, part: 0.15 },
  hime: { F: 0.35, S: -0.32, B: -0.78, vol: 1.09 },
  bob: { F: 0.38, S: -0.32, B: -0.76, vol: 1.1 },
  long: { F: 0.4, S: -0.32, B: -0.8, vol: 1.09, part: 0.1 },
  pigtails: { F: 0.38, S: 0.04, B: -0.6, vol: 1.08, zigzag: 0.04 },
  buns: { F: 0.39, S: 0.04, B: -0.6, vol: 1.08, part: 0.06 },
  curls: { F: 0.4, S: -0.05, B: -0.65, vol: 1.18, bumps: 0.07 },
  afro: { F: 0.46, S: -0.05, B: -0.58, vol: 1.38, bumps: 0.05 },
  pompadour: { F: 0.49, S: 0.12, B: -0.6, vol: 1.08, bulge: 0.32 },
};

const shellGeoCache = new Map<string, THREE.BufferGeometry>();

function getHairShellGeo(style: HairStyleId, withCap: boolean): THREE.BufferGeometry | null {
  const spec = SHELL_SPECS[style];
  if (!spec) return null;
  const key = `${style}_${withCap ? 1 : 0}`;
  const hit = shellGeoCache.get(key);
  if (hit) return hit;

  const geo = new THREE.SphereGeometry(1, 56, 40);
  const pos = geo.getAttribute("position") as THREE.BufferAttribute;
  const dir = new THREE.Vector3();

  for (let i = 0; i < pos.count; i++) {
    dir.fromBufferAttribute(pos, i).normalize();
    const a = Math.atan2(dir.x, dir.z);
    const f = (Math.cos(a) + 1) / 2;
    const e = dir.y;

    let hl =
      f >= 0.5
        ? lerp(spec.S, spec.F, smoothstep(f, 0.5, 1))
        : lerp(spec.B, spec.S, smoothstep(f, 0, 0.5));
    const front = smoothstep(f, 0.62, 0.96);
    if (spec.zigzag) hl += spec.zigzag * Math.abs(Math.sin(a * 9)) * front;
    if (spec.part) hl += spec.part * Math.sin(a) * front * 1.5;

    const cover = smoothstep(e, hl - 0.06, hl + 0.04);
    let r = 0.82;
    if (cover > 0.001) {
      let targetR = spec.vol;
      if (!withCap) {
        if (spec.bulge) {
          targetR +=
            spec.bulge * smoothstep(f, 0.25, 0.9) * smoothstep(e, 0.15, 0.72);
        }
        if (spec.spikes) {
          targetR +=
            spec.spikes *
              Math.pow(Math.max(0, Math.cos(a * 6 + 0.3)), 5) *
              smoothstep(e, 0.02, 0.45) *
              (1 - smoothstep(e, 0.8, 0.97)) +
            spec.spikes * 0.35 * smoothstep(e, 0.82, 1.0);
        }
        if (spec.bumps) {
          targetR += spec.bumps * Math.sin(a * 7) * Math.sin(e * 8 + 1);
        }
      }
      r = lerp(0.82, targetR, cover);
    }

    pos.setXYZ(
      i,
      dir.x * HEAD_R * 1.02 * r,
      dir.y * HEAD_R * 1.06 * r,
      dir.z * HEAD_R * 1.02 * r
    );
  }

  geo.computeVertexNormals();
  smoothSeams(geo);
  shellGeoCache.set(key, geo);
  return geo;
}

const drapeGeoCache = new Map<string, THREE.BufferGeometry>();

function getDrapeGeo(kind: "long" | "bob" | "wavy" | "hime"): THREE.BufferGeometry {
  const hit = drapeGeoCache.get(kind);
  if (hit) return hit;

  const prof: [number, number][] =
    kind === "long" || kind === "hime"
      ? [
          [0.86, -1.68],
          [1.04, -1.58],
          [1.08, -1.2],
          [1.08, -0.7],
          [1.06, -0.32],
          [0.9, 0.02],
        ]
      : kind === "wavy"
        ? [
            // Flared playful lob tips like Image 4!
            [1.26, -1.12],
            [1.14, -0.98],
            [1.05, -0.74],
            [1.09, -0.45],
            [0.92, 0.02],
          ]
        : [
            [0.86, -1.04],
            [1.08, -0.95],
            [1.12, -0.7],
            [1.08, -0.35],
            [0.9, 0.02],
          ];

  const pts = new THREE.SplineCurve(
    prof.map(([r, y]) => new THREE.Vector2(r * HEAD_R, y * HEAD_R))
  )
    .getPoints(20)
    .map((p) => new THREE.Vector2(Math.max(0.01, p.x), p.y));

  const span = kind === "hime" ? Math.PI + 0.35 : Math.PI + 0.65;
  const start = Math.PI - span / 2;
  // Lathe phi=PI faces -Z (back of head)
  const geo = new THREE.LatheGeometry(pts, 32, start + Math.PI * 0.5, span);
  // Rotate so open gap faces +Z cleanly!
  geo.rotateY(-Math.PI * 0.5);
  drapeGeoCache.set(kind, geo);
  return geo;
}

let innerCraniumGeo: THREE.BufferGeometry | null = null;
function getInnerCraniumGeo(): THREE.BufferGeometry {
  if (innerCraniumGeo) return innerCraniumGeo;
  const g = new THREE.SphereGeometry(HEAD_R * 0.95, 28, 20);
  g.scale(0.98, 1.02, 0.96);
  innerCraniumGeo = g;
  return g;
}

const baldHeadGeoCache = new Map<FaceShapeId, THREE.BufferGeometry>();
let roundEarGeo: THREE.BufferGeometry | null = null;

function getRoundEarGeo(): THREE.BufferGeometry {
  if (roundEarGeo) return roundEarGeo;
  const g = new THREE.SphereGeometry(0.082, 16, 14);
  g.scale(0.5, 1.05, 0.76);
  roundEarGeo = g;
  return g;
}

/**
 * Analytic single-piece Nintendo Mii bald head surface in `headSpace`
 * (+X right, +Y up, +Z forward, centered at (0, -0.01, 0.01)).
 */
function evalBaldHeadPoint(
  dx: number,
  dy: number,
  dz: number,
  shape: FaceShapeId,
  out: THREE.Vector3
): THREE.Vector3 {
  const cheekPlump =
    dy < 0 ? 1 + 0.055 * Math.sin(Math.PI * Math.min(1, Math.max(0, -dy))) : 1;
  let rx = 0.355 * cheekPlump;
  const ry = dy >= 0 ? 0.422 : 0.382;
  const rz = dz >= 0 ? 0.348 : 0.352;

  if (shape === "square") {
    rx *= 1 + 0.04 * Math.max(0, -dy);
  }

  return out.set(dx * rx, -0.01 + dy * ry, 0.01 + dz * rz);
}

function getBaldFullHeadGeo(shape: FaceShapeId): THREE.BufferGeometry {
  const hit = baldHeadGeoCache.get(shape);
  if (hit) return hit;

  const geo = new THREE.SphereGeometry(1, 56, 42);
  const pos = geo.getAttribute("position") as THREE.BufferAttribute;
  const dir = new THREE.Vector3();
  const out = new THREE.Vector3();

  for (let i = 0; i < pos.count; i++) {
    dir.fromBufferAttribute(pos, i).normalize();
    evalBaldHeadPoint(dir.x, dir.y, dir.z, shape, out);
    pos.setXYZ(i, out.x, out.y, out.z);
  }

  pos.needsUpdate = true;
  geo.computeVertexNormals();
  smoothSeams(geo);
  baldHeadGeoCache.set(shape, geo);
  return geo;
}

const baldFaceOverlayCache = new Map<FaceShapeId, THREE.BufferGeometry>();

/**
 * High-res `56x42` front-hemisphere decal shell hugging `baldDome` at `1.006`
 * (`~2 mm` clearance everywhere) with exact GLB `Mask` UVs:
 *   u = 0.5 + 0.712 * x_hs
 *   v = 0.499 - 0.710 * y_hs
 * Eliminates coarse-triangle chord sagitta clipping so eyes, brows, and mouth
 * render 100% smoothly from every angle (0° to 90°).
 */
export function getBaldFaceOverlayGeo(
  shape: FaceShapeId
): THREE.BufferGeometry {
  const hit = baldFaceOverlayCache.get(shape);
  if (hit) return hit;

  const geo = new THREE.SphereGeometry(
    1,
    40,
    34,
    Math.PI * 0.12,
    Math.PI * 0.76,
    Math.PI * 0.1,
    Math.PI * 0.8
  );
  // Rotate Three.js sphere's +X seam center -> +Z forward
  // Note: phi=PI/2 is +Z; start=0.12*PI, len=0.76*PI spans [0.12*PI, 0.88*PI] around +Z!
  const pos = geo.getAttribute("position") as THREE.BufferAttribute;
  const uv = geo.getAttribute("uv") as THREE.BufferAttribute;
  const dir = new THREE.Vector3();
  const out = new THREE.Vector3();

  for (let i = 0; i < pos.count; i++) {
    dir.fromBufferAttribute(pos, i).normalize();
    evalBaldHeadPoint(dir.x, dir.y, dir.z, shape, out);

    // Exact linear projection matching mii_base.glb Mask UV space (flipY = false)
    const u = Math.min(0.99, Math.max(0.01, 0.5 + 0.712 * out.x));
    const v = Math.min(0.99, Math.max(0.01, 0.499 - 0.71 * out.y));
    uv.setXY(i, u, v);

    // Uniform 1.006 scale from ellipsoid center -> zero chord clipping, invisible side gap!
    pos.setXYZ(
      i,
      out.x * 1.006,
      -0.01 + (out.y + 0.01) * 1.006,
      0.01 + (out.z - 0.01) * 1.006
    );
  }

  pos.needsUpdate = true;
  uv.needsUpdate = true;
  geo.computeVertexNormals();
  baldFaceOverlayCache.set(shape, geo);
  return geo;
}

let spikeConeGeo: THREE.BufferGeometry | null = null;
function getSmoothSpikeGeo(): THREE.BufferGeometry {
  if (spikeConeGeo) return spikeConeGeo;
  const pts = new THREE.SplineCurve([
    new THREE.Vector2(0.001, 0),
    new THREE.Vector2(0.11, 0.04),
    new THREE.Vector2(0.13, 0.14),
    new THREE.Vector2(0.075, 0.28),
    new THREE.Vector2(0.001, 0.42),
  ]).getPoints(14);
  spikeConeGeo = new THREE.LatheGeometry(pts, 14);
  return spikeConeGeo;
}

let pigtailDropGeo: THREE.BufferGeometry | null = null;
function getPigtailDropGeo(): THREE.BufferGeometry {
  if (pigtailDropGeo) return pigtailDropGeo;
  const pts = new THREE.SplineCurve([
    new THREE.Vector2(0.001, -0.38),
    new THREE.Vector2(0.07, -0.33),
    new THREE.Vector2(0.12, -0.22),
    new THREE.Vector2(0.13, -0.1),
    new THREE.Vector2(0.08, -0.02),
    new THREE.Vector2(0.001, 0),
  ]).getPoints(14);
  pigtailDropGeo = new THREE.LatheGeometry(pts, 16);
  return pigtailDropGeo;
}

let elfEarGeo: THREE.BufferGeometry | null = null;
export function getElfEarGeo(): THREE.BufferGeometry {
  if (elfEarGeo) return elfEarGeo;
  const g = new THREE.ConeGeometry(0.11, 0.28, 12);
  g.scale(0.55, 1, 0.85);
  elfEarGeo = g;
  return g;
}

/**
 * Builds any of the 14 hairstyles in clean standard headSpace (+X right, +Y up, +Z fwd).
 */
export function buildHairGroup(
  style: HairStyleId,
  hairColor: string,
  skinMat: THREE.Material,
  withCap: boolean,
  slickHairGeo: THREE.BufferGeometry | null,
  faceShape: FaceShapeId = "round"
): THREE.Group {
  const group = new THREE.Group();
  const mat = toonMat(hairColor);
  const matDouble = toonMat(hairColor, true);

  if (style === "bald") {
    // Single-piece closed glossy Nintendo Mii head with outline + cute side ears
    const baldDome = new THREE.Mesh(getBaldFullHeadGeo(faceShape), skinMat);
    group.add(baldDome);
    addOutline(baldDome, 1.022);

    if (!FACE_MORPHS[faceShape]?.elfEars) {
      const earGeo = getRoundEarGeo();
      [-1, 1].forEach((side) => {
        const ear = new THREE.Mesh(earGeo, skinMat);
        ear.position.set(side * 0.352, -0.025, -0.005);
        group.add(ear);
        addOutline(ear, 1.06);
      });
    }
    return group;
  }

  // Compact inner skin cranium under hair styles so no gap ever shows from behind
  const cranium = new THREE.Mesh(getInnerCraniumGeo(), skinMat);
  cranium.position.set(0, -0.02, -0.03);
  group.add(cranium);

  // Style 6: Real GLB Mii slick/fade hair mesh (converted from bone Head space!)
  if (style === "slick" && slickHairGeo) {
    const holder = new THREE.Group();
    // Inverse of headSpace (pos [0.45,0,-0.01], rotZ -PI/2)
    holder.rotation.z = Math.PI / 2;
    holder.position.set(0, -0.45, 0.01);
    const slickMesh = new THREE.Mesh(slickHairGeo, mat);
    holder.add(slickMesh);
    group.add(holder);
    return group;
  }

  const shellGeo = getHairShellGeo(style, withCap);
  if (shellGeo) {
    const shell = new THREE.Mesh(shellGeo, mat);
    group.add(shell);
    addOutline(shell, 1.02);
  }

  if (style === "long" || style === "bob" || style === "wavy" || style === "hime") {
    const drape = new THREE.Mesh(getDrapeGeo(style), matDouble);
    group.add(drape);
  }

  // Style-specific organic 3D locks, braids, spikes & buns (zero rectangular boxes!)
  if (style === "emo" && !withCap) {
    // Image 1: Dramatic diagonal swooping bangs + asymmetric anime spikes!
    const swoop = new THREE.Mesh(
      new THREE.CapsuleGeometry(0.085, 0.34, 6, 12),
      mat
    );
    swoop.position.set(0.07, 0.14, 0.36);
    swoop.rotation.set(0.15, -0.18, 1.12);
    group.add(swoop);

    const spikeGeo = getSmoothSpikeGeo();
    const spikes: [number, number, number, number, number][] = [
      [0.08, 0.35, -0.02, -0.15, -0.35],
      [0.24, 0.25, 0.04, 0.1, -0.88],
      [0.32, 0.08, 0.08, 0.18, -1.32],
      [-0.14, 0.34, -0.04, -0.2, 0.28],
    ];
    spikes.forEach(([x, y, z, rx, rz]) => {
      const sp = new THREE.Mesh(spikeGeo, mat);
      sp.position.set(x, y, z);
      sp.rotation.set(rx, 0, rz);
      group.add(sp);
      addOutline(sp, 1.04);
    });
  } else if (style === "hime") {
    // Image 5: Smooth curved full blunt bangs + cheek-framing hime side locks!
    const bangsArc = new THREE.Mesh(
      new THREE.CylinderGeometry(
        HEAD_R * 1.09,
        HEAD_R * 1.1,
        0.2,
        24,
        1,
        true,
        -0.78,
        1.56
      ),
      matDouble
    );
    bangsArc.position.set(0, 0.19, 0.01);
    group.add(bangsArc);

    const lockGeo = new THREE.CapsuleGeometry(0.062, 0.36, 6, 10);
    [-1, 1].forEach((side) => {
      const lock = new THREE.Mesh(lockGeo, mat);
      lock.position.set(side * 0.35, -0.11, 0.17);
      lock.rotation.set(0.06, 0, -side * 0.06);
      group.add(lock);
    });
  } else if (style === "wavy") {
    // Image 4: Sweeping side-parted curtain lock + glossy wave!
    const waveLock = new THREE.Mesh(
      new THREE.CapsuleGeometry(0.072, 0.32, 6, 10),
      mat
    );
    waveLock.position.set(-0.12, 0.21, 0.35);
    waveLock.rotation.set(0.12, 0.2, -1.18);
    group.add(waveLock);
  } else if (style === "braids") {
    // Image 3: Sweeping parted bangs + twin chunky 4-bead sculpted braids!
    const sweepL = new THREE.Mesh(
      new THREE.CapsuleGeometry(0.07, 0.28, 6, 10),
      mat
    );
    sweepL.position.set(0.1, 0.19, 0.36);
    sweepL.rotation.set(0.1, -0.18, 1.15);
    group.add(sweepL);

    const beadGeo = new THREE.SphereGeometry(0.105, 14, 12);
    const tipGeo = getSmoothSpikeGeo();
    const tieMat = toonMat("#FF6B9D");
    const tieGeo = new THREE.SphereGeometry(0.048, 10, 8);

    [-1, 1].forEach((side) => {
      for (let b = 0; b < 4; b++) {
        const bead = new THREE.Mesh(beadGeo, mat);
        const s = 1 - b * 0.09;
        bead.scale.set(s * 0.95, s * 1.12, s * 0.92);
        bead.position.set(
          side * (0.39 + b * 0.025),
          -0.06 - b * 0.135,
          0.08 + b * 0.025
        );
        group.add(bead);
        addOutline(bead, 1.05);
      }
      const tie = new THREE.Mesh(tieGeo, tieMat);
      tie.position.set(side * 0.46, -0.54, 0.16);
      group.add(tie);

      const tip = new THREE.Mesh(tipGeo, mat);
      tip.scale.set(0.55, 0.42, 0.55);
      tip.rotation.x = Math.PI;
      tip.position.set(side * 0.47, -0.55, 0.16);
      group.add(tip);
    });
  } else if (style === "pigtails" && !withCap) {
    const dropGeo = getPigtailDropGeo();
    const tieMat = toonMat("#FF6B9D");
    const tieGeo = new THREE.SphereGeometry(0.052, 10, 8);
    [-1, 1].forEach((side) => {
      const tail = new THREE.Mesh(dropGeo, mat);
      tail.position.set(side * 0.41, 0.14, -0.05);
      tail.rotation.z = side * 0.55;
      group.add(tail);
      addOutline(tail, 1.05);
      const tie = new THREE.Mesh(tieGeo, tieMat);
      tie.position.set(side * 0.39, 0.14, -0.05);
      group.add(tie);
    });
  } else if (style === "buns" && !withCap) {
    const bunGeo = new THREE.SphereGeometry(0.165, 16, 14);
    const tieMat = toonMat("#FFB703");
    const tieGeo = new THREE.TorusGeometry(0.12, 0.028, 8, 16);
    [-1, 1].forEach((side) => {
      const bun = new THREE.Mesh(bunGeo, mat);
      bun.position.set(side * 0.32, 0.38, -0.03);
      group.add(bun);
      addOutline(bun, 1.05);
      const ring = new THREE.Mesh(tieGeo, tieMat);
      ring.position.set(side * 0.28, 0.32, -0.03);
      ring.rotation.set(Math.PI / 2, side * 0.55, 0);
      group.add(ring);
    });
  } else if (style === "curls" && !withCap) {
    const curlGeo = new THREE.SphereGeometry(0.135, 12, 10);
    const spots: [number, number, number][] = [
      [-0.2, 0.34, 0.22],
      [0.0, 0.37, 0.25],
      [0.2, 0.34, 0.22],
      [-0.35, 0.2, 0.1],
      [0.35, 0.2, 0.1],
      [-0.14, 0.43, 0.02],
      [0.14, 0.43, 0.02],
    ];
    spots.forEach(([x, y, z]) => {
      const c = new THREE.Mesh(curlGeo, mat);
      c.position.set(x, y, z);
      group.add(c);
    });
  }

  return group;
}

/**
 * Builds crisp 3D eyewear right on the front of the head (including the signature
 * blue rectangular Mii glasses from Image 6!).
 */
export function buildEyewear3D(eyewear: EyewearId): THREE.Group | null {
  if (eyewear === "none") return null;
  const g = new THREE.Group();

  if (eyewear === "rectglasses") {
    // Signature cobalt-blue rectangular Mii frames (aligned to refined eyes!)
    const frameMat = toonMat("#1E40AF");
    const barH = new THREE.BoxGeometry(0.195, 0.022, 0.024);
    const barV = new THREE.BoxGeometry(0.022, 0.115, 0.024);

    [-0.13, 0.13].forEach((cx) => {
      const top = new THREE.Mesh(barH, frameMat);
      top.position.set(cx, 0.048, 0);
      const bot = new THREE.Mesh(barH, frameMat);
      bot.position.set(cx, -0.048, 0);
      const left = new THREE.Mesh(barV, frameMat);
      left.position.set(cx - 0.09, 0, 0);
      const right = new THREE.Mesh(barV, frameMat);
      right.position.set(cx + 0.09, 0, 0);
      g.add(top, bot, left, right);
    });

    const bridge = new THREE.Mesh(
      new THREE.BoxGeometry(0.072, 0.022, 0.024),
      frameMat
    );
    g.add(bridge);

    // Side temples back to ears
    const templeGeo = new THREE.BoxGeometry(0.02, 0.022, 0.32);
    [-0.228, 0.228].forEach((tx) => {
      const t = new THREE.Mesh(templeGeo, frameMat);
      t.position.set(tx, 0.015, -0.15);
      g.add(t);
    });
  } else if (eyewear === "glasses") {
    const frameMat = toonMat("#241C18");
    const ringGeo = new THREE.TorusGeometry(0.088, 0.014, 8, 22);
    [-0.13, 0.13].forEach((cx) => {
      const r = new THREE.Mesh(ringGeo, frameMat);
      r.position.set(cx, 0, 0);
      g.add(r);
    });
    const bridge = new THREE.Mesh(
      new THREE.BoxGeometry(0.084, 0.02, 0.02),
      frameMat
    );
    bridge.position.y = 0.01;
    g.add(bridge);
  } else if (eyewear === "sunglasses") {
    const frameMat = toonMat("#16141C");
    const lensGeo = new THREE.BoxGeometry(0.195, 0.115, 0.024);
    [-0.13, 0.13].forEach((cx) => {
      const l = new THREE.Mesh(lensGeo, frameMat);
      l.position.set(cx, 0, 0);
      g.add(l);
    });
    const bridge = new THREE.Mesh(
      new THREE.BoxGeometry(0.075, 0.024, 0.024),
      frameMat
    );
    bridge.position.y = 0.024;
    g.add(bridge);
  }

  g.position.set(0, -0.02, 0.378);
  return g;
}

/**
 * Builds a sculpted 3D chin goatee + soul patch on the front of the Mii's chin (Image 6!).
 */
export function buildGoatee3D(hairColor: string, chinLift = 0.06): THREE.Group {
  const g = new THREE.Group();
  const mat = toonMat(hairColor);

  const chinCap = new THREE.Mesh(
    new THREE.SphereGeometry(0.115, 16, 12),
    mat
  );
  chinCap.scale.set(1.25, 0.88, 0.72);
  chinCap.position.set(0, -0.39 + chinLift, 0.275);
  g.add(chinCap);
  addOutline(chinCap, 1.06);

  const soulPatch = new THREE.Mesh(
    new THREE.CapsuleGeometry(0.026, 0.05, 4, 8),
    mat
  );
  soulPatch.position.set(0, -0.29 + chinLift * 0.7, 0.335);
  g.add(soulPatch);

  return g;
}
