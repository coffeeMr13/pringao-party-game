"use client";

import React, { useState } from "react";
import { motion } from "framer-motion";
import {
  Bot,
  Check,
  Copy,
  ListChecks,
  LogOut,
  Play,
  Settings,
  Share2,
  Trophy,
} from "lucide-react";
import { TactileButton } from "@/components/TactileButton";
import { TomodachiRoom3D } from "@/components/three/TomodachiRoom3D";
import { DIFFICULTY_META } from "@/data/questions";
import { playPop, unlockAudio } from "@/lib/sound";
import {
  MAX_PLAYERS,
  type DifficultyLevel,
  type RoomSettings,
  type RoomState,
} from "@/types/game";

interface LobbyScreenProps {
  room: RoomState;
  myPlayerId: string;
  isLiveMode: boolean;
  onUpdateSettings: (patch: Partial<RoomSettings>) => void;
  onStartGame: () => void;
  onAddBot: () => void;
  onTapPlayer: (targetPlayerId: string) => void;
  onLeaveRoom: () => void;
  onOpenSettings: (tab: "rules" | "questions") => void;
  onOpenScoreboard: () => void;
}

const DIFFICULTIES: DifficultyLevel[] = ["normal", "picante", "caotico"];

export function LobbyScreen({
  room,
  myPlayerId,
  isLiveMode,
  onUpdateSettings,
  onStartGame,
  onAddBot,
  onTapPlayer,
  onLeaveRoom,
  onOpenSettings,
  onOpenScoreboard,
}: LobbyScreenProps) {
  const [copied, setCopied] = useState(false);

  const players = Object.values(room.players).sort(
    (a, b) => a.joinedAt - b.joinedAt
  );
  const isHost = room.hostId === myPlayerId;
  const hostPlayer = room.players[room.hostId];
  const canStart = players.length >= 2;
  const currentDiff = DIFFICULTY_META[room.settings.difficulty];

  const handleCopyCode = async () => {
    unlockAudio();
    playPop();
    try {
      await navigator.clipboard.writeText(room.code);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1800);
    } catch {
      // Ignore clipboard failures
    }
  };

  const handleShareLink = async () => {
    unlockAudio();
    playPop();
    const url = `${window.location.origin}/?room=${room.code}`;
    if (navigator.share) {
      try {
        await navigator.share({
          title: "¡PRINGAO! — Únete a la sala 3D",
          text: `¡Entra a mi sala de ¡PRINGAO! con el código ${room.code}!`,
          url,
        });
        return;
      } catch {
        // Fallback to copy
      }
    }
    try {
      await navigator.clipboard.writeText(url);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1800);
    } catch {
      // Ignore
    }
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -10 }}
      transition={{ duration: 0.22 }}
      className="w-full max-w-md mx-auto flex flex-col gap-3.5 pb-5"
    >
      {/* Top Nintendo HUD Strip: Leave | Room Code | Settings */}
      <div className="flex items-center justify-between gap-2">
        <button
          type="button"
          onClick={() => {
            playPop();
            onLeaveRoom();
          }}
          className="inline-flex items-center gap-1 px-3 py-2 rounded-full bg-white border-2 border-b-[4px] border-[#DFC793] text-[#31251A] font-display font-bold text-xs active:translate-y-[2px] cursor-pointer touch-manipulation"
        >
          <LogOut className="w-3.5 h-3.5 text-[#E11D48]" />
          Salir
        </button>

        {/* Shareable Room Code Badge */}
        <div className="flex items-center gap-1 bg-[#FFB703] border-2 border-b-[4px] border-[#D38D00] rounded-full pl-3.5 pr-1.5 py-1">
          <span className="text-[10px] font-extrabold uppercase text-[#6B4400]">
            SALA
          </span>
          <span className="font-display font-bold text-lg tracking-[0.18em] text-[#31251A] pl-1">
            {room.code}
          </span>
          <button
            type="button"
            onClick={handleCopyCode}
            aria-label="Copiar código"
            className="w-7 h-7 rounded-full bg-white text-[#31251A] flex items-center justify-center active:scale-90 cursor-pointer"
          >
            {copied ? (
              <Check className="w-3.5 h-3.5 text-[#158344]" />
            ) : (
              <Copy className="w-3.5 h-3.5 text-[#FF7A00]" />
            )}
          </button>
          <button
            type="button"
            onClick={handleShareLink}
            aria-label="Compartir enlace"
            className="w-7 h-7 rounded-full bg-white text-[#31251A] flex items-center justify-center active:scale-90 cursor-pointer"
          >
            <Share2 className="w-3.5 h-3.5 text-[#FF7A00]" />
          </button>
        </div>

        <button
          type="button"
          onClick={() => {
            playPop();
            onOpenSettings("rules");
          }}
          className="inline-flex items-center gap-1 px-3 py-2 rounded-full bg-white border-2 border-b-[4px] border-[#DFC793] text-[#31251A] font-display font-bold text-xs active:translate-y-[2px] cursor-pointer touch-manipulation"
        >
          <Settings className="w-3.5 h-3.5 text-[#FF7A00]" />
          Ajustes
        </button>
      </div>

      {/* HERO: 3D Tomodachi Living Room (up to 15 Miis + adaptive zoom + secret interactions) */}
      <TomodachiRoom3D
        players={players}
        theme={room.settings.difficulty}
        mode="lobby"
        myPlayerId={myPlayerId}
        activePairEvent={room.activePairEvent}
        onTapPlayer={onTapPlayer}
        height={305}
      />

      {/* Compact Connected Players & Demo Bot Strip */}
      <div className="flex items-center justify-between gap-2 bg-[#FFFDF4] rounded-[20px] border-2 border-[#E4CE97] px-3.5 py-2.5">
        <div className="flex items-center gap-2 min-w-0">
          <span className="font-display font-bold text-xs px-2.5 py-1 rounded-full bg-[#FF7A00] text-white shrink-0">
            {players.length}/{MAX_PLAYERS} Miis
          </span>
          <span className="text-xs font-extrabold text-[#6E5338] truncate">
            {players.map((p) => p.name).join(" · ")}
          </span>
        </div>

        <div className="flex items-center gap-1.5 shrink-0">
          {room.roundNumber > 0 && (
            <button
              type="button"
              onClick={() => {
                playPop();
                onOpenScoreboard();
              }}
              className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-full bg-[#FFB703] text-[#31251A] font-display font-bold text-xs active:scale-95 cursor-pointer"
            >
              <Trophy className="w-3.5 h-3.5" />
            </button>
          )}
          {!isLiveMode && isHost && players.length < MAX_PLAYERS && (
            <button
              type="button"
              onClick={() => {
                playPop();
                onAddBot();
              }}
              className="inline-flex items-center gap-1 px-3 py-1.5 rounded-full bg-[#FFF4D2] border-2 border-[#E4B74D] text-[#7A4B00] font-display font-bold text-xs active:scale-95 cursor-pointer touch-manipulation"
            >
              <Bot className="w-3.5 h-3.5 text-[#FF7A00]" />
              + Bot
            </button>
          )}
        </div>
      </div>

      {/* Host Controls OR Guest Status Card */}
      {isHost ? (
        <div className="bg-[#FFFDF4] rounded-[24px] border-[3px] border-[#E8C97E] shadow-[0_5px_0_#D8B35C] p-3.5 space-y-3">
          {/* Quick Theme Switcher (Triggers live animated alert on all phones!) */}
          <div>
            <div className="flex items-center justify-between mb-1.5">
              <span className="text-[11px] font-extrabold uppercase tracking-wider text-[#8C6D43]">
                Tema de la sala (avisa a todos)
              </span>
              <button
                type="button"
                onClick={() => {
                  playPop();
                  onOpenSettings("questions");
                }}
                className="inline-flex items-center gap-1 text-[11px] font-extrabold text-[#FF7A00] cursor-pointer"
              >
                <ListChecks className="w-3.5 h-3.5" />
                Ver preguntas
              </button>
            </div>

            <div className="grid grid-cols-3 gap-2">
              {DIFFICULTIES.map((lvl) => {
                const meta = DIFFICULTY_META[lvl];
                const active = room.settings.difficulty === lvl;
                return (
                  <button
                    key={lvl}
                    type="button"
                    onClick={() => {
                      playPop();
                      onUpdateSettings({ difficulty: lvl });
                    }}
                    className={[
                      "py-2 px-2 rounded-[16px] border-2 border-b-[4px] font-display font-bold text-xs flex items-center justify-center gap-1 transition-all cursor-pointer touch-manipulation active:translate-y-[2px]",
                      active
                        ? meta.activeClass
                        : "bg-white border-[#E4CE97] text-[#4A3826]",
                    ].join(" ")}
                  >
                    <span className="text-base leading-none">{meta.emoji}</span>
                    <span>{meta.shortLabel}</span>
                  </button>
                );
              })}
            </div>
          </div>

          <TactileButton
            variant="green"
            size="xl"
            fullWidth
            disabled={!canStart}
            onClick={onStartGame}
          >
            <Play className="w-5 h-5 fill-current" />
            Empezar Partida
          </TactileButton>

          {!canStart && (
            <p className="text-center text-xs font-bold text-[#8C6D43]">
              Mínimo 2 jugadores.{" "}
              {!isLiveMode
                ? "Pulsa «+ Bot» arriba o entra desde otra pestaña."
                : "Comparte el código con tus amigos."}
            </p>
          )}
        </div>
      ) : (
        <div className="bg-[#FFFDF4] rounded-[24px] border-[3px] border-[#E8C97E] shadow-[0_5px_0_#D8B35C] p-4 text-center space-y-2.5">
          <div className="flex items-center justify-center gap-2 flex-wrap">
            <span
              className={`px-3 py-1 rounded-full border-2 font-display font-bold text-xs ${currentDiff.badgeClass}`}
            >
              {currentDiff.emoji} Tema {currentDiff.label}
            </span>
            <button
              type="button"
              onClick={() => {
                playPop();
                onOpenSettings("questions");
              }}
              className="inline-flex items-center gap-1 px-3 py-1 rounded-full bg-white border-2 border-[#E4CE97] text-[#31251A] font-display font-bold text-xs cursor-pointer"
            >
              <ListChecks className="w-3.5 h-3.5 text-[#FF7A00]" />
              Ver preguntas
            </button>
          </div>

          <p className="font-display font-bold text-sm text-[#31251A]">
            Esperando a que{" "}
            <span className="text-[#FF7A00]">
              {hostPlayer?.name ?? "el anfitrión"}
            </span>{" "}
            empiece...
          </p>
        </div>
      )}
    </motion.div>
  );
}
