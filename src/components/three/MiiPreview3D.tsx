"use client";

import React, { useEffect, useRef } from "react";
import * as THREE from "three";
import { OrbitControls } from "three/examples/jsm/controls/OrbitControls.js";
import { MII, buildMii3D, type MiiRig } from "@/lib/three/miiMesh";
import type { AvatarConfig } from "@/types/game";

export type CameraCommandKind =
  | "face"
  | "body"
  | "rotate"
  | "zoomIn"
  | "zoomOut"
  | "reset";

interface MiiPreview3DProps {
  avatar: AvatarConfig;
  height?: number;
  interactive?: boolean;
  panicBlush?: boolean;
  cameraCommand?: { kind: CameraCommandKind; nonce: number } | null;
  className?: string;
}

export function MiiPreview3D({
  avatar,
  height = 250,
  interactive = true,
  panicBlush = false,
  cameraCommand = null,
  className = "",
}: MiiPreview3DProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const rigRef = useRef<MiiRig | null>(null);
  const sceneRef = useRef<THREE.Scene | null>(null);
  const cameraRef = useRef<THREE.PerspectiveCamera | null>(null);
  const controlsRef = useRef<OrbitControls | null>(null);
  const desiredCamRef = useRef<{
    pos: THREE.Vector3;
    target: THREE.Vector3;
    lerpFrames: number;
  } | null>(null);

  // Execute external camera preset / zoom / rotate buttons smoothly!
  useEffect(() => {
    if (!cameraCommand || !cameraRef.current || !controlsRef.current) return;
    const cam = cameraRef.current;
    const ctrl = controlsRef.current;

    if (cameraCommand.kind === "face") {
      desiredCamRef.current = {
        pos: new THREE.Vector3(0, 1.32, 2.2),
        target: new THREE.Vector3(0, 1.28, 0),
        lerpFrames: 22,
      };
    } else if (cameraCommand.kind === "body" || cameraCommand.kind === "reset") {
      desiredCamRef.current = {
        pos: new THREE.Vector3(0, 1.14, 3.42),
        target: new THREE.Vector3(0, 0.96, 0),
        lerpFrames: 22,
      };
    } else if (cameraCommand.kind === "rotate") {
      const offset = cam.position.clone().sub(ctrl.target);
      offset.applyAxisAngle(new THREE.Vector3(0, 1, 0), Math.PI / 2);
      desiredCamRef.current = {
        pos: ctrl.target.clone().add(offset),
        target: ctrl.target.clone(),
        lerpFrames: 18,
      };
    } else if (cameraCommand.kind === "zoomIn" || cameraCommand.kind === "zoomOut") {
      const factor = cameraCommand.kind === "zoomIn" ? 0.8 : 1.25;
      const offset = cam.position.clone().sub(ctrl.target).multiplyScalar(factor);
      const len = THREE.MathUtils.clamp(offset.length(), 1.35, 4.6);
      offset.setLength(len);
      desiredCamRef.current = {
        pos: ctrl.target.clone().add(offset),
        target: ctrl.target.clone(),
        lerpFrames: 14,
      };
    }
  }, [cameraCommand]);

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    const width = container.clientWidth || 280;
    const h = container.clientHeight || height;

    const scene = new THREE.Scene();
    sceneRef.current = scene;

    const camera = new THREE.PerspectiveCamera(32, width / h, 0.1, 30);
    camera.position.set(0, 1.14, panicBlush ? 3.25 : 3.42);
    camera.lookAt(0, 0.96, 0);
    cameraRef.current = camera;

    const renderer = new THREE.WebGLRenderer({
      antialias: true,
      alpha: true,
      powerPreference: "high-performance",
    });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.setSize(width, h);
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    container.innerHTML = "";
    container.appendChild(renderer.domElement);

    // Full 3D Orbit, Zoom & Pan camera controls for the Mii Creator!
    let controls: OrbitControls | null = null;
    if (interactive) {
      controls = new OrbitControls(camera, renderer.domElement);
      controls.target.set(0, 0.96, 0);
      controls.enableDamping = true;
      controls.dampingFactor = 0.08;
      controls.enableRotate = true;
      controls.enableZoom = true;
      controls.enablePan = true;
      controls.screenSpacePanning = true;
      controls.minDistance = 1.32;
      controls.maxDistance = 4.6;
      controls.minPolarAngle = 0.32;
      controls.maxPolarAngle = 2.35;
      controls.rotateSpeed = 0.85;
      controls.zoomSpeed = 0.9;
      controls.panSpeed = 0.75;
      controls.addEventListener("start", () => {
        desiredCamRef.current = null;
      });
      controls.update();
      controlsRef.current = controls;
    }

    const hemi = new THREE.HemisphereLight("#FFFDF6", "#E5B48C", 1.22);
    scene.add(hemi);
    const keyLight = new THREE.DirectionalLight("#FFFFFF", 0.95);
    keyLight.position.set(2.4, 4.2, 4.6);
    scene.add(keyLight);
    const rimLight = new THREE.DirectionalLight("#FFE4B5", 0.32);
    rimLight.position.set(-3, 2, -2);
    scene.add(rimLight);

    const clock = new THREE.Clock();
    let rafId = 0;

    const animate = () => {
      rafId = window.requestAnimationFrame(animate);
      const t = clock.getElapsedTime();
      const rig = rigRef.current;

      if (desiredCamRef.current && controls) {
        camera.position.lerp(desiredCamRef.current.pos, 0.2);
        controls.target.lerp(desiredCamRef.current.target, 0.2);
        desiredCamRef.current.lerpFrames -= 1;
        if (desiredCamRef.current.lerpFrames <= 0) {
          desiredCamRef.current = null;
        }
      }

      controls?.update();

      if (rig) {
        if (panicBlush) {
          rig.root.rotation.y = Math.sin(t * 20) * 0.08;
          rig.hips.position.y =
            MII.STAND_HIP_Y + Math.abs(Math.sin(t * 10)) * 0.08;
          rig.head.rotation.z = Math.sin(t * 26) * 0.1;
          rig.lShoulder.rotation.set(-0.2, 0, -2.35 + Math.sin(t * 18) * 0.3);
          rig.rShoulder.rotation.set(-0.2, 0, 2.35 - Math.sin(t * 18) * 0.3);
          rig.lElbow.rotation.x = -0.35;
          rig.rElbow.rotation.x = -0.35;
          rig.steamGroup.visible = true;
          rig.steamGroup.scale.setScalar(0.85 + Math.sin(t * 12) * 0.18);
          rig.setFace({
            blush: 0.85 + Math.sin(t * 8) * 0.15,
            panic: true,
          });
        } else {
          rig.hips.position.y = MII.STAND_HIP_Y + Math.sin(t * 2.2) * 0.014;
          rig.head.rotation.z = Math.sin(t * 1.4) * 0.025;
          rig.head.rotation.y = Math.sin(t * 0.85) * 0.035;
          rig.lShoulder.rotation.z = -0.2 - Math.sin(t * 2.2) * 0.02;
          rig.rShoulder.rotation.z = 0.2 + Math.sin(t * 2.2) * 0.02;
        }
        rig.tick(t);
      }

      renderer.render(scene, camera);
    };
    animate();

    const resizeObs = new ResizeObserver((entries) => {
      const entry = entries[0];
      if (!entry) return;
      const w = Math.max(120, Math.floor(entry.contentRect.width));
      const nh = Math.max(120, Math.floor(entry.contentRect.height));
      camera.aspect = w / nh;
      camera.updateProjectionMatrix();
      renderer.setSize(w, nh);
    });
    resizeObs.observe(container);

    return () => {
      window.cancelAnimationFrame(rafId);
      resizeObs.disconnect();
      controls?.dispose();
      controlsRef.current = null;
      if (rigRef.current) {
        scene.remove(rigRef.current.root);
        rigRef.current.dispose();
        rigRef.current = null;
      }
      renderer.dispose();
      sceneRef.current = null;
      cameraRef.current = null;
    };
  }, [height, interactive, panicBlush]);

  useEffect(() => {
    const scene = sceneRef.current;
    if (!scene) return;

    if (rigRef.current) {
      scene.remove(rigRef.current.root);
      rigRef.current.dispose();
      rigRef.current = null;
    }

    const rig = buildMii3D(avatar, { faceRes: 1024 });
    rig.applyBase("stand");
    if (panicBlush) {
      rig.setFace({ blush: 0.95, panic: true });
    }
    scene.add(rig.root);
    rigRef.current = rig;
  }, [avatar, panicBlush]);

  return (
    <div
      ref={containerRef}
      style={{ height }}
      className={[
        "w-full relative select-none",
        interactive ? "cursor-grab active:cursor-grabbing touch-none" : "",
        className,
      ]
        .filter(Boolean)
        .join(" ")}
    />
  );
}
