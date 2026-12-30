"use client";

import React, { useMemo, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { ArrowRight, KeyRound, Plus } from "lucide-react";
import { TactileButton } from "@/components/TactileButton";
import { TomodachiRoom3D } from "@/components/three/TomodachiRoom3D";
import { DEMO_BOTS } from "@/lib/avatarPresets";
import { normalizeCode } from "@/lib/roomLogic";
import { playPop, unlockAudio } from "@/lib/sound";
import type { Player } from "@/types/game";

interface LandingScreenProps {
  initialJoinCode?: string;
  joinError: string | null;
  isCheckingCode: boolean;
  onStartCreate: () => void;
  onValidateJoinCode: (code: string) => void;
  onClearJoinError: () => void;
}

export function LandingScreen({
  initialJoinCode = "",
  joinError,
  isCheckingCode,
  onStartCreate,
  onValidateJoinCode,
  onClearJoinError,
}: LandingScreenProps) {
  const [showJoinBox, setShowJoinBox] = useState(Boolean(initialJoinCode));
  const [codeInput, setCodeInput] = useState(normalizeCode(initialJoinCode));

  const showcasePlayers: Player[] = useMemo(
    () =>
      DEMO_BOTS.slice(0, 4).map((b, i) => ({
        id: `showcase_${i}`,
        name: b.name,
        avatar: b.avatar,
        isHost: i === 0,
        isBot: true,
        joinedAt: i,
        redScreenCount: 0,
      })),
    []
  );

  const handleJoinSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    unlockAudio();
    const cleaned = normalizeCode(codeInput);
    if (cleaned.length !== 4) return;
    onValidateJoinCode(cleaned);
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -10 }}
      transition={{ duration: 0.22 }}
      className="w-full max-w-md mx-auto flex flex-col items-center gap-4 py-1"
    >
      {/* Classic Nintendo Cartridge-Style Title Sign */}
      <div className="text-center">
        <div className="inline-block bg-[#FF7A00] border-[3.5px] border-[#31251A] shadow-[0_6px_0_#31251A] rounded-[24px] px-7 py-2.5 -rotate-1">
          <h1 className="font-display font-bold text-4xl sm:text-[46px] leading-none tracking-tight text-white drop-shadow-[0_3px_0_#9E4500]">
            ¡PRINGAO!
          </h1>
        </div>
        <p className="mt-2.5 font-display font-bold text-sm text-[#6E5338]">
          ¿Quién es más probable? · Sala 3D con amigos
        </p>
      </div>

      {/* Live 3D Tomodachi Corner Room right on the Title Screen! */}
      <TomodachiRoom3D
        players={showcasePlayers}
        theme="normal"
        mode="showcase"
        height={245}
      />

      {/* Clean Nintendo Switch Pill Controls (Zero AI SaaS Card Clutter) */}
      <div className="w-full space-y-2.5 pt-1">
        <TactileButton
          variant="orange"
          size="xl"
          fullWidth
          onClick={onStartCreate}
        >
          <Plus className="w-6 h-6 stroke-[3]" />
          Crear Sala
        </TactileButton>

        <TactileButton
          variant="cream"
          size="xl"
          fullWidth
          onClick={() => {
            playPop();
            onClearJoinError();
            setShowJoinBox((prev) => !prev);
          }}
        >
          <KeyRound className="w-5 h-5 text-[#FF7A00]" />
          Unirse a Sala
        </TactileButton>

        {/* Expandable 4-Character Code Panel */}
        <AnimatePresence initial={false}>
          {showJoinBox && (
            <motion.form
              onSubmit={handleJoinSubmit}
              initial={{ opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: "auto" }}
              exit={{ opacity: 0, height: 0 }}
              transition={{ duration: 0.2 }}
              className="overflow-hidden"
            >
              <div className="mt-2 bg-[#FFFDF4] rounded-[24px] border-[3px] border-[#E8C97E] shadow-[0_5px_0_#D8B35C] p-4 space-y-3">
                <label
                  htmlFor="room-code-input"
                  className="block text-center font-display font-bold text-sm text-[#6E5338]"
                >
                  Código de la sala (4 letras/números)
                </label>

                <input
                  id="room-code-input"
                  type="text"
                  inputMode="text"
                  autoCapitalize="characters"
                  autoCorrect="off"
                  autoComplete="off"
                  spellCheck={false}
                  maxLength={4}
                  value={codeInput}
                  onChange={(e) => {
                    onClearJoinError();
                    setCodeInput(normalizeCode(e.target.value));
                  }}
                  placeholder="ABCD"
                  className="w-full text-center font-display font-bold text-[30px] tracking-[0.42em] pl-[0.42em] uppercase text-[#31251A] placeholder:text-[#D5C39C] bg-[#FFF4D2] border-[3px] border-[#E8B84A] focus:border-[#FF7A00] rounded-[18px] py-3 outline-none transition-colors"
                />

                {joinError && (
                  <p className="text-center text-sm font-bold text-[#B91C1C] bg-[#FFE4E6] border-2 border-[#FCA5A5] rounded-xl py-2 px-3">
                    {joinError}
                  </p>
                )}

                <TactileButton
                  type="submit"
                  variant="green"
                  size="lg"
                  fullWidth
                  disabled={codeInput.length !== 4 || isCheckingCode}
                >
                  {isCheckingCode ? "Buscando..." : "Entrar a la Sala"}
                  <ArrowRight className="w-5 h-5" />
                </TactileButton>
              </div>
            </motion.form>
          )}
        </AnimatePresence>
      </div>
    </motion.div>
  );
}
