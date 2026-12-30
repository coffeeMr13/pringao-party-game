"use client";

import React, { useEffect, useRef } from "react";
import { AnimatePresence, motion } from "framer-motion";
import * as THREE from "three";
import { Lock, X } from "lucide-react";
import { MII, buildMii3D, type MiiRig } from "@/lib/three/miiMesh";
import {
  getWallpaperTexture,
  getWoodFloorTexture,
} from "@/lib/three/textures";
import { toonMat } from "@/lib/three/toon";
import { playJoinChime, playMiiSpeech, playPop } from "@/lib/sound";
import type {
  DifficultyLevel,
  PairEventKind,
  Player,
  RoomPairEvent,
} from "@/types/game";

interface TomodachiPairCutsceneProps {
  event: RoomPairEvent | null;
  playerA: Player | null;
  playerB: Player | null;
  theme: DifficultyLevel;
  onClose: () => void;
}

const SCENE_SCRIPTS: Record<
  PairEventKind,
  {
    badge: string;
    getLines: (a: string, b: string) => [string, string, string, string];
  }
> = {
  greet: {
    badge: "Saludo a solas",
    getLines: (a, b) => [
      `${a}: «¡Ey ${b}! Menos mal que has llegado, esto estaba muy tranquilo.»`,
      `${b}: «Con las caras que veo en la sala, hoy sale salseo seguro…»`,
      `${a}: «Prométeme que no me vas a votar en la primera ronda, ¿eh?»`,
      `${b}: «Jajaja… no prometo nada, ¡que gane el menos pringado!»`,
    ],
  },
  kiss: {
    badge: "Momento Tomodachi",
    getLines: (a, b) => [
      `${a} mira a los lados para comprobar que nadie presta atención…`,
      `${a} se acerca despacito a ${b} con la cara colorada…`,
      `¡Muac! Un besito furtivo en la mejilla en mitad de la fiesta.`,
      `${b} se queda completamente rojo/a disimulando ante el resto de la sala.`,
    ],
  },
  exes: {
    badge: "Terapia de exs",
    getLines: (a, b) => [
      `${a}: «Oye, tengo que contarte una cosa antes de que empiece la partida…»`,
      `${a}: «Mi ex me escribió 'hola perdido/a' ayer a las 3:40 de la madrugada.»`,
      `${b}: «¡¿PERO QUÉ DICES?! Ni se te ocurra contestar a ese mensaje.»`,
      `${a}: «Tarde… le reaccioné con un emoji sin querer mientras cotilleaba.»`,
    ],
  },
  secret: {
    badge: "Cuchicheo secreto",
    getLines: (a, b) => [
      `${a} llama a ${b} aparte para contarle un secreto al oído…`,
      `${a}: «Sé perfectamente a quién le va a caer la pantalla roja hoy…»`,
      `${b}: «¡No puede ser! Si sale esa pregunta nos vamos a reír toda la noche.»`,
      `Ambos disimulan como si estuvieran hablando del tiempo…`,
    ],
  },
  cards: {
    badge: "Duelo clandestino",
    getLines: (a, b) => [
      `${a} saca una baraja a escondidas y reta a ${b} a carta alta…`,
      `Los dos se miran fijamente intentando leer el farol del otro…`,
      `¡Zas! ${a} planta el As de corazones sobre la mesa.`,
      `${b} se lleva las manos a la cabeza: «¡Me debes una ronda!»`,
    ],
  },
};

function buildHeartMesh(): THREE.Mesh {
  const shape = new THREE.Shape();
  shape.moveTo(0, -0.08);
  shape.bezierCurveTo(0.12, 0.02, 0.16, 0.14, 0.07, 0.19);
  shape.bezierCurveTo(0.02, 0.21, 0, 0.16, 0, 0.13);
  shape.bezierCurveTo(0, 0.16, -0.02, 0.21, -0.07, 0.19);
  shape.bezierCurveTo(-0.16, 0.14, -0.12, 0.02, 0, -0.08);
  const geo = new THREE.ExtrudeGeometry(shape, {
    depth: 0.04,
    bevelEnabled: true,
    bevelSize: 0.012,
    bevelThickness: 0.012,
    bevelSegments: 2,
  });
  geo.center();
  return new THREE.Mesh(geo, toonMat("#FF4D79"));
}

