"use client";

import * as THREE from "three";

let gradient: THREE.DataTexture | null = null;

/** Soft 3-step Nintendo-style cel shading ramp shared by every Mii material. */
export function getToonGradient(): THREE.DataTexture {
  if (gradient) return gradient;
  const data = new Uint8Array([150, 208, 255]);
  gradient = new THREE.DataTexture(data, data.length, 1, THREE.RedFormat);
  gradient.minFilter = THREE.NearestFilter;
  gradient.magFilter = THREE.NearestFilter;
  gradient.generateMipmaps = false;
  gradient.needsUpdate = true;
  return gradient;
}

const matCache = new Map<string, THREE.MeshToonMaterial>();

/** Cached toon material per colour (shared between Miis → fewer GPU programs). */
export function toonMat(color: string, doubleSide = false): THREE.MeshToonMaterial {
  const key = `${color.toLowerCase()}_${doubleSide ? 2 : 1}`;
  let mat = matCache.get(key);
  if (!mat) {
    mat = new THREE.MeshToonMaterial({
      color,
      gradientMap: getToonGradient(),
      side: doubleSide ? THREE.DoubleSide : THREE.FrontSide,
    });
    matCache.set(key, mat);
  }
  return mat;
}

let outlineMat: THREE.MeshBasicMaterial | null = null;

export function getOutlineMaterial(): THREE.MeshBasicMaterial {
  if (!outlineMat) {
    outlineMat = new THREE.MeshBasicMaterial({
      color: "#3A2A20",
      side: THREE.BackSide,
    });
  }
  return outlineMat;
}

/** Cheap inverted-hull outline (the soft dark contour of Tomodachi Life). */
export function addOutline(mesh: THREE.Mesh, scale = 1.03): THREE.Mesh {
  const outline = new THREE.Mesh(mesh.geometry, getOutlineMaterial());
  outline.scale.setScalar(scale);
  mesh.add(outline);
  return outline;
}

let shadowMat: THREE.MeshBasicMaterial | null = null;

export function getBlobShadowMaterial(): THREE.MeshBasicMaterial {
  if (!shadowMat) {
    shadowMat = new THREE.MeshBasicMaterial({
      color: "#3A2010",
      transparent: true,
      opacity: 0.17,
      depthWrite: false,
    });
  }
  return shadowMat;
}

/** Averages normals of vertices sharing a position so UV seams never show a crease. */
export function smoothSeams(geo: THREE.BufferGeometry): void {
  const pos = geo.getAttribute("position") as THREE.BufferAttribute;
  const nor = geo.getAttribute("normal") as THREE.BufferAttribute;
  const groups = new Map<string, number[]>();

  for (let i = 0; i < pos.count; i++) {
    const key = `${Math.round(pos.getX(i) * 1e4)},${Math.round(pos.getY(i) * 1e4)},${Math.round(pos.getZ(i) * 1e4)}`;
    const list = groups.get(key);
    if (list) list.push(i);
    else groups.set(key, [i]);
  }

  const n = new THREE.Vector3();
  const tmp = new THREE.Vector3();
  groups.forEach((idx) => {
    if (idx.length < 2) return;
    n.set(0, 0, 0);
    idx.forEach((i) => {
      tmp.fromBufferAttribute(nor, i);
      n.add(tmp);
    });
    n.normalize();
    idx.forEach((i) => nor.setXYZ(i, n.x, n.y, n.z));
  });
  nor.needsUpdate = true;
}
