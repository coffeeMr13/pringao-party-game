"use client";

import React from "react";
import { AnimatePresence, motion } from "framer-motion";
import { Trophy, X } from "lucide-react";
import { TomodachiAvatar } from "@/components/TomodachiAvatar";
import { playPop } from "@/lib/sound";
import type { Player } from "@/types/game";

interface ScoreboardModalProps {
  open: boolean;
  players: Player[];
  roundNumber: number;
  onClose: () => void;
}

export function ScoreboardModal({
  open,
  players,
  roundNumber,
  onClose,
}: ScoreboardModalProps) {
  const sorted = [...players].sort(
    (a, b) => b.redScreenCount - a.redScreenCount || a.joinedAt - b.joinedAt
  );

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          onClick={onClose}
          className="fixed inset-0 z-50 bg-[#31251A]/55 backdrop-blur-[2px] flex items-end sm:items-center justify-center p-4"
        >
          <motion.div
            initial={{ y: 40, scale: 0.96, opacity: 0 }}
            animate={{ y: 0, scale: 1, opacity: 1 }}
            exit={{ y: 40, scale: 0.96, opacity: 0 }}
            transition={{ type: "spring", stiffness: 320, damping: 24 }}
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-md bg-[#FFF8DF] rounded-[28px] border-[3.5px] border-[#E8B84A] shadow-2xl overflow-hidden max-h-[82dvh] flex flex-col"
          >
            <div className="bg-[#FFB703] px-4 py-3 flex items-center justify-between border-b-2 border-[#E09B00]">
              <div className="flex items-center gap-2">
                <Trophy className="w-5 h-5 text-[#31251A]" />
                <div>
                  <h3 className="font-display font-bold text-lg text-[#31251A] leading-tight">
                    Ranking de Pringados
                  </h3>
                  <p className="text-[11px] font-extrabold text-[#6E4800]">
                    {roundNumber}{" "}
                    {roundNumber === 1 ? "ronda jugada" : "rondas jugadas"}
                  </p>
                </div>
              </div>

              <button
                type="button"
                onClick={() => {
                  playPop();
                  onClose();
                }}
                aria-label="Cerrar ranking"
                className="w-9 h-9 rounded-full bg-white border-2 border-[#D89D00] text-[#31251A] flex items-center justify-center cursor-pointer active:scale-95"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="overflow-y-auto p-4 space-y-2.5">
              {sorted.map((player, index) => {
                const isFirst = index === 0 && player.redScreenCount > 0;
                return (
                  <div
                    key={player.id}
                    className={[
                      "flex items-center justify-between gap-3 p-2.5 pr-4 rounded-[20px] border-2",
                      isFirst
                        ? "bg-[#FFE4E6] border-[#FB7185]"
                        : "bg-white border-[#E4CE97]",
                    ].join(" ")}
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      <span
                        className={[
                          "w-7 h-7 rounded-full font-display font-bold text-sm flex items-center justify-center shrink-0",
                          isFirst
                            ? "bg-[#E11D48] text-white"
                            : "bg-[#FFF4D2] border border-[#E4CE97] text-[#6E5338]",
                        ].join(" ")}
                      >
                        {index + 1}
                      </span>
                      <TomodachiAvatar avatar={player.avatar} size={46} />
                      <span className="font-display font-bold text-sm text-[#31251A] truncate">
                        {player.name}
                      </span>
                    </div>

                    <span
                      className={[
                        "px-3 py-1 rounded-full font-display font-bold text-xs shrink-0",
                        player.redScreenCount > 0
                          ? "bg-[#E11D48] text-white"
                          : "bg-[#25B865] text-white",
                      ].join(" ")}
                    >
                      {player.redScreenCount > 0
                        ? `🚨 ${player.redScreenCount}`
                        : "😇 0"}
                    </span>
                  </div>
                );
              })}
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
