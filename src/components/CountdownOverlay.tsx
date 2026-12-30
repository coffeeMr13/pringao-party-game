"use client";

import React, { useEffect, useRef, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { playCountdownTick, vibrateDevice } from "@/lib/sound";

interface CountdownOverlayProps {
  countdownStartedAt: number | null;
  isHost: boolean;
  onFinish: () => void;
}

export function CountdownOverlay({
  countdownStartedAt,
  isHost,
  onFinish,
}: CountdownOverlayProps) {
  const [step, setStep] = useState<3 | 2 | 1>(3);
  const lastPlayedRef = useRef<number | null>(null);
  const finishedRef = useRef(false);

  useEffect(() => {
    const start = countdownStartedAt ?? Date.now();
    finishedRef.current = false;
    lastPlayedRef.current = null;

    const tick = () => {
      const elapsed = Date.now() - start;
      let nextStep: 3 | 2 | 1 = 3;
      if (elapsed >= 1750) nextStep = 1;
      else if (elapsed >= 880) nextStep = 2;

      setStep(nextStep);

      if (lastPlayedRef.current !== nextStep) {
        lastPlayedRef.current = nextStep;
        playCountdownTick(nextStep);
        vibrateDevice(nextStep === 1 ? 85 : 45);
      }

      const targetMs = isHost ? 2650 : 3400;
      if (elapsed >= targetMs && !finishedRef.current) {
        finishedRef.current = true;
        onFinish();
      }
    };

    tick();
    const id = window.setInterval(tick, 100);
    return () => window.clearInterval(id);
  }, [countdownStartedAt, isHost, onFinish]);

  const labels: Record<3 | 2 | 1, string> = {
    3: "Redoble de tambores...",
    2: "¿Quién será...?",
    1: "¡MIRA TU PANTALLA!",
  };

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      className="fixed inset-0 z-50 flex flex-col items-center justify-center px-6 bg-[#31251A] text-white overflow-hidden select-none"
    >
      {/* Pulsing orange-crimson Tomodachi spotlight */}
      <motion.div
        animate={{ scale: [0.9, 1.25, 0.9], opacity: [0.24, 0.48, 0.24] }}
        transition={{ duration: 0.9, repeat: Infinity, ease: "easeInOut" }}
        className="absolute w-80 h-80 rounded-full bg-[#FF7A00] blur-3xl pointer-events-none"
      />

      <p className="relative z-10 font-display font-bold text-lg sm:text-xl tracking-wide text-[#FDE68A] uppercase mb-6 text-center">
        {labels[step]}
      </p>

      <div className="relative z-10 h-48 flex items-center justify-center">
        <AnimatePresence mode="wait">
          <motion.div
            key={step}
            initial={{ scale: 2.3, opacity: 0, rotate: -10 }}
            animate={{ scale: 1, opacity: 1, rotate: 0 }}
            exit={{ scale: 0.55, opacity: 0, rotate: 8 }}
            transition={{ type: "spring", stiffness: 320, damping: 16 }}
            className="font-display font-bold text-[152px] leading-none text-white drop-shadow-[0_12px_0_rgba(0,0,0,0.3)]"
          >
            {step}
          </motion.div>
        </AnimatePresence>
      </div>

      <p className="relative z-10 mt-6 text-sm font-bold text-white/80">
        Todos los votos están cerrados 🤫
      </p>
    </motion.div>
  );
}
