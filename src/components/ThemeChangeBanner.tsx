"use client";

import React, { useEffect } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { DIFFICULTY_META } from "@/data/questions";
import { playThemeChangeSound, vibrateDevice } from "@/lib/sound";
import type { DifficultyLevel } from "@/types/game";

interface ThemeChangeBannerProps {
  activeLevel: DifficultyLevel | null;
  onDismiss: () => void;
}

const PARTICLES: Record<DifficultyLevel, string[]> = {
  normal: ["😇", "✨", "⭐", "🎉", "☀️", "😊"],
  picante: ["🌶️", "🔥", "💋", "🌶️", "🔥", "😳"],
  caotico: ["🌪️", "⚡", "💥", "🤯", "🌀", "🔥"],
};

export function ThemeChangeBanner({
  activeLevel,
  onDismiss,
}: ThemeChangeBannerProps) {
  useEffect(() => {
    if (!activeLevel) return;
    playThemeChangeSound(activeLevel);
    vibrateDevice(
      activeLevel === "normal"
        ? 50
        : activeLevel === "picante"
          ? [120, 60, 180]
          : [90, 50, 90, 50, 220]
    );

    const timer = window.setTimeout(onDismiss, 2300);
    return () => window.clearTimeout(timer);
  }, [activeLevel, onDismiss]);

  const meta = activeLevel ? DIFFICULTY_META[activeLevel] : null;

  const bgClass: Record<DifficultyLevel, string> = {
    normal: "from-[#FF9F1C] via-[#FF7A00] to-[#FFB703]",
    picante: "from-[#9F1239] via-[#E11D48] to-[#F97316]",
    caotico: "from-[#4C1D95] via-[#7C3AED] to-[#DB2777]",
  };

  return (
    <AnimatePresence>
      {activeLevel && meta && (
        <motion.div
          key={activeLevel}
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.2 }}
          onClick={onDismiss}
          className="fixed inset-0 z-50 flex items-center justify-center px-6 bg-black/45 backdrop-blur-[2px] cursor-pointer select-none overflow-hidden"
        >
          {/* Floating theme emojis bursting across mobile screen */}
          {PARTICLES[activeLevel].map((emoji, idx) => (
            <motion.span
              key={`${emoji}-${idx}`}
              initial={{
                y: 120,
                x: (idx - 2.5) * 58,
                opacity: 0,
                scale: 0.5,
                rotate: -25,
              }}
              animate={{
                y: [-40, -180 - idx * 24],
                opacity: [0, 1, 0],
                scale: [0.6, 1.4, 0.9],
                rotate: [0, idx % 2 === 0 ? 25 : -25],
              }}
              transition={{ duration: 1.7, delay: idx * 0.08, ease: "easeOut" }}
              className="absolute text-4xl pointer-events-none"
            >
              {emoji}
            </motion.span>
          ))}

          {/* Punchy Nintendo-style Banner Card */}
          <motion.div
            initial={{ scale: 0.55, y: 40, rotate: -5 }}
            animate={{
              scale: [0.55, 1.07, 1],
              y: 0,
              rotate: activeLevel === "caotico" ? [-5, 4, -2, 0] : [0],
            }}
            exit={{ scale: 0.85, opacity: 0, y: -20 }}
            transition={{ type: "spring", stiffness: 320, damping: 16 }}
            className={`relative w-full max-w-sm rounded-[30px] border-[4px] border-white shadow-[0_14px_40px_rgba(0,0,0,0.35)] bg-gradient-to-br ${bgClass[activeLevel]} p-6 text-center text-white`}
          >
            <div className="inline-block px-3.5 py-1 rounded-full bg-black/25 text-[11px] font-extrabold uppercase tracking-[0.16em] mb-2">
              CAMBIO DE TEMA EN LA SALA
            </div>

            <motion.div
              animate={{ scale: [1, 1.2, 1], rotate: [0, -10, 10, 0] }}
              transition={{ duration: 0.7, repeat: 2 }}
              className="text-6xl my-2"
            >
              {meta.emoji}
            </motion.div>

            <h2 className="font-display font-bold text-3xl leading-none drop-shadow-[0_4px_0_rgba(0,0,0,0.28)]">
              {meta.bannerHeadline}
            </h2>
            <p className="mt-2 font-bold text-sm text-white/95">
              {meta.bannerSub}
            </p>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
