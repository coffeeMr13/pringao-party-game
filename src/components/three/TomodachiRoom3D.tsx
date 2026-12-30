"use client";

import React, { useEffect, useMemo, useRef } from "react";
import * as THREE from "three";
import { MII, buildMii3D, type MiiRig } from "@/lib/three/miiMesh";
import {
  getWallpaperTexture,
  getWoodFloorTexture,
} from "@/lib/three/textures";
import { toonMat } from "@/lib/three/toon";
import type {
  DifficultyLevel,
  Player,
  RoomPairEvent,
} from "@/types/game";

type RoomMode = "showcase" | "lobby" | "reveal";
type SoloAnticType = "pushups" | "paper_roll" | "dance" | "nap" | "stretch";

interface SoloAntic {
  type: SoloAnticType;
  actorIdx: number;
  startedAt: number;
  duration: number;
}

interface SeatSlot {
  x: number;
  z: number;
  rotY: number;
  kind: "chair" | "floor";
  alwaysShowFurniture: boolean;
}

/**
 * 15 spacious, well-staggered seats (7 wooden chairs + 8 floor cushions)
 * arranged in concentric arcs so from 2 up to 15 players nobody overlaps!
 */
const SEAT_SLOTS: SeatSlot[] = [
  // Core inner chairs (wide back arc)
  { x: -2.25, z: -1.85, rotY: 0.46, kind: "chair", alwaysShowFurniture: true },
  { x: -0.78, z: -2.2, rotY: 0.16, kind: "chair", alwaysShowFurniture: true },
  { x: 0.78, z: -2.2, rotY: -0.16, kind: "chair", alwaysShowFurniture: true },
  { x: 2.25, z: -1.85, rotY: -0.46, kind: "chair", alwaysShowFurniture: true },
  // Core floor cushions (airy mid arc)
  { x: -1.62, z: 0.18, rotY: 0.36, kind: "floor", alwaysShowFurniture: true },
  { x: 0.0, z: 0.42, rotY: 0.0, kind: "floor", alwaysShowFurniture: true },
  { x: 1.62, z: 0.18, rotY: -0.36, kind: "floor", alwaysShowFurniture: true },
  { x: -0.92, z: 1.48, rotY: 0.2, kind: "floor", alwaysShowFurniture: true },
  // Outer expansion chairs & cushions for 9..15 players (spread wide so zero crowding!)
  { x: 0.92, z: 1.48, rotY: -0.2, kind: "floor", alwaysShowFurniture: false },
  { x: -3.45, z: -0.72, rotY: 0.76, kind: "chair", alwaysShowFurniture: false },
  { x: 3.45, z: -0.72, rotY: -0.76, kind: "chair", alwaysShowFurniture: false },
  { x: -2.85, z: 1.05, rotY: 0.58, kind: "floor", alwaysShowFurniture: false },
  { x: 2.85, z: 1.05, rotY: -0.58, kind: "floor", alwaysShowFurniture: false },
  { x: 0.0, z: -3.05, rotY: 0.0, kind: "chair", alwaysShowFurniture: false },
  { x: 0.0, z: 2.28, rotY: 0.0, kind: "floor", alwaysShowFurniture: false },
];

// Interleave chairs & floor cushions balanced left/right as players join 1..15
const SEAT_ASSIGN_ORDER = [1, 5, 2, 4, 0, 6, 3, 7, 8, 9, 10, 11, 12, 13, 14];

function buildWoodenChair(): THREE.Group {
  const chair = new THREE.Group();
  const woodMat = toonMat("#C47D3B");
  const cushionMat = toonMat("#FFF5D6");

  const seatY = MII.CHAIR_SEAT_TOP;
  const seat = new THREE.Mesh(new THREE.BoxGeometry(0.68, 0.08, 0.66), woodMat);
  seat.position.y = seatY - 0.05;
  chair.add(seat);

  const pad = new THREE.Mesh(new THREE.BoxGeometry(0.6, 0.05, 0.58), cushionMat);
  pad.position.y = seatY - 0.005;
  chair.add(pad);

  const legH = seatY - 0.08;
  const legGeo = new THREE.CylinderGeometry(0.036, 0.03, legH, 10);
  [
    [-0.27, -0.26],
    [0.27, -0.26],
    [-0.27, 0.26],
    [0.27, 0.26],
  ].forEach(([lx, lz]) => {
    const leg = new THREE.Mesh(legGeo, woodMat);
    leg.position.set(lx, legH / 2, lz);
    chair.add(leg);
  });

  const postGeo = new THREE.CylinderGeometry(0.036, 0.036, 0.58, 10);
  [-0.26, 0.26].forEach((lx) => {
    const post = new THREE.Mesh(postGeo, woodMat);
    post.position.set(lx, seatY + 0.27, -0.28);
    chair.add(post);
  });
  const slat1 = new THREE.Mesh(new THREE.BoxGeometry(0.6, 0.12, 0.06), woodMat);
  slat1.position.set(0, seatY + 0.46, -0.28);
  const slat2 = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.09, 0.05), woodMat);
  slat2.position.set(0, seatY + 0.25, -0.28);
  chair.add(slat1, slat2);

  return chair;
}

