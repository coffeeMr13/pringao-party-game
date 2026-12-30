"use client";

import * as THREE from "three";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";
import * as SkeletonUtils from "three/examples/jsm/utils/SkeletonUtils.js";
import { assetUrl } from "@/lib/assetPath";

export interface MiiGlbTemplate {
  scene: THREE.Object3D;
  slickHairGeo: THREE.BufferGeometry | null;
  goateeGeo: THREE.BufferGeometry | null;
  shirtMaskImg: CanvasImageSource | null;
  pantsMaskImg: CanvasImageSource | null;
}

let cachedTemplate: MiiGlbTemplate | null = null;
let loadingPromise: Promise<MiiGlbTemplate> | null = null;

function splitHairAndGoatee(hairGeo: THREE.BufferGeometry): {
  slickHairGeo: THREE.BufferGeometry;
  goateeGeo: THREE.BufferGeometry;
} {
  const nonIndexed = hairGeo.index ? hairGeo.toNonIndexed() : hairGeo;
  const pos = nonIndexed.getAttribute("position") as THREE.BufferAttribute;
  const nor = nonIndexed.getAttribute("normal") as
    | THREE.BufferAttribute
    | undefined;

  const hairPos: number[] = [];
  const hairNor: number[] = [];
  const goatPos: number[] = [];
  const goatNor: number[] = [];

  for (let i = 0; i < pos.count; i += 3) {
    const avgX = (pos.getX(i) + pos.getX(i + 1) + pos.getX(i + 2)) / 3;
    const targetPos = avgX >= 0.27 ? hairPos : goatPos;
    const targetNor = avgX >= 0.27 ? hairNor : goatNor;

    for (let k = 0; k < 3; k++) {
      targetPos.push(pos.getX(i + k), pos.getY(i + k), pos.getZ(i + k));
      if (nor) {
        targetNor.push(nor.getX(i + k), nor.getY(i + k), nor.getZ(i + k));
      }
    }
  }

  const buildGeo = (pArr: number[], nArr: number[]) => {
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.Float32BufferAttribute(pArr, 3));
    if (nArr.length === pArr.length) {
      g.setAttribute("normal", new THREE.Float32BufferAttribute(nArr, 3));
    } else {
      g.computeVertexNormals();
    }
    return g;
  };

  return {
    slickHairGeo: buildGeo(hairPos, hairNor),
    goateeGeo: buildGeo(goatPos, goatNor),
  };
}

export function loadMiiGlbTemplate(): Promise<MiiGlbTemplate> {
  if (cachedTemplate) return Promise.resolve(cachedTemplate);
  if (loadingPromise) return loadingPromise;

  loadingPromise = new Promise<MiiGlbTemplate>((resolve, reject) => {
    const loader = new GLTFLoader();
    loader.load(
      assetUrl("/models/mii_base.glb"),
      (gltf) => {
        let slickHairGeo: THREE.BufferGeometry | null = null;
        let goateeGeo: THREE.BufferGeometry | null = null;
        let shirtMaskImg: CanvasImageSource | null = null;
        let pantsMaskImg: CanvasImageSource | null = null;

        gltf.scene.traverse((obj) => {
          if (!(obj instanceof THREE.Mesh)) return;
          if (obj.name === "Hair" && obj.geometry) {
            const split = splitHairAndGoatee(obj.geometry);
            slickHairGeo = split.slickHairGeo;
            goateeGeo = split.goateeGeo;
          }
          const mat = obj.material as THREE.MeshStandardMaterial | undefined;
          const img = mat?.map?.image as CanvasImageSource | undefined;
          if (obj.name === "clothes_m_ShirtShortsleeve" && img) {
            shirtMaskImg = img;
          } else if (obj.name === "clothes_m_Shorts" && img) {
            pantsMaskImg = img;
          }
        });

        cachedTemplate = {
          scene: gltf.scene,
          slickHairGeo,
          goateeGeo,
          shirtMaskImg,
          pantsMaskImg,
        };
        resolve(cachedTemplate);
      },
      undefined,
      (err) => {
        loadingPromise = null;
        reject(err);
      }
    );
  });

  return loadingPromise;
}

export function cloneMiiGlbInstance(tpl: MiiGlbTemplate): THREE.Object3D {
  return SkeletonUtils.clone(tpl.scene);
}
