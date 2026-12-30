"use client";

import React, { useEffect, useRef, useState } from "react";
import { motion } from "framer-motion";
import { CheckCircle2, Clock, FastForward, Lock } from "lucide-react";
import { TactileButton } from "@/components/TactileButton";
import { TomodachiAvatar } from "@/components/TomodachiAvatar";
import { DIFFICULTY_META } from "@/data/questions";
import { playPop, playVoteLock, unlockAudio, vibrateDevice } from "@/lib/sound";
import type { RoomState } from "@/types/game";

interface VotingScreenProps {
  room: RoomState;
  myPlayerId: string;
  onCastVote: (targetPlayerId: string) => void;
  onForceReveal: () => void;
}

export function VotingScreen({
  room,
  myPlayerId,
  onCastVote,
  onForceReveal,
}: VotingScreenProps) {
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [secondsLeft, setSecondsLeft] = useState<number | null>(
    room.settings.timerSeconds > 0 ? room.settings.timerSeconds : null
  );
  const timeoutTriggeredRef = useRef(false);

  const players = Object.values(room.players).sort(
    (a, b) => a.joinedAt - b.joinedAt
  );
  const totalPlayers = players.length;
  const votesCount = Object.keys(room.votes).filter((id) =>
    Boolean(room.players[id])
  ).length;
  const hasVoted = Boolean(room.votes[myPlayerId]);
  const myVotedTargetId = room.votes[myPlayerId] ?? null;
  const isHost = room.hostId === myPlayerId;
  const diffMeta = DIFFICULTY_META[room.settings.difficulty];

  useEffect(() => {
    setSelectedId(null);
    timeoutTriggeredRef.current = false;
  }, [room.roundNumber]);

  useEffect(() => {
    const limit = room.settings.timerSeconds;
    const startedAt = room.roundStartedAt;
    if (!limit || !startedAt) {
      setSecondsLeft(null);
      return;
    }

    const updateTick = () => {
      const elapsedSec = Math.floor((Date.now() - startedAt) / 1000);
      const remaining = Math.max(0, limit - elapsedSec);
      setSecondsLeft(remaining);

      if (remaining <= 0 && !timeoutTriggeredRef.current) {
        const overdueMs = Date.now() - (startedAt + limit * 1000);
        if (isHost || overdueMs >= 1800) {
          timeoutTriggeredRef.current = true;
          onForceReveal();
        }
      }
    };

    updateTick();
    const id = window.setInterval(updateTick, 250);
    return () => window.clearInterval(id);
  }, [room.settings.timerSeconds, room.roundStartedAt, isHost, onForceReveal]);

  const handleConfirmVote = () => {
    if (!selectedId || hasVoted) return;
    unlockAudio();
    playVoteLock();
    vibrateDevice(35);
    onCastVote(selectedId);
  };

  const selectedPlayer = selectedId ? room.players[selectedId] : null;
  const votedPlayer = myVotedTargetId ? room.players[myVotedTargetId] : null;
  const progressPct =
    totalPlayers > 0 ? Math.min(100, (votesCount / totalPlayers) * 100) : 0;
  const isUrgent = secondsLeft !== null && secondsLeft <= 5;

  return (
    <motion.div
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, scale: 0.96 }}
      transition={{ duration: 0.22 }}
      className="w-full max-w-md mx-auto flex flex-col gap-3.5 pb-6"
    >
      {/* Top Status Strip */}
      <div className="flex items-center justify-between gap-2 flex-wrap">
        <div className="flex items-center gap-1.5">
          <span className="px-3 py-1 rounded-full bg-[#31251A] text-white font-display font-bold text-xs">
            Ronda {room.roundNumber}
          </span>
          <span
            className={`px-2.5 py-1 rounded-full border-2 font-display font-bold text-xs ${diffMeta.badgeClass}`}
          >
            {diffMeta.emoji} {diffMeta.shortLabel}
          </span>
        </div>

        <div className="flex items-center gap-1.5">
          <span className="px-3 py-1 rounded-full bg-white border-2 border-[#E4CE97] font-display font-bold text-xs text-[#31251A]">
            {votesCount}/{totalPlayers} votos
          </span>

          {secondsLeft !== null && (
            <motion.span
              animate={isUrgent ? { scale: [1, 1.12, 1] } : {}}
              transition={{ duration: 0.55, repeat: isUrgent ? Infinity : 0 }}
              className={[
                "inline-flex items-center gap-1 px-2.5 py-1 rounded-full border-2 font-display font-bold text-xs",
                isUrgent
                  ? "bg-[#E11D48] border-[#9F1239] text-white"
                  : "bg-[#FFB703] border-[#D38D00] text-[#31251A]",
              ].join(" ")}
            >
              <Clock className="w-3.5 h-3.5" />
              {secondsLeft}s
            </motion.span>
          )}
        </div>
      </div>

      {/* Vote Progress Bar */}
      <div className="w-full h-3 bg-white rounded-full border-2 border-[#E4CE97] overflow-hidden">
        <motion.div
          className="h-full bg-[#FF7A00] rounded-full"
          initial={{ width: 0 }}
          animate={{ width: `${progressPct}%` }}
          transition={{ type: "spring", stiffness: 200, damping: 24 }}
        />
      </div>

      {/* Crisp Nintendo Question Plaque */}
      <motion.div
        key={room.currentQuestion?.id}
        initial={{ scale: 0.94, opacity: 0 }}
        animate={{ scale: 1, opacity: 1 }}
        transition={{ type: "spring", stiffness: 280, damping: 20 }}
        className="bg-white rounded-[26px] border-[3px] border-[#31251A] shadow-[0_6px_0_#31251A] p-5 text-center"
      >
        <p className="text-[11px] font-extrabold uppercase tracking-[0.14em] text-[#FF7A00] mb-1.5">
          Voto secreto · nadie sabrá a quién votas
        </p>
        <h2 className="font-display font-bold text-[22px] sm:text-2xl leading-snug text-[#31251A]">
          {room.currentQuestion?.text ?? "¿Quién es más probable...?"}
        </h2>
      </motion.div>

      {/* Responsive Avatar Voting Grid (2 cols up to 6 players, 3 cols for 7..15 players) */}
      <div
        className={
          players.length > 6 ? "grid grid-cols-3 gap-2.5" : "grid grid-cols-2 gap-3"
        }
      >
        {players.map((player) => {
          const isSelf = player.id === myPlayerId;
          const blockedSelf = isSelf && !room.settings.allowSelfVote;
          const isSelected = !hasVoted && selectedId === player.id;
          const isMySubmittedChoice = hasVoted && myVotedTargetId === player.id;
          const compact = players.length > 6;

          return (
            <motion.button
              key={player.id}
              type="button"
              disabled={blockedSelf || hasVoted}
              whileTap={!blockedSelf && !hasVoted ? { scale: 0.96 } : undefined}
              onClick={() => {
                if (blockedSelf || hasVoted) return;
                unlockAudio();
                playPop();
                setSelectedId(player.id);
              }}
              className={[
                "relative rounded-[22px] border-[3px] flex flex-col items-center justify-center text-center transition-all touch-manipulation",
                compact ? "p-2 min-h-[118px]" : "p-3 min-h-[146px]",
                isSelected
                  ? "bg-[#FF7A00] border-[#31251A] shadow-[0_5px_0_#31251A] -translate-y-0.5 cursor-pointer text-white"
                  : isMySubmittedChoice
                    ? "bg-[#25B865] border-[#158344] shadow-[0_4px_0_#158344] text-white"
                    : blockedSelf
                      ? "bg-[#F5EBD2]/75 border-[#DFCFA5] opacity-55 cursor-not-allowed text-[#7A6345]"
                      : hasVoted
                        ? "bg-white/75 border-[#E4CE97] opacity-70 text-[#31251A]"
                        : "bg-white border-[#E4CE97] shadow-[0_4px_0_#D8BE80] hover:border-[#FF7A00] cursor-pointer text-[#31251A]",
              ].join(" ")}
            >
              {isSelf && (
                <span
                  className={[
                    "absolute top-1.5 left-1.5 px-2 py-0.5 rounded-full font-display font-bold text-[10px]",
                    isSelected || isMySubmittedChoice
                      ? "bg-white/25 text-white"
                      : "bg-[#FFB703] text-[#31251A]",
                  ].join(" ")}
                >
                  Tú
                </span>
              )}

              {isSelected && (
                <span className="absolute -top-2.5 right-1.5 px-2 py-0.5 rounded-full bg-[#31251A] text-white font-display font-bold text-[10px]">
                  👉
                </span>
              )}

              {isMySubmittedChoice && (
                <span className="absolute -top-2.5 right-1.5 inline-flex items-center gap-0.5 px-2 py-0.5 rounded-full bg-[#31251A] text-white font-display font-bold text-[10px]">
                  <CheckCircle2 className="w-3 h-3" />
                </span>
              )}

              <TomodachiAvatar
                avatar={player.avatar}
                size={compact ? 64 : 82}
                animateIdle={isSelected}
              />

              <p
                className={[
                  "mt-1 font-display font-bold truncate w-full",
                  compact ? "text-xs" : "text-base",
                ].join(" ")}
              >
                {player.name}
              </p>

              {blockedSelf && !compact && (
                <span className="text-[10px] font-extrabold opacity-80">
                  Autovoto bloqueado
                </span>
              )}
            </motion.button>
          );
        })}
      </div>

      {/* Bottom Sticky Confirmation */}
      <div className="pt-1 space-y-2.5">
        {hasVoted ? (
          <motion.div
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            className="bg-[#25B865] border-[3px] border-[#158344] rounded-[22px] p-3.5 text-center text-white"
          >
            <div className="inline-flex items-center gap-1.5 font-display font-bold text-base">
              <Lock className="w-4 h-4" />
              ¡Voto secreto enviado!
            </div>
            <p className="text-xs font-bold text-white/90">
              Votaste por {votedPlayer?.name ?? "tu elegido"}. Esperando (
              {votesCount}/{totalPlayers})...
            </p>
          </motion.div>
        ) : (
          <TactileButton
            variant="orange"
            size="xl"
            fullWidth
            disabled={!selectedId}
            onClick={handleConfirmVote}
          >
            <Lock className="w-5 h-5" />
            {selectedPlayer
              ? `Votar por ${selectedPlayer.name}`
              : "Toca un Mii para votar"}
          </TactileButton>
        )}

        {isHost && votesCount > 0 && votesCount < totalPlayers && (
          <button
            type="button"
            onClick={() => {
              playPop();
              onForceReveal();
            }}
            className="w-full py-2.5 rounded-full bg-white/90 border-2 border-[#E4CE97] text-[#6E5338] font-display font-bold text-xs inline-flex items-center justify-center gap-1.5 cursor-pointer touch-manipulation"
          >
            <FastForward className="w-3.5 h-3.5" />
            Revelar ya con {votesCount}/{totalPlayers} votos
          </button>
        )}
      </div>
    </motion.div>
  );
}