function buildFloorCushion(color: string): THREE.Mesh {
  const cushion = new THREE.Mesh(
    new THREE.CylinderGeometry(0.38, 0.42, 0.09, 18),
    toonMat(color)
  );
  cushion.scale.set(1, 1, 0.92);
  cushion.position.y = 0.045;
  return cushion;
}

interface TomodachiRoom3DProps {
  players: Player[];
  theme: DifficultyLevel;
  mode: RoomMode;
  myPlayerId?: string;
  activePairEvent?: RoomPairEvent | null;
  onTapPlayer?: (targetPlayerId: string) => void;
  winnerIds?: string[];
  reactionStyle?: 0 | 1 | 2;
  height?: number;
  className?: string;
}

export function TomodachiRoom3D({
  players,
  theme,
  mode,
  myPlayerId,
  activePairEvent = null,
  onTapPlayer,
  winnerIds = [],
  reactionStyle = 0,
  height = 300,
  className = "",
}: TomodachiRoom3DProps) {
  const containerRef = useRef<HTMLDivElement>(null);

  const wallMatRef = useRef<THREE.MeshLambertMaterial | null>(null);
  const rugMatRef = useRef<THREE.MeshLambertMaterial | null>(null);
  const hemiLightRef = useRef<THREE.HemisphereLight | null>(null);
  const spotlightConeRef = useRef<THREE.Mesh | null>(null);
  const furnitureItemsRef = useRef<THREE.Object3D[]>([]);
  const furnitureGroupRef = useRef<THREE.Group | null>(null);
  const miisGroupRef = useRef<THREE.Group | null>(null);
  const cameraRef = useRef<THREE.PerspectiveCamera | null>(null);

  const entriesRef = useRef<
    {
      player: Player;
      rig: MiiRig;
      slot: SeatSlot;
      slotIndex: number;
      isWinner: boolean;
      revealPos: THREE.Vector3;
      revealRotY: number;
    }[]
  >([]);

  const soloAnticRef = useRef<SoloAntic | null>(null);
  const nextSoloAtRef = useRef<number>(18.0);
  const modeRef = useRef<RoomMode>(mode);
  const pairEventRef = useRef<RoomPairEvent | null>(activePairEvent);
  const reactionStyleRef = useRef<0 | 1 | 2>(reactionStyle);
  const revealStartRef = useRef<number>(0);
  const clockRef = useRef<THREE.Clock | null>(null);
  const playerCountRef = useRef<number>(players.length);
  const onTapPlayerRef = useRef(onTapPlayer);
  const myPlayerIdRef = useRef(myPlayerId);

  modeRef.current = mode;
  pairEventRef.current = activePairEvent;
  reactionStyleRef.current = reactionStyle;
  playerCountRef.current = players.length;
  onTapPlayerRef.current = onTapPlayer;
  myPlayerIdRef.current = myPlayerId;

  const playersSignature = useMemo(
    () =>
      JSON.stringify({
        mode,
        winnerIds,
        players: players.map((p) => ({
          id: p.id,
          name: p.name,
          isHost: p.isHost,
          avatar: p.avatar,
        })),
      }),
    [players, mode, winnerIds]
  );

  // 1. Setup Spacious 15-Player 3D Tomodachi Room
  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    const w = container.clientWidth || 380;
    const h = container.clientHeight || height;

    const scene = new THREE.Scene();
    scene.background = new THREE.Color("#FFF2CE");

    const camera = new THREE.PerspectiveCamera(40, w / h, 0.1, 50);
    camera.position.set(0.25, 4.1, 5.7);
    camera.lookAt(0, 0.85, -0.2);
    cameraRef.current = camera;

    const renderer = new THREE.WebGLRenderer({
      antialias: true,
      powerPreference: "high-performance",
    });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.65));
    renderer.setSize(w, h);
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    container.innerHTML = "";
    container.appendChild(renderer.domElement);

    const hemi = new THREE.HemisphereLight("#FFFDF6", "#E5B48C", 1.2);
    scene.add(hemi);
    hemiLightRef.current = hemi;

    const sun = new THREE.DirectionalLight("#FFFFFF", 0.9);
    sun.position.set(3.8, 7.2, 5.2);
    scene.add(sun);

    // Spacious Wooden Floor
    const floor = new THREE.Mesh(
      new THREE.PlaneGeometry(16, 14),
      new THREE.MeshLambertMaterial({ map: getWoodFloorTexture() })
    );
    floor.rotation.x = -Math.PI / 2;
    scene.add(floor);

    // Large Cozy Round Rug
    const rugMat = new THREE.MeshLambertMaterial({ color: "#FFF4D2" });
    rugMatRef.current = rugMat;
    const rug = new THREE.Mesh(
      new THREE.CylinderGeometry(3.0, 3.05, 0.03, 36),
      rugMat
    );
    rug.position.set(0, 0.015, 0.3);
    scene.add(rug);

    const rugRing = new THREE.Mesh(
      new THREE.RingGeometry(2.72, 2.92, 36),
      new THREE.MeshBasicMaterial({ color: "#FF8A00", side: THREE.DoubleSide })
    );
    rugRing.rotation.x = -Math.PI / 2;
    rugRing.position.set(0, 0.033, 0.3);
    scene.add(rugRing);

    // Spacious Tomodachi Doodle Walls
    const wallMat = new THREE.MeshLambertMaterial({
      map: getWallpaperTexture("normal"),
    });
    wallMatRef.current = wallMat;

    const backWall = new THREE.Mesh(new THREE.PlaneGeometry(16, 6.2), wallMat);
    backWall.position.set(0, 3.1, -3.75);
    scene.add(backWall);

    const leftWall = new THREE.Mesh(new THREE.PlaneGeometry(14, 6.2), wallMat);
    leftWall.rotation.y = Math.PI / 2;
    leftWall.position.set(-4.85, 3.1, 2.2);
    scene.add(leftWall);

    const rightWall = new THREE.Mesh(new THREE.PlaneGeometry(14, 6.2), wallMat);
    rightWall.rotation.y = -Math.PI / 2;
    rightWall.position.set(4.85, 3.1, 2.2);
    scene.add(rightWall);

    // Terracotta Baseboards
    const baseboardMat = new THREE.MeshLambertMaterial({ color: "#B84A39" });
    const bbBack = new THREE.Mesh(new THREE.BoxGeometry(16, 0.26, 0.09), baseboardMat);
    bbBack.position.set(0, 0.13, -3.7);
    const bbLeft = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.26, 14), baseboardMat);
    bbLeft.position.set(-4.8, 0.13, 2.2);
    const bbRight = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.26, 14), baseboardMat);
    bbRight.position.set(4.8, 0.13, 2.2);
    scene.add(bbBack, bbLeft, bbRight);

    // Furniture (15 seats: chairs + cushions)
    const furnitureGroup = new THREE.Group();
    const items: THREE.Object3D[] = [];
    const cushionPalette = ["#FFB703", "#5EC2F2", "#FF7AA2", "#59D185"];
    SEAT_SLOTS.forEach((slot, idx) => {
      let obj: THREE.Object3D;
      if (slot.kind === "chair") {
        obj = buildWoodenChair();
      } else {
        obj = buildFloorCushion(cushionPalette[idx % cushionPalette.length]);
      }
      obj.position.set(slot.x, 0, slot.z);
      obj.rotation.y = slot.rotY;
      obj.visible = slot.alwaysShowFurniture;
      furnitureGroup.add(obj);
      items.push(obj);
    });
    scene.add(furnitureGroup);
    furnitureGroupRef.current = furnitureGroup;
    furnitureItemsRef.current = items;

    // Red Spotlight Cone for Reveal Style 1
    const spotCone = new THREE.Mesh(
      new THREE.ConeGeometry(1.65, 5.6, 22, 1, true),
      new THREE.MeshBasicMaterial({
        color: "#FF2A3C",
        transparent: true,
        opacity: 0.26,
        side: THREE.DoubleSide,
        depthWrite: false,
      })
    );
    spotCone.position.set(0, 2.8, 0.25);
    spotCone.visible = false;
    scene.add(spotCone);
    spotlightConeRef.current = spotCone;

    const miisGroup = new THREE.Group();
    scene.add(miisGroup);
    miisGroupRef.current = miisGroup;

    const clock = new THREE.Clock();
    clockRef.current = clock;
    let rafId = 0;

    const camTargetPos = new THREE.Vector3();
    const camLookTarget = new THREE.Vector3();

    const animate = () => {
      rafId = window.requestAnimationFrame(animate);
      const t = clock.getElapsedTime();
      const entries = entriesRef.current;
      const curMode = modeRef.current;
      const count = Math.max(1, playerCountRef.current);

      // Adaptive camera zoom: pulls back gently as player count grows up to 15,
      // and adjusts for narrow mobile portrait aspect ratios so nobody feels cramped!
      const narrowBoost =
        camera.aspect < 1.15 ? (1.15 - camera.aspect) * 2.1 : 0;

      if (curMode === "reveal") {
        const crowdOut = Math.max(0, count - 5) * 0.24 + narrowBoost * 0.7;
        camTargetPos.set(
          Math.sin(t * 0.42) * 0.35,
          3.45 + crowdOut * 0.42,
          5.35 + crowdOut
        );
        camLookTarget.set(0, 1.12, -0.05);
      } else {
        const crowdFactor = Math.max(0, count - 4) / 11; // 0 at <=4 players, 1 at 15 players
        const targetY = 3.7 + crowdFactor * 1.75 + narrowBoost * 0.45;
        const targetZ = 5.55 + crowdFactor * 3.35 + narrowBoost * 1.1;
        const lookZ = -0.28 + crowdFactor * 0.32;
        camTargetPos.set(0.18 + Math.sin(t * 0.26) * 0.18, targetY, targetZ);
        camLookTarget.set(0, 0.85, lookZ);
      }
      camera.position.lerp(camTargetPos, 0.06);
      camera.lookAt(camLookTarget);

      if (furnitureGroupRef.current) {
        furnitureGroupRef.current.visible = curMode !== "reveal";
      }

      // ====================================================================
      // MODE A: REVEAL SCENE (ALL MIIS TURN & POINT AT THE PRINGADO!)
      // ====================================================================
      if (curMode === "reveal") {
        const elapsed = Math.max(0, t - revealStartRef.current);
        const style = reactionStyleRef.current;

        if (spotlightConeRef.current) {
          spotlightConeRef.current.visible = style === 1;
          if (style === 1) {
            spotlightConeRef.current.rotation.z = Math.sin(t * 3) * 0.06;
          }
        }
        if (hemiLightRef.current) {
          hemiLightRef.current.intensity = style === 1 ? 0.74 : 1.18;
        }

        const winners = entries.filter((e) => e.isWinner);
        const focusTarget =
          winners.length > 0
            ? winners[0].revealPos
            : new THREE.Vector3(0, 0, 0.25);

        entries.forEach((entry, i) => {
          const { rig, isWinner, revealPos, revealRotY } = entry;
          rig.tick(t);
          rig.propCard.visible = false;
          rig.propPaperRoll.visible = false;
          rig.root.position.lerp(revealPos, 0.14);

          if (isWinner) {
            const blushProgress = Math.min(1, elapsed / 1.0);
            rig.setFace({ blush: blushProgress, panic: true });
            rig.root.rotation.y = revealRotY;

            if (style === 0) {
              rig.applyBase("stand");
              rig.dizzyStars.visible = false;
              rig.steamGroup.visible = elapsed > 0.35;
              const swell = 1 + blushProgress * 0.12 + Math.sin(t * 16) * 0.025;
              rig.headInner.scale.setScalar(swell);
              rig.head.rotation.z = Math.sin(t * 26) * 0.1;
              rig.hips.position.x = Math.sin(t * 32) * 0.035;
              rig.lShoulder.rotation.set(0, 0, -1.9 + Math.sin(t * 14) * 0.25);
              rig.rShoulder.rotation.set(0, 0, 1.9 - Math.sin(t * 14) * 0.25);
              rig.lElbow.rotation.x = -0.5;
              rig.rElbow.rotation.x = -0.5;
              rig.steamGroup.scale.setScalar(0.85 + Math.sin(t * 12) * 0.2);
              rig.setBubble("🍅", "#FFE4E6");
            } else if (style === 1) {
              rig.applyBase("stand");
              rig.steamGroup.visible = false;
              rig.dizzyStars.visible = false;
              rig.hips.position.y =
                MII.STAND_HIP_Y + Math.abs(Math.sin(t * 9.5)) * 0.28;
              rig.root.rotation.y = revealRotY + Math.sin(t * 7) * 0.55;
              rig.lShoulder.rotation.set(0, 0, -2.5 + Math.sin(t * 18) * 0.35);
              rig.rShoulder.rotation.set(0, 0, 2.5 - Math.sin(t * 18) * 0.35);
              rig.setBubble("🚨", "#FFE4E6");
            } else {
              rig.steamGroup.visible = false;
              if (elapsed < 0.75) {
                rig.applyBase("stand");
                rig.root.rotation.y = revealRotY + elapsed * 8.5;
                rig.lShoulder.rotation.z = -2.2;
                rig.rShoulder.rotation.z = 2.2;
                rig.setBubble("😱", "#FFE4E6");
              } else {
                rig.applyBase("fainted");
                rig.dizzyStars.visible = true;
                rig.dizzyStars.rotation.y = t * 4.5;
                rig.head.rotation.z = Math.sin(t * 8) * 0.08;
                rig.setBubble("💫", "#FEF3C7");
              }
            }
          } else {
            rig.applyBase("stand");
            rig.setFace({ expression: "laugh", blush: 0 });
            rig.steamGroup.visible = false;
            rig.dizzyStars.visible = false;

            const dx = focusTarget.x - revealPos.x;
            const dz = focusTarget.z - revealPos.z;
            rig.root.rotation.y = Math.atan2(dx, dz);

            // Point right arm naturally with bent left elbow toward the Pringado
            rig.rShoulder.rotation.set(-1.35 + Math.sin(t * 8 + i) * 0.12, 0, 0.08);
            rig.rElbow.rotation.x = -0.12;
            rig.lShoulder.rotation.set(-0.3, 0, -0.35);
            rig.lElbow.rotation.x = -0.65;
            rig.hips.position.y =
              MII.STAND_HIP_Y + Math.abs(Math.sin(t * 6 + i * 1.1)) * 0.1;
            rig.head.rotation.x = -0.05 + Math.sin(t * 7 + i) * 0.06;
            rig.setBubble(null);
          }
        });
      } else {
        // ====================================================================
        // MODE B: SECRET LIVING ROOM (NO SPOILER TEXTS + MYSTERIOUS PAIR CHAT!)
        // ====================================================================
        if (spotlightConeRef.current) spotlightConeRef.current.visible = false;
        if (hemiLightRef.current) hemiLightRef.current.intensity = 1.2;

        // Check active synced 2-Mii pair interaction
        const pe = pairEventRef.current;
        const nowMs = Date.now();
        const isPairActive =
          Boolean(pe) &&
          pe!.startedAt > 0 &&
          nowMs - pe!.startedAt < pe!.durationMs;

        const pairAIdx = isPairActive
          ? entries.findIndex((e) => e.player.id === pe!.actorAId)
          : -1;
        const pairBIdx = isPairActive
          ? entries.findIndex((e) => e.player.id === pe!.actorBId)
          : -1;
        const hasValidPair = pairAIdx >= 0 && pairBIdx >= 0 && pairAIdx !== pairBIdx;

        // Quiet solo micro-antics for uninvolved Miis (NO text announcements!)
        if (
          soloAnticRef.current &&
          t - soloAnticRef.current.startedAt > soloAnticRef.current.duration
        ) {
          soloAnticRef.current = null;
        }

        if (!soloAnticRef.current && t >= nextSoloAtRef.current && entries.length > 0) {
          const freeIndices = entries
            .map((_, idx) => idx)
            .filter((idx) => !hasValidPair || (idx !== pairAIdx && idx !== pairBIdx));
          if (freeIndices.length > 0) {
            const actorIdx =
              freeIndices[Math.floor(Math.random() * freeIndices.length)];
            const soloPool: SoloAnticType[] = [
              "pushups",
              "paper_roll",
              "dance",
              "nap",
              "stretch",
            ];
            soloAnticRef.current = {
              type: soloPool[Math.floor(Math.random() * soloPool.length)],
              actorIdx,
              startedAt: t,
              duration: 7.5,
            };
          }
          // Calm, rare solo room antics (every ~30-50 seconds instead of non-stop!)
          nextSoloAtRef.current = t + 30 + Math.random() * 20;
        }

        // Compute meeting spot for the 2 interacting Miis so spectators see them together!
        let meetA: THREE.Vector3 | null = null;
        let meetB: THREE.Vector3 | null = null;
        let pairLookA = 0;
        let pairLookB = 0;
        if (hasValidPair) {
          const slotA = entries[pairAIdx].slot;
          const slotB = entries[pairBIdx].slot;
          const midX = (slotA.x + slotB.x) * 0.38;
          const midZ = (slotA.z + slotB.z) * 0.38 + 0.15;
          const dir = new THREE.Vector2(slotB.x - slotA.x, slotB.z - slotA.z);
          if (dir.lengthSq() < 0.01) dir.set(1, 0);
          dir.normalize();
          // Stand 0.84m apart facing each other
          meetA = new THREE.Vector3(midX - dir.x * 0.42, 0, midZ - dir.y * 0.42);
          meetB = new THREE.Vector3(midX + dir.x * 0.42, 0, midZ + dir.y * 0.42);
          pairLookA = Math.atan2(meetB.x - meetA.x, meetB.z - meetA.z);
          pairLookB = Math.atan2(meetA.x - meetB.x, meetA.z - meetB.z);
        }

        const solo = soloAnticRef.current;

        entries.forEach((entry, i) => {
          const { rig, slot } = entry;
          rig.tick(t);
          rig.steamGroup.visible = false;
          rig.dizzyStars.visible = false;
          rig.propCard.visible = false;
          rig.propPaperRoll.visible = false;

          const seatPos = new THREE.Vector3(slot.x, 0, slot.z);

          // 1) Bystander view of a 2-Mii interaction: they stand together chatting
          //    mysteriously with "…" bubbles — zero spoilers of what's happening!
          if (hasValidPair && (i === pairAIdx || i === pairBIdx)) {
            const isA = i === pairAIdx;
            const targetPos = isA ? meetA! : meetB!;
            const phaseOffset = isA ? 0 : Math.PI;

            rig.applyBase("stand");
            rig.setFace({ expression: "happy", blush: 0.15 });
            rig.root.position.lerp(targetPos, 0.12);
            rig.root.rotation.y = isA ? pairLookA : pairLookB;

            // Animated Tomodachi conversation gestures
            const talkWave = Math.sin(t * 6.5 + phaseOffset);
            rig.hips.position.y = MII.STAND_HIP_Y + Math.abs(talkWave) * 0.03;
            rig.spine.rotation.x = 0.06 + talkWave * 0.04;
            rig.head.rotation.x = talkWave * 0.09;
            rig.head.rotation.z = Math.cos(t * 4.5 + phaseOffset) * 0.06;
            rig.lShoulder.rotation.set(-0.55 + talkWave * 0.22, 0, -0.25);
            rig.rShoulder.rotation.set(-0.65 - talkWave * 0.25, 0, 0.25);
            rig.lElbow.rotation.x = -0.85;
            rig.rElbow.rotation.x = -0.9;
            rig.setBubble("…", "#FFFDF4");
            return;
          }

          // 2) Unannounced solo micro-antics (no text banner, no emoji spoiler bubbles!)
          if (solo && solo.actorIdx === i) {
            rig.setBubble(null);
            if (solo.type === "pushups") {
              rig.root.position.lerp(new THREE.Vector3(slot.x * 0.55, 0, 0.25), 0.14);
              rig.root.rotation.y = 0.3;
              rig.applyBase("pushup");
              rig.setFace({ blush: 0.25 });
              const pump = (Math.sin(t * 8) + 1) * 0.5;
              rig.hips.position.y = 0.22 + pump * 0.18;
              rig.lElbow.rotation.x = -(1 - pump) * 0.75;
              rig.rElbow.rotation.x = -(1 - pump) * 0.75;
            } else if (solo.type === "paper_roll") {
              rig.applyBase("stand");
              rig.setFace({ expression: "starry" });
              rig.root.position.lerp(seatPos, 0.16);
              rig.root.rotation.y = slot.rotY;
              rig.propPaperRoll.visible = true;
              rig.rShoulder.rotation.set(-2.6, 0, 0.2);
              rig.rElbow.rotation.x = -0.15;
              rig.hips.position.y = MII.STAND_HIP_Y + Math.abs(Math.sin(t * 5)) * 0.05;
            } else if (solo.type === "dance") {
              rig.applyBase("stand");
              rig.setFace({ expression: "laugh" });
              rig.root.position.lerp(seatPos, 0.16);
              rig.root.rotation.y = slot.rotY + Math.sin(t * 5.5) * 0.32;
              rig.hips.position.y = MII.STAND_HIP_Y + Math.abs(Math.sin(t * 8)) * 0.11;
              rig.lShoulder.rotation.set(-0.3, 0, -1.35 + Math.sin(t * 8) * 0.65);
              rig.rShoulder.rotation.set(-0.3, 0, 1.35 + Math.sin(t * 8) * 0.65);
              rig.lElbow.rotation.x = -0.55;
              rig.rElbow.rotation.x = -0.55;
            } else if (solo.type === "nap") {
              rig.applyBase(slot.kind);
              rig.setFace({ expression: "sleep" });
              rig.root.position.lerp(seatPos, 0.18);
              rig.root.rotation.y = slot.rotY;
              rig.head.rotation.x = 0.26 + Math.sin(t * 1.8) * 0.06;
              rig.head.rotation.z = 0.16;
            } else {
              // Seated stretch
              rig.applyBase(slot.kind);
              rig.setFace({ expression: "closed" });
              rig.root.position.lerp(seatPos, 0.18);
              rig.root.rotation.y = slot.rotY;
              rig.lShoulder.rotation.set(-2.5, 0, -0.25);
              rig.rShoulder.rotation.set(-2.5, 0, 0.25);
              rig.spine.rotation.x = -0.1;
            }
            return;
          }

          // 3) Relaxed natural seated life
          rig.applyBase(slot.kind);
          rig.setFace({});
          rig.setBubble(null);
          rig.root.position.lerp(seatPos, 0.14);
          rig.root.rotation.y = slot.rotY + Math.sin(t * 0.7 + i * 1.7) * 0.06;
          rig.spine.rotation.z = Math.sin(t * 1.4 + i) * 0.025;
          rig.head.rotation.y = Math.sin(t * 0.95 + i * 2.1) * 0.22;
          rig.head.rotation.z = Math.sin(t * 1.3 + i) * 0.04;
        });
      }

      renderer.render(scene, camera);
    };
    animate();

    const resizeObs = new ResizeObserver((entries) => {
      const entry = entries[0];
      if (!entry) return;
      const nw = Math.max(180, Math.floor(entry.contentRect.width));
      const nh = Math.max(180, Math.floor(entry.contentRect.height));
      camera.aspect = nw / nh;
      camera.updateProjectionMatrix();
      renderer.setSize(nw, nh);
    });
    resizeObs.observe(container);

    return () => {
      window.cancelAnimationFrame(rafId);
      resizeObs.disconnect();
      entriesRef.current.forEach((e) => e.rig.dispose());
      entriesRef.current = [];
      renderer.dispose();
      cameraRef.current = null;
    };
  }, [height]);

  // 2. Update wallpaper & rug when theme changes
  useEffect(() => {
    if (wallMatRef.current) {
      wallMatRef.current.map = getWallpaperTexture(theme);
      wallMatRef.current.needsUpdate = true;
    }
    if (rugMatRef.current) {
      const rugColors: Record<DifficultyLevel, string> = {
        normal: "#FFF4D2",
        picante: "#FFE0E6",
        caotico: "#EFE7FF",
      };
      rugMatRef.current.color.set(rugColors[theme]);
    }
  }, [theme]);

  // 3. Rebuild up to 15 Mii actors when players / mode / winners change
  useEffect(() => {
    const group = miisGroupRef.current;
    if (!group) return;

    entriesRef.current.forEach((e) => {
      group.remove(e.rig.root);
      e.rig.dispose();
    });
    entriesRef.current = [];
    soloAnticRef.current = null;
    revealStartRef.current = clockRef.current
      ? clockRef.current.getElapsedTime()
      : 0;

    const winnerSet = new Set(winnerIds);
    const ordered = [...players].slice(0, 15);
    const winnersOnly = ordered.filter((p) => winnerSet.has(p.id));
    const spectators = ordered.filter((p) => !winnerSet.has(p.id));

    const usedSlots = new Set<number>();

    const nextEntries = ordered.map((player, idx) => {
      const slotIndex = SEAT_ASSIGN_ORDER[idx % SEAT_ASSIGN_ORDER.length];
      usedSlots.add(slotIndex);
      const slot = SEAT_SLOTS[slotIndex];
      const isWinner = winnerSet.has(player.id);

      const rig = buildMii3D(player.avatar, {
        name: player.name,
        isHost: player.isHost,
        highlight: mode === "reveal" && isWinner,
        showNameplate: mode !== "showcase",
        faceRes: 512,
      });

      let revealPos = new THREE.Vector3(0, 0, 0.25);
      let revealRotY = 0;

      if (isWinner) {
        const wIdx = winnersOnly.findIndex((w) => w.id === player.id);
        const spread = winnersOnly.length > 1 ? 1.0 : 0;
        const offsetX = (wIdx - (winnersOnly.length - 1) / 2) * spread;
        revealPos = new THREE.Vector3(offsetX, 0, 0.32);
        revealRotY = 0;
      } else {
        const sIdx = spectators.findIndex((s) => s.id === player.id);
        const count = Math.max(1, spectators.length);
        // Stagger into 2 clean semicircle rows when > 7 spectators so all 14 remain visible!
        const row = count > 7 && sIdx % 2 === 1 ? 1 : 0;
        const angle =
          count === 1
            ? -0.95
            : -Math.PI * 0.82 + (sIdx / (count - 1)) * (Math.PI * 0.64);
        const radius = 2.05 + row * 0.92;
        revealPos = new THREE.Vector3(
          Math.cos(angle) * radius,
          0,
          Math.sin(angle) * radius + 0.35 - row * 0.25
        );
      }

      if (mode === "reveal") {
        rig.root.position.copy(revealPos);
        rig.applyBase("stand");
      } else {
        rig.root.position.set(slot.x, 0, slot.z);
        rig.root.rotation.y = slot.rotY;
        rig.applyBase(slot.kind);
      }

      group.add(rig.root);

      return {
        player,
        rig,
        slot,
        slotIndex,
        isWinner,
        revealPos,
        revealRotY,
      };
    });

    // Show core furniture + any outer seat currently occupied
    furnitureItemsRef.current.forEach((furn, idx) => {
      furn.visible =
        SEAT_SLOTS[idx].alwaysShowFurniture || usedSlots.has(idx);
    });

    entriesRef.current = nextEntries;
    nextSoloAtRef.current = 18.0;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [playersSignature, reactionStyle]);

  // Tap a Mii in the 3D Lobby Room to start a secret 2-person Tomodachi interaction!
  const handleRoomPointerUp = (e: React.MouseEvent<HTMLDivElement>) => {
    if (mode !== "lobby" || !onTapPlayerRef.current || !cameraRef.current) return;
    const container = containerRef.current;
    if (!container) return;

    const rect = container.getBoundingClientRect();
    const ndc = new THREE.Vector2(
      ((e.clientX - rect.left) / rect.width) * 2 - 1,
      -((e.clientY - rect.top) / rect.height) * 2 + 1
    );

    const raycaster = new THREE.Raycaster();
    raycaster.setFromCamera(ndc, cameraRef.current);

    let closestPlayerId: string | null = null;
    let bestDist = Infinity;

    for (const entry of entriesRef.current) {
      if (entry.player.id === myPlayerIdRef.current) continue;
      const hits = raycaster.intersectObject(entry.rig.root, true);
      if (hits.length > 0 && hits[0].distance < bestDist) {
        bestDist = hits[0].distance;
        closestPlayerId = entry.player.id;
      }
    }

    if (closestPlayerId) {
      onTapPlayerRef.current(closestPlayerId);
    }
  };

  return (
    <div
      onClick={handleRoomPointerUp}
      className={[
        "relative w-full rounded-[24px] overflow-hidden border-[3px] border-[#E0A74A] shadow-[0_6px_0_#D1932C] bg-[#FF8B6A]",
        mode === "lobby" ? "cursor-pointer" : "",
        className,
      ]
        .filter(Boolean)
        .join(" ")}
    >
      <div ref={containerRef} style={{ height }} className="w-full" />
    </div>
  );
}