export function TomodachiPairCutscene({
  event,
  playerA,
  playerB,
  theme,
  onClose,
}: TomodachiPairCutsceneProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const [beat, setBeat] = React.useState<0 | 1 | 2 | 3>(0);

  useEffect(() => {
    if (!event || !playerA || !playerB) return;
    setBeat(0);
    playJoinChime();

    const totalMs = Math.max(
      4000,
      event.durationMs - (Date.now() - event.startedAt)
    );
    const stepMs = Math.floor(totalMs / 4);

    const t1 = window.setTimeout(() => setBeat(1), stepMs);
    const t2 = window.setTimeout(() => setBeat(2), stepMs * 2);
    const t3 = window.setTimeout(() => setBeat(3), stepMs * 3);
    const endTimer = window.setTimeout(onClose, totalMs);

    return () => {
      window.clearTimeout(t1);
      window.clearTimeout(t2);
      window.clearTimeout(t3);
      window.clearTimeout(endTimer);
    };
  }, [event, playerA, playerB, onClose]);

  // Chatter in authentic Tomodachi Mii voice as each cutscene beat advances!
  useEffect(() => {
    if (!event || !playerA || !playerB) return;
    const speakerName = beat % 2 === 0 ? playerA.name : playerB.name;
    const mood =
      event.kind === "kiss"
        ? "shy"
        : event.kind === "exes"
          ? "shock"
          : "happy";
    playMiiSpeech(speakerName, mood);
  }, [beat, event, playerA, playerB]);

  // Dedicated intimate 2-Mii close-up Three.js stage!
  useEffect(() => {
    if (!event || !playerA || !playerB) return;
    const container = containerRef.current;
    if (!container) return;

    const w = container.clientWidth || 340;
    const h = container.clientHeight || 250;

    const scene = new THREE.Scene();
    scene.background = new THREE.Color(
      event.kind === "kiss" ? "#FFE4EC" : "#FFF2CE"
    );

    // Camera starts wider and zooms smoothly in on the two Miis alone!
    const camera = new THREE.PerspectiveCamera(34, w / h, 0.1, 30);
    camera.position.set(0, 1.55, 3.85);
    camera.lookAt(0, 1.18, 0);

    const renderer = new THREE.WebGLRenderer({
      antialias: true,
      powerPreference: "high-performance",
    });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.setSize(w, h);
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    container.innerHTML = "";
    container.appendChild(renderer.domElement);

    const hemi = new THREE.HemisphereLight(
      event.kind === "kiss" ? "#FFF0F5" : "#FFFDF6",
      "#E5B48C",
      1.22
    );
    scene.add(hemi);
    const key = new THREE.DirectionalLight("#FFFFFF", 0.95);
    key.position.set(2.2, 4.5, 4.2);
    scene.add(key);

    // Private cozy Tomodachi backdrop (just the 2 of them!)
    const floor = new THREE.Mesh(
      new THREE.PlaneGeometry(8, 6),
      new THREE.MeshLambertMaterial({ map: getWoodFloorTexture() })
    );
    floor.rotation.x = -Math.PI / 2;
    scene.add(floor);

    const wall = new THREE.Mesh(
      new THREE.PlaneGeometry(8, 4.5),
      new THREE.MeshLambertMaterial({ map: getWallpaperTexture(theme) })
    );
    wall.position.set(0, 2.25, -1.35);
    scene.add(wall);

    const baseboard = new THREE.Mesh(
      new THREE.BoxGeometry(8, 0.22, 0.08),
      new THREE.MeshLambertMaterial({ color: "#B84A39" })
    );
    baseboard.position.set(0, 0.11, -1.31);
    scene.add(baseboard);

    // High-res 1024 faces for crisp close-up expressions!
    const rigA: MiiRig = buildMii3D(playerA.avatar, {
      name: playerA.name,
      showNameplate: false,
      faceRes: 1024,
    });
    const rigB: MiiRig = buildMii3D(playerB.avatar, {
      name: playerB.name,
      showNameplate: false,
      faceRes: 1024,
    });

    rigA.applyBase("stand");
    rigB.applyBase("stand");
    rigA.root.position.set(-0.56, 0, 0);
    rigB.root.position.set(0.56, 0, 0);
    scene.add(rigA.root, rigB.root);

    // Floating 3D hearts for "kiss" cutscene
    const hearts: THREE.Mesh[] = [];
    for (let i = 0; i < 4; i++) {
      const heart = buildHeartMesh();
      heart.visible = false;
      scene.add(heart);
      hearts.push(heart);
    }

    const clock = new THREE.Clock();
    let rafId = 0;
    const targetCam = new THREE.Vector3();

    const animate = () => {
      rafId = window.requestAnimationFrame(animate);
      const t = clock.getElapsedTime();
      rigA.tick(t);
      rigB.tick(t);

      // Smooth Tomodachi camera zoom-in onto the pair over 16s!
      const zoomZ = event.kind === "kiss" || event.kind === "secret" ? 2.42 : 2.62;
      targetCam.set(Math.sin(t * 0.35) * 0.1, 1.28, zoomZ);
      camera.position.lerp(targetCam, 0.03);
      camera.lookAt(0, 1.08, 0);

      rigA.applyBase("stand");
      rigB.applyBase("stand");
      rigA.propCard.visible = false;
      rigB.propCard.visible = false;

      if (event.kind === "greet") {
        // Turn slightly toward camera & each other, wave enthusiastically & hop!
        rigA.root.position.set(-0.48, 0, 0);
        rigB.root.position.set(0.48, 0, 0);
        rigA.root.rotation.y = 0.52;
        rigB.root.rotation.y = -0.52;

        rigA.setFace({ expression: t > 1.8 ? "laugh" : "happy", blush: 0.2 });
        rigB.setFace({ expression: t > 1.8 ? "starry" : "happy", blush: 0.2 });

        const hopA = Math.max(0, Math.sin(t * 7)) * 0.11;
        const hopB = Math.max(0, Math.sin(t * 7 - 0.6)) * 0.11;
        rigA.hips.position.y = MII.STAND_HIP_Y + hopA;
        rigB.hips.position.y = MII.STAND_HIP_Y + hopB;

        // Right arm raised high waving from the elbow!
        rigA.rShoulder.rotation.set(-0.3, 0, 2.35 + Math.sin(t * 11) * 0.32);
        rigA.rElbow.rotation.z = Math.sin(t * 11) * 0.25;
        rigB.lShoulder.rotation.set(-0.3, 0, -2.35 - Math.sin(t * 11 + 1) * 0.32);
        rigB.lElbow.rotation.z = -Math.sin(t * 11 + 1) * 0.25;
      } else if (event.kind === "kiss") {
        // Unhurried 16s kiss scene: shy glance (0..4s) -> lean in (4..7.5s) -> kiss (7.5..10.5s) -> blushing afterglow (10.5..16s)
        const approach = THREE.MathUtils.clamp((t - 3.5) / 4.0, 0, 1);
        const kissHold = t >= 7.4 && t < 10.6;
        const afterGlow = t >= 10.6;

        rigA.root.position.set(-0.52 + approach * 0.22, 0, 0.03);
        rigB.root.position.set(0.32, 0, 0);
        rigA.root.rotation.y = 0.6 + approach * 0.45;
        rigB.root.rotation.y = -0.38;

        if (kissHold) {
          rigA.spine.rotation.x = 0.22;
          rigA.head.rotation.x = 0.12;
          rigA.setFace({ expression: "closed", blush: 0.6 });
          rigB.setFace({ expression: "surprised", blush: 0.8 });
        } else if (afterGlow) {
          rigA.root.position.x = -0.44;
          rigA.root.rotation.y = 0.55;
          rigA.setFace({ expression: "shy", blush: 0.65 });
          rigB.setFace({ expression: "shy", blush: 0.95 });
          rigB.hips.rotation.z = Math.sin(t * 4.5) * 0.07;
          rigB.head.rotation.z = Math.sin(t * 4.5) * 0.11;
          rigB.lShoulder.rotation.set(-1.3, 0, -0.35);
          rigB.rShoulder.rotation.set(-1.3, 0, 0.35);
          rigB.lElbow.rotation.x = -1.25;
          rigB.rElbow.rotation.x = -1.25;
        } else {
          rigA.setFace({ expression: "shy", blush: 0.35 });
          rigB.setFace({ expression: "happy", blush: 0.15 });
          rigA.head.rotation.y = Math.sin(t * 2) * 0.12;
        }

        hearts.forEach((hMesh, idx) => {
          const ht = ((t - 7.5 - idx * 0.55) % 4.2);
          if (t >= 7.5 && ht > 0) {
            hMesh.visible = true;
            hMesh.position.set(
              0.04 + Math.sin(ht * 2.5 + idx) * 0.18 + (idx - 1.5) * 0.14,
              1.38 + ht * 0.3,
              0.32
            );
            const s = Math.min(1, ht * 2.5) * Math.max(0, 1 - ht * 0.25);
            hMesh.scale.setScalar(s);
            hMesh.rotation.y = ht * 1.6;
          } else {
            hMesh.visible = false;
          }
        });
      } else if (event.kind === "exes") {
        rigA.root.position.set(-0.46, 0, 0);
        rigB.root.position.set(0.46, 0, 0);
        rigA.root.rotation.y = 0.72;
        rigB.root.rotation.y = -0.72;

        const wave = Math.sin(t * 6.5);
        rigA.setFace({ expression: t < 7.5 ? "sad" : "shock", blush: 0.25 });
        rigA.lShoulder.rotation.set(-0.9 + wave * 0.32, 0, -0.4);
        rigA.rShoulder.rotation.set(-0.9 - wave * 0.32, 0, 0.4);
        rigA.lElbow.rotation.x = -0.75;
        rigA.rElbow.rotation.x = -0.75;
        rigA.head.rotation.z = wave * 0.08;

        rigB.setFace({ expression: t > 6.5 ? "shock" : "surprised", blush: 0.3 });
        rigB.lShoulder.rotation.set(-1.35, 0, -0.25);
        rigB.rShoulder.rotation.set(-1.35, 0, 0.25);
        rigB.lElbow.rotation.x = -1.3;
        rigB.rElbow.rotation.x = -1.3;
        if (t > 7.0) {
          rigB.head.rotation.y = Math.sin(t * 8) * 0.2;
        }
      } else if (event.kind === "secret") {
        const whispering = t < 8.0;
        rigA.root.position.set(whispering ? -0.28 : -0.46, 0, 0.04);
        rigB.root.position.set(0.38, 0, 0);

        if (whispering) {
          rigA.root.rotation.y = 1.05;
          rigB.root.rotation.y = -0.25;
          rigA.spine.rotation.x = 0.16;
          rigA.setFace({ expression: "mischievous", blush: 0.2 });
          rigA.rShoulder.rotation.set(-1.45, 0, 0.2);
          rigA.rElbow.rotation.x = -1.25;
          rigB.setFace({ expression: t > 4.0 ? "shock" : "surprised", blush: 0.35 });
        } else {
          rigA.root.rotation.y = 0.58;
          rigB.root.rotation.y = -0.58;
          rigA.setFace({ expression: "laugh", blush: 0.35 });
          rigB.setFace({ expression: "laugh", blush: 0.4 });
          rigA.hips.position.y = MII.STAND_HIP_Y + Math.abs(Math.sin(t * 7.5)) * 0.06;
          rigB.hips.position.y = MII.STAND_HIP_Y + Math.abs(Math.sin(t * 7.5 + 1)) * 0.06;
        }
      } else {
        rigA.root.position.set(-0.46, 0, 0);
        rigB.root.position.set(0.46, 0, 0);
        rigA.root.rotation.y = 0.78;
        rigB.root.rotation.y = -0.78;
        rigA.propCard.visible = true;
        rigB.propCard.visible = true;

        if (t < 8.0) {
          rigA.setFace({ expression: "cool" });
          rigB.setFace({ expression: "mischievous" });
          rigA.rShoulder.rotation.set(-1.1 + Math.sin(t * 5) * 0.12, 0, 0.15);
          rigA.rElbow.rotation.x = -0.55;
          rigB.rShoulder.rotation.set(-1.1 - Math.sin(t * 5) * 0.12, 0, 0.15);
          rigB.rElbow.rotation.x = -0.55;
        } else {
          rigA.setFace({ expression: "starry", blush: 0.3 });
          rigA.hips.position.y = MII.STAND_HIP_Y + Math.abs(Math.sin(t * 7.5)) * 0.09;
          rigA.rShoulder.rotation.set(-0.3, 0, 2.35);
          rigA.lShoulder.rotation.set(-0.3, 0, -2.35);

          rigB.setFace({ panic: true, blush: 0.5 });
          rigB.lShoulder.rotation.set(-1.6, 0, -0.35);
          rigB.rShoulder.rotation.set(-1.6, 0, 0.35);
          rigB.lElbow.rotation.x = -1.2;
          rigB.rElbow.rotation.x = -1.2;
          rigB.head.rotation.z = Math.sin(t * 16) * 0.09;
        }
      }

      renderer.render(scene, camera);
    };
    animate();

    return () => {
      window.cancelAnimationFrame(rafId);
      rigA.dispose();
      rigB.dispose();
      hearts.forEach((hMesh) => hMesh.geometry.dispose());
      renderer.dispose();
    };
  }, [event, playerA, playerB, theme]);

  const script = event ? SCENE_SCRIPTS[event.kind] : null;
  const lines =
    script && playerA && playerB
      ? script.getLines(playerA.name, playerB.name)
      : ["", "", "", ""];

  return (
    <AnimatePresence>
      {event && playerA && playerB && script && (
        <motion.div
          key={event.id}
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.24 }}
          className="fixed inset-0 z-50 bg-[#241A10]/65 backdrop-blur-[3px] flex items-center justify-center p-4 select-none"
        >
          <motion.div
            initial={{ scale: 0.86, y: 24, opacity: 0 }}
            animate={{ scale: 1, y: 0, opacity: 1 }}
            exit={{ scale: 0.9, y: 16, opacity: 0 }}
            transition={{ type: "spring", stiffness: 300, damping: 22 }}
            className="w-full max-w-md bg-[#FFF8DF] rounded-[28px] border-[3.5px] border-[#E8B84A] shadow-[0_16px_44px_rgba(0,0,0,0.38)] overflow-hidden"
          >
            {/* Top Private Tomodachi Scene Strip */}
            <div className="bg-[#FFB703] px-4 py-2.5 flex items-center justify-between border-b-2 border-[#E09B00]">
              <div className="flex items-center gap-2">
                <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-[#31251A] text-[#FFE082] font-display font-bold text-[11px]">
                  <Lock className="w-3 h-3" />
                  Solo vosotros 2
                </span>
                <span className="font-display font-bold text-sm text-[#31251A]">
                  {script.badge}
                </span>
              </div>

              <button
                type="button"
                onClick={() => {
                  playPop();
                  onClose();
                }}
                aria-label="Cerrar escena"
                className="w-8 h-8 rounded-full bg-white border-2 border-[#D89D00] text-[#31251A] flex items-center justify-center cursor-pointer active:scale-90"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Close-up 2-Mii 3D Stage */}
            <div ref={containerRef} style={{ height: 248 }} className="w-full" />

            {/* 4-Beat Story Progress Dots */}
            <div className="p-4 bg-[#FFFDF4] border-t-2 border-[#EAD49E] space-y-2.5">
              <div className="flex items-center justify-center gap-1.5">
                {[0, 1, 2, 3].map((idx) => (
                  <span
                    key={idx}
                    className={[
                      "h-1.5 rounded-full transition-all",
                      idx === beat
                        ? "w-6 bg-[#FF7A00]"
                        : idx < beat
                          ? "w-2.5 bg-[#FFB703]"
                          : "w-2.5 bg-[#EAD49E]",
                    ].join(" ")}
                  />
                ))}
              </div>
              <motion.p
                key={beat}
                initial={{ opacity: 0, y: 6 }}
                animate={{ opacity: 1, y: 0 }}
                className="font-display font-bold text-base leading-snug text-[#31251A] text-center min-h-[48px] flex items-center justify-center"
              >
                {lines[beat]}
              </motion.p>
              <p className="text-center text-[11px] font-extrabold text-[#9A7A4C]">
                Los demás en la sala solo ven que estáis hablando en secreto…
              </p>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
