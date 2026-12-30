"use client";

import React, { useEffect, useState } from "react";
import { motion } from "framer-motion";
import {
  AlertTriangle,
  ArrowRight,
  Clapperboard,
  Home,
  Trophy,
} from "lucide-react";
import { TactileButton } from "@/components/TactileButton";
import { MiiPreview3D } from "@/components/three/MiiPreview3D";
import { TomodachiRoom3D } from "@/components/three/TomodachiRoom3D";
import {
  playMiiSpeech,
  playPop,
  playRedScreenSiren,
  playSafeFanfare,
  vibrateDevice,
} from "@/lib/sound";
import type { RoomState } from "@/types/game";

interface RevealScreenProps {
  room: RoomState;
  myPlayerId: string;
  onNextQuestion: () => void;
  onReturnToLobby: () => void;
  onOpenScoreboard: () => void;
}

export function RevealScreen({
  room,
  myPlayerId,
  onNextQuestion,
  onReturnToLobby,
  onOpenScoreboard,
}: RevealScreenProps) {
  const reveal = room.reveal;
  const isHost = room.hostId === myPlayerId;
  const hostName = room.players[room.hostId]?.name ?? "el anfitrión";

  const [localReactionStyle, setLocalReactionStyle] = useState<0 | 1 | 2>(
    reveal?.reactionStyle ?? 0
  );

  useEffect(() => {
    setLocalReactionStyle(reveal?.reactionStyle ?? 0);
  }, [room.roundNumber, reveal?.reactionStyle]);

  const playersList = Object.values(room.players).sort(
    (a, b) => a.joinedAt - b.joinedAt
  );
  const winnerIds = reveal?.winnerIds ?? [];
  const winners = winnerIds
    .map((id) => room.players[id])
    .filter((p): p is NonNullable<typeof p> => Boolean(p));

  const isMeMostVoted = winnerIds.includes(myPlayerId);
  const isTie = winners.length > 1;
  const maxVotes = reveal?.maxVotes ?? 0;

  useEffect(() => {
    if (!reveal || reveal.noVotes) {
      playSafeFanfare();
      return;
    }

    if (isMeMostVoted) {
      vibrateDevice([260, 100, 260, 100, 420]);
      playRedScreenSiren();
      playMiiSpeech(room.players[myPlayerId]?.name ?? "pringao", "panic");
    } else {
      vibrateDevice(65);
      playSafeFanfare();
    }
  }, [room.roundNumber, isMeMostVoted, reveal]);

  const tallyRows = Object.entries(reveal?.tallies ?? {})
    .map(([playerId, count]) => ({
      player: room.players[playerId],
      count,
    }))
    .filter((entry) => Boolean(entry.player) && entry.count > 0)
    .sort((a, b) => b.count - a.count);

  const voteWord = maxVotes === 1 ? "voto" : "votos";

  // =========================================================================
  // 1. FULL-SCREEN COMPLETELY RED CLIMAX FOR THE MOST VOTED PLAYER (OR TIED!)
  // =========================================================================
  if (isMeMostVoted && !reveal?.noVotes) {
    const myPlayer = room.players[myPlayerId];
    const otherTiedWinners = winners.filter((w) => w.id !== myPlayerId);

    return (
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        className="fixed inset-0 z-40 overflow-y-auto bg-[#DC2626] text-white flex flex-col justify-between"
      >
        {/* Pulsing crimson alarm glow */}
        <motion.div
          animate={{ opacity: [0.22, 0.78, 0.22] }}
          transition={{ duration: 0.7, repeat: Infinity, ease: "easeInOut" }}
          className="fixed inset-0 pointer-events-none bg-[radial-gradient(circle_at_center,#FF3B30_0%,#7F1D1D_100%)]"
        />

        {/* Top Hazard Stripes */}
        <div
          className="relative z-10 h-4 w-full shrink-0 opacity-90"
          style={{
            backgroundImage:
              "repeating-linear-gradient(-45deg, #FFB703 0px, #FFB703 14px, #991B1B 14px, #991B1B 28px)",
          }}
        />

        <div className="relative z-10 w-full max-w-md mx-auto flex-1 flex flex-col items-center justify-center px-5 py-5 text-center gap-3.5">
          <motion.div
            animate={{ scale: [1, 1.08, 1] }}
            transition={{ duration: 0.65, repeat: Infinity }}
            className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-black/30 border-2 border-[#FCA5A5] font-display font-bold text-xs tracking-[0.15em] uppercase text-[#FEF08A]"
          >
            <AlertTriangle className="w-4 h-4" />
            {isTie ? "¡EMPATE ROJO!" : "¡ALARMA DE PRINGADO!"}
          </motion.div>

          <motion.div
            initial={{ scale: 0.55, rotate: -5 }}
            animate={{ scale: 1, rotate: 0 }}
            transition={{ type: "spring", stiffness: 320, damping: 14 }}
            className="space-y-1"
          >
            <h1 className="font-display font-bold text-5xl sm:text-[54px] leading-none tracking-tight text-white drop-shadow-[0_6px_0_rgba(127,29,29,0.95)]">
              ¡PRINGADO/A!
            </h1>
            <p className="font-display font-bold text-lg text-[#FEE2E2]">
              {isTie
                ? "¡EMPATE! Eres de los más votados"
                : "Eres el/la más votado/a"}
            </p>
          </motion.div>

          {/* 3D Mii Turning Crimson Red & Panicking! */}
          <div className="w-48 h-48 rounded-full bg-white/15 border-4 border-white/40 shadow-[0_0_50px_rgba(254,202,202,0.45)] overflow-hidden flex items-center justify-center">
            {myPlayer && (
              <MiiPreview3D
                avatar={myPlayer.avatar}
                height={192}
                interactive={false}
                panicBlush
              />
            )}
          </div>

          {/* Anonymous Vote Count */}
          <div className="inline-flex items-center gap-2 px-6 py-2 rounded-full bg-white text-[#B91C1C] font-display font-bold text-2xl shadow-[0_6px_0_#7F1D1D]">
            🚨 {maxVotes} {voteWord} recibidos
          </div>

          {isTie && otherTiedWinners.length > 0 && (
            <p className="text-xs font-extrabold text-[#FEF08A] bg-black/25 px-4 py-1.5 rounded-full">
              Empate con: {otherTiedWinners.map((p) => p.name).join(", ")}
            </p>
          )}

          {/* Question Recap */}
          <div className="w-full bg-black/25 backdrop-blur-xs border-2 border-white/25 rounded-[22px] p-3.5">
            <p className="font-display font-bold text-sm leading-snug text-white">
              «{room.currentQuestion?.text}»
            </p>
          </div>

          <div className="w-full pt-1 space-y-2">
            {isHost ? (
              <>
                <TactileButton
                  variant="amber"
                  size="xl"
                  fullWidth
                  onClick={onNextQuestion}
                >
                  Siguiente Pregunta
                  <ArrowRight className="w-5 h-5" />
                </TactileButton>
                <div className="grid grid-cols-2 gap-2">
                  <TactileButton
                    variant="cream"
                    size="sm"
                    fullWidth
                    onClick={onOpenScoreboard}
                  >
                    <Trophy className="w-4 h-4 text-[#D97706]" />
                    Ranking
                  </TactileButton>
                  <TactileButton
                    variant="cream"
                    size="sm"
                    fullWidth
                    onClick={onReturnToLobby}
                  >
                    <Home className="w-4 h-4 text-[#FF7A00]" />
                    Sala 3D
                  </TactileButton>
                </div>
              </>
            ) : (
              <div className="space-y-2">
                <p className="text-xs font-extrabold text-[#FEE2E2]">
                  ¡Enseña tu pantalla roja! Esperando a {hostName}...
                </p>
                <button
                  type="button"
                  onClick={() => {
                    playPop();
                    onOpenScoreboard();
                  }}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-white/20 border border-white/40 text-white font-bold text-xs cursor-pointer"
                >
                  <Trophy className="w-3.5 h-3.5" />
                  Ver Ranking
                </button>
              </div>
            )}
          </div>
        </div>

        {/* Bottom Hazard Stripes */}
        <div
          className="relative z-10 h-4 w-full shrink-0 opacity-90"
          style={{
            backgroundImage:
              "repeating-linear-gradient(-45deg, #FFB703 0px, #FFB703 14px, #991B1B 14px, #991B1B 28px)",
          }}
        />
      </motion.div>
    );
  }

  // =========================================================================
  // 2. 3D MII ROOM REACTION SCENE FOR EVERYONE ELSE (WATCHING THE PRINGADO!)
  // =========================================================================
  return (
    <motion.div
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      className="w-full max-w-md mx-auto flex flex-col gap-3.5 pb-6"
    >
      {/* Header */}
      <div className="text-center space-y-1">
        <span className="inline-block px-3.5 py-1 rounded-full bg-[#25B865] text-white font-display font-bold text-xs">
          {reveal?.noVotes
            ? "TIEMPO AGOTADO"
            : "¡TE HAS LIBRADO ESTA RONDA! 😮‍💨"}
        </span>
        <h2 className="font-display font-bold text-2xl sm:text-3xl text-[#31251A] leading-tight">
          {reveal?.noVotes
            ? "Nadie votó a tiempo"
            : isTie
              ? `¡EMPATE! ${winners.map((w) => w.name).join(" y ")}`
              : `¡${winners[0]?.name ?? ""} es el PRINGADO!`}
        </h2>
      </div>

      {/* LIVE 3D ROOM REVEAL: All Miis stare & point while Pringado turns bright red! */}
      {!reveal?.noVotes && winners.length > 0 && (
        <div className="space-y-2">
          <TomodachiRoom3D
            players={playersList}
            theme={room.settings.difficulty}
            mode="reveal"
            winnerIds={winnerIds}
            reactionStyle={localReactionStyle}
            height={285}
          />

          <div className="flex items-center justify-between gap-2 px-1">
            <span className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-[#E11D48] text-white font-display font-bold text-xs">
              🚨 {maxVotes} {voteWord} {isTie ? "cada uno" : ""}
            </span>

            <button
              type="button"
              onClick={() => {
                playPop();
                setLocalReactionStyle(
                  (prev) => ((prev + 1) % 3) as 0 | 1 | 2
                );
              }}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-white border-2 border-[#E4CE97] text-[#31251A] font-display font-bold text-xs active:scale-95 cursor-pointer touch-manipulation"
            >
              <Clapperboard className="w-3.5 h-3.5 text-[#FF7A00]" />
              Cambiar reacción 3D
            </button>
          </div>
        </div>
      )}

      {/* Question Recap + Anonymous Tally */}
      <div className="bg-[#FFFDF4] rounded-[24px] border-[3px] border-[#E8C97E] p-4 space-y-3">
        <p className="text-center font-display font-bold text-sm text-[#6E5338] leading-snug">
          «{room.currentQuestion?.text}»
        </p>

        {tallyRows.length > 0 && (
          <div className="space-y-2 pt-2 border-t-2 border-dashed border-[#EAD7A7]">
            {tallyRows.map(({ player, count }) => {
              const pct =
                reveal && reveal.totalVotes > 0
                  ? Math.round((count / reveal.totalVotes) * 100)
                  : 0;
              const isTop = winnerIds.includes(player.id);
              return (
                <div key={player.id} className="space-y-1">
                  <div className="flex items-center justify-between text-xs font-extrabold">
                    <span
                      className={isTop ? "text-[#BE123C]" : "text-[#4A3826]"}
                    >
                      {isTop ? "🍅 " : ""}
                      {player.name}
                    </span>
                    <span
                      className={isTop ? "text-[#E11D48]" : "text-[#8A6D43]"}
                    >
                      {count} {count === 1 ? "voto" : "votos"} ({pct}%)
                    </span>
                  </div>
                  <div className="w-full h-2.5 rounded-full bg-[#F5E8C4] overflow-hidden">
                    <motion.div
                      initial={{ width: 0 }}
                      animate={{ width: `${pct}%` }}
                      transition={{ duration: 0.45, ease: "easeOut" }}
                      className={[
                        "h-full rounded-full",
                        isTop ? "bg-[#E11D48]" : "bg-[#FF8A00]",
                      ].join(" ")}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Host Next Question Controls */}
      {isHost ? (
        <div className="space-y-2.5">
          <TactileButton
            variant="green"
            size="xl"
            fullWidth
            onClick={onNextQuestion}
          >
            Siguiente Pregunta
            <ArrowRight className="w-5 h-5" />
          </TactileButton>

          <div className="grid grid-cols-2 gap-2.5">
            <TactileButton
              variant="cream"
              size="md"
              fullWidth
              onClick={onOpenScoreboard}
            >
              <Trophy className="w-4 h-4 text-[#D97706]" />
              Ranking
            </TactileButton>
            <TactileButton
              variant="cream"
              size="md"
              fullWidth
              onClick={onReturnToLobby}
            >
              <Home className="w-4 h-4 text-[#FF7A00]" />
              Sala 3D
            </TactileButton>
          </div>
        </div>
      ) : (
        <div className="bg-[#FFFDF4] rounded-[22px] border-2 border-[#E4CE97] p-3.5 text-center space-y-2">
          <p className="font-display font-bold text-sm text-[#4A3826]">
            Esperando a que{" "}
            <span className="text-[#FF7A00]">{hostName}</span> pase a la
            siguiente pregunta...
          </p>
          <TactileButton variant="cream" size="sm" onClick={onOpenScoreboard}>
            <Trophy className="w-4 h-4 text-[#D97706]" />
            Ver Ranking
          </TactileButton>
        </div>
      )}
    </motion.div>
  );
}
