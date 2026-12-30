"use client";

import React, { useEffect, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import {
  Check,
  ListChecks,
  Plus,
  Search,
  Settings,
  Timer,
  Trash2,
  UserCheck,
  X,
} from "lucide-react";
import { DIFFICULTY_META, getAllQuestionsForLevel } from "@/data/questions";
import { playPop } from "@/lib/sound";
import type {
  DifficultyLevel,
  RoomSettings,
  RoomState,
  TimerSeconds,
} from "@/types/game";

interface SettingsQuestionsModalProps {
  open: boolean;
  room: RoomState;
  isHost: boolean;
  initialTab?: "rules" | "questions";
  onClose: () => void;
  onUpdateSettings: (patch: Partial<RoomSettings>) => void;
  onToggleQuestion: (questionId: string) => void;
  onAddCustomQuestion: (level: DifficultyLevel, text: string) => void;
  onRemoveCustomQuestion: (questionId: string) => void;
}

const LEVELS: DifficultyLevel[] = ["normal", "picante", "caotico"];
const TIMERS: { value: TimerSeconds; label: string }[] = [
  { value: 0, label: "Sin límite" },
  { value: 20, label: "20 seg" },
  { value: 30, label: "30 seg" },
];

export function SettingsQuestionsModal({
  open,
  room,
  isHost,
  initialTab = "rules",
  onClose,
  onUpdateSettings,
  onToggleQuestion,
  onAddCustomQuestion,
  onRemoveCustomQuestion,
}: SettingsQuestionsModalProps) {
  const [tab, setTab] = useState<"rules" | "questions">(initialTab);
  const [browseLevel, setBrowseLevel] = useState<DifficultyLevel>(
    room.settings.difficulty
  );
  const [customInput, setCustomInput] = useState("");
  const [searchQuery, setSearchQuery] = useState("");

  useEffect(() => {
    if (open) {
      setTab(initialTab);
      setBrowseLevel(room.settings.difficulty);
      setSearchQuery("");
    }
  }, [open, initialTab, room.settings.difficulty]);

  const questionsForLevel = getAllQuestionsForLevel(
    browseLevel,
    room.customQuestions
  );
  const normalizedSearch = searchQuery.trim().toLowerCase();
  const visibleQuestions = normalizedSearch
    ? questionsForLevel.filter((q) =>
        q.text.toLowerCase().includes(normalizedSearch)
      )
    : questionsForLevel;
  const disabledSet = new Set(room.disabledQuestionIds);
  const enabledCount = questionsForLevel.filter(
    (q) => !disabledSet.has(q.id)
  ).length;

  const handleAddQuestion = (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = customInput.trim();
    if (cleaned.length < 6) return;
    playPop();
    onAddCustomQuestion(browseLevel, cleaned);
    setCustomInput("");
  };

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          onClick={onClose}
          className="fixed inset-0 z-50 bg-[#31251A]/55 backdrop-blur-[2px] flex items-end sm:items-center justify-center p-3"
        >
          <motion.div
            initial={{ y: 50, opacity: 0, scale: 0.96 }}
            animate={{ y: 0, opacity: 1, scale: 1 }}
            exit={{ y: 40, opacity: 0, scale: 0.96 }}
            transition={{ type: "spring", stiffness: 320, damping: 24 }}
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-md max-h-[86dvh] bg-[#FFF8DF] rounded-[28px] border-[3.5px] border-[#E8B84A] shadow-[0_12px_36px_rgba(49,37,26,0.28)] flex flex-col overflow-hidden"
          >
            {/* Header Strip */}
            <div className="bg-[#FFB703] px-4 py-3 flex items-center justify-between border-b-2 border-[#E09B00]">
              <h3 className="font-display font-bold text-lg text-[#31251A] flex items-center gap-2">
                <Settings className="w-5 h-5" />
                Configuración de Sala
              </h3>
              <button
                type="button"
                onClick={() => {
                  playPop();
                  onClose();
                }}
                aria-label="Cerrar ajustes"
                className="w-9 h-9 rounded-full bg-white border-2 border-[#D89D00] text-[#31251A] flex items-center justify-center cursor-pointer active:scale-95"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Top Switch Pill Tabs */}
            <div className="p-3 pb-2">
              <div className="grid grid-cols-2 gap-2 bg-[#F5E4B3] p-1 rounded-full">
                <button
                  type="button"
                  onClick={() => {
                    playPop();
                    setTab("rules");
                  }}
                  className={[
                    "py-2 rounded-full font-display font-bold text-sm flex items-center justify-center gap-1.5 transition-colors cursor-pointer",
                    tab === "rules"
                      ? "bg-[#FF7A00] text-white shadow-xs"
                      : "text-[#6E5338]",
                  ].join(" ")}
                >
                  <Settings className="w-4 h-4" />
                  Reglas y Tema
                </button>
                <button
                  type="button"
                  onClick={() => {
                    playPop();
                    setBrowseLevel(room.settings.difficulty);
                    setTab("questions");
                  }}
                  className={[
                    "py-2 rounded-full font-display font-bold text-sm flex items-center justify-center gap-1.5 transition-colors cursor-pointer",
                    tab === "questions"
                      ? "bg-[#FF7A00] text-white shadow-xs"
                      : "text-[#6E5338]",
                  ].join(" ")}
                >
                  <ListChecks className="w-4 h-4" />
                  Ver Preguntas
                </button>
              </div>
            </div>

            {/* Scrollable Body */}
            <div className="flex-1 overflow-y-auto px-4 pb-5 space-y-4">
              {tab === "rules" ? (
                <>
                  {!isHost && (
                    <div className="px-3.5 py-2.5 rounded-2xl bg-white border-2 border-[#EBD59D] text-xs font-bold text-[#7A5E3B] text-center">
                      Solo el dueño de la sala puede cambiar las reglas, pero
                      puedes ver las preguntas de cada tema.
                    </div>
                  )}

                  {/* Theme / Level Selector */}
                  <div className="space-y-2">
                    <p className="text-xs font-extrabold uppercase tracking-wider text-[#8C6D43]">
                      Tema de la partida
                    </p>
                    <div className="space-y-2">
                      {LEVELS.map((lvl) => {
                        const meta = DIFFICULTY_META[lvl];
                        const active = room.settings.difficulty === lvl;
                        return (
                          <button
                            key={lvl}
                            type="button"
                            disabled={!isHost}
                            onClick={() => {
                              if (!isHost) return;
                              playPop();
                              onUpdateSettings({ difficulty: lvl });
                            }}
                            className={[
                              "w-full p-3 rounded-[20px] border-2 border-b-[4px] flex items-center justify-between text-left transition-all touch-manipulation",
                              active
                                ? meta.activeClass
                                : "bg-white border-[#E4CE97] text-[#31251A]",
                              isHost
                                ? "cursor-pointer active:translate-y-[2px]"
                                : "opacity-80 cursor-default",
                            ].join(" ")}
                          >
                            <div className="flex items-center gap-3">
                              <span className="text-2xl">{meta.emoji}</span>
                              <div>
                                <div className="font-display font-bold text-base leading-tight">
                                  {meta.label}
                                </div>
                                <div
                                  className={`text-xs font-bold ${active ? "text-white/90" : "text-[#8A6D43]"}`}
                                >
                                  {meta.description}
                                </div>
                              </div>
                            </div>
                            {active && (
                              <span className="w-7 h-7 rounded-full bg-white/25 flex items-center justify-center shrink-0">
                                <Check className="w-4 h-4 stroke-[3]" />
                              </span>
                            )}
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  {/* Timer Setting */}
                  <div className="bg-white rounded-[20px] border-2 border-[#E4CE97] p-3.5 space-y-2.5">
                    <div className="flex items-center gap-2 font-display font-bold text-sm text-[#31251A]">
                      <Timer className="w-4 h-4 text-[#FF7A00]" />
                      Temporizador por ronda
                    </div>
                    <div className="grid grid-cols-3 gap-2">
                      {TIMERS.map((opt) => {
                        const active = room.settings.timerSeconds === opt.value;
                        return (
                          <button
                            key={opt.value}
                            type="button"
                            disabled={!isHost}
                            onClick={() => {
                              if (!isHost) return;
                              playPop();
                              onUpdateSettings({ timerSeconds: opt.value });
                            }}
                            className={[
                              "py-2 rounded-full font-display font-bold text-xs border-2 transition-colors",
                              active
                                ? "bg-[#FF7A00] text-white border-[#C85A00]"
                                : "bg-[#FFF8DF] text-[#5C4630] border-[#E4CE97]",
                              isHost ? "cursor-pointer" : "cursor-default",
                            ].join(" ")}
                          >
                            {opt.label}
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  {/* Self-Vote Setting */}
                  <div className="bg-white rounded-[20px] border-2 border-[#E4CE97] p-3.5 flex items-center justify-between gap-3">
                    <div className="flex items-center gap-2 font-display font-bold text-sm text-[#31251A]">
                      <UserCheck className="w-4 h-4 text-[#FF7A00]" />
                      Permitir autovoto
                    </div>
                    <button
                      type="button"
                      disabled={!isHost}
                      onClick={() => {
                        if (!isHost) return;
                        playPop();
                        onUpdateSettings({
                          allowSelfVote: !room.settings.allowSelfVote,
                        });
                      }}
                      className={[
                        "px-4 py-1.5 rounded-full font-display font-bold text-xs border-2 transition-colors",
                        room.settings.allowSelfVote
                          ? "bg-[#25B865] text-white border-[#158344]"
                          : "bg-[#F5E4B3] text-[#6E5338] border-[#DFC793]",
                        isHost ? "cursor-pointer" : "cursor-default",
                      ].join(" ")}
                    >
                      {room.settings.allowSelfVote ? "Activado" : "Bloqueado"}
                    </button>
                  </div>
                </>
              ) : (
                <>
                  {/* Level Filter Pills */}
                  <div className="grid grid-cols-3 gap-1.5">
                    {LEVELS.map((lvl) => {
                      const meta = DIFFICULTY_META[lvl];
                      const active = browseLevel === lvl;
                      const count = getAllQuestionsForLevel(
                        lvl,
                        room.customQuestions
                      ).length;
                      return (
                        <button
                          key={lvl}
                          type="button"
                          onClick={() => {
                            playPop();
                            setBrowseLevel(lvl);
                            setSearchQuery("");
                          }}
                          className={[
                            "py-2 px-1 rounded-[16px] border-2 font-display font-bold text-xs flex flex-col items-center gap-0.5 cursor-pointer transition-colors",
                            active
                              ? meta.activeClass
                              : "bg-white border-[#E4CE97] text-[#4A3826]",
                          ].join(" ")}
                        >
                          <span>
                            {meta.emoji} {meta.shortLabel}
                          </span>
                          <span className="text-[10px] opacity-85">
                            {count} preg.
                          </span>
                        </button>
                      );
                    })}
                  </div>

                  {/* Active count summary */}
                  <div className="flex items-center justify-between text-xs font-extrabold text-[#8A6D43] px-1">
                    <span>
                      Activas en {DIFFICULTY_META[browseLevel].label}:{" "}
                      {enabledCount}/{questionsForLevel.length}
                    </span>
                    {isHost && <span>Toca para activar/desactivar</span>}
                  </div>

                  {/* Host Custom Question Creator */}
                  {isHost && (
                    <form
                      onSubmit={handleAddQuestion}
                      className="flex items-center gap-2"
                    >
                      <input
                        type="text"
                        value={customInput}
                        onChange={(e) => setCustomInput(e.target.value)}
                        maxLength={120}
                        placeholder={`Añadir pregunta ${DIFFICULTY_META[browseLevel].shortLabel.toLowerCase()}...`}
                        className="flex-1 min-w-0 bg-white border-2 border-[#E4CE97] focus:border-[#FF7A00] rounded-full px-3.5 py-2 text-[16px] font-bold text-[#31251A] placeholder:text-[#B49C74] outline-none"
                      />
                      <button
                        type="submit"
                        disabled={customInput.trim().length < 6}
                        aria-label="Añadir pregunta"
                        className="w-11 h-11 shrink-0 rounded-full bg-[#FF7A00] border-2 border-b-[4px] border-[#C85A00] text-white flex items-center justify-center disabled:opacity-45 cursor-pointer active:translate-y-[2px]"
                      >
                        <Plus className="w-5 h-5 stroke-[3]" />
                      </button>
                    </form>
                  )}

                  {/* Quick Search Filter */}
                  <div className="relative">
                    <Search className="w-4 h-4 text-[#A38A62] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                    <input
                      type="text"
                      value={searchQuery}
                      onChange={(e) => setSearchQuery(e.target.value)}
                      placeholder="Buscar pregunta en este tema..."
                      className="w-full bg-white border-2 border-[#E4CE97] focus:border-[#FF7A00] rounded-full pl-9 pr-9 py-2 text-[16px] font-bold text-[#31251A] placeholder:text-[#B49C74] outline-none"
                    />
                    {searchQuery && (
                      <button
                        type="button"
                        onClick={() => setSearchQuery("")}
                        aria-label="Limpiar búsqueda"
                        className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 text-[#A38A62] hover:text-[#31251A] cursor-pointer"
                      >
                        <X className="w-4 h-4" />
                      </button>
                    )}
                  </div>

                  {/* Question Cards List */}
                  <div className="space-y-2">
                    {visibleQuestions.length === 0 ? (
                      <div className="py-6 text-center text-xs font-bold text-[#8A6D43]">
                        No hay preguntas que coincidan con «{searchQuery.trim()}».
                      </div>
                    ) : (
                      visibleQuestions.map((q) => {
                        const idx = questionsForLevel.findIndex(
                          (item) => item.id === q.id
                        );
                        const isDisabled = disabledSet.has(q.id);
                        return (
                          <div
                            key={q.id}
                            onClick={() => {
                              if (!isHost) return;
                              playPop();
                              onToggleQuestion(q.id);
                            }}
                            className={[
                              "p-3 rounded-[18px] border-2 flex items-start gap-2.5 transition-all",
                              isDisabled
                                ? "bg-[#F4EAD0]/65 border-[#E6D6AE] opacity-55"
                                : "bg-white border-[#E4CE97]",
                              isHost ? "cursor-pointer" : "",
                            ].join(" ")}
                          >
                            <span
                              className={[
                                "w-6 h-6 mt-0.5 rounded-full text-[11px] font-display font-bold flex items-center justify-center shrink-0",
                                isDisabled
                                  ? "bg-[#D9C79E] text-white"
                                  : "bg-[#FF7A00] text-white",
                              ].join(" ")}
                            >
                              {isDisabled ? "✕" : idx + 1}
                            </span>

                            <div className="flex-1 min-w-0">
                              <p
                                className={[
                                  "text-sm font-bold leading-snug text-[#31251A]",
                                  isDisabled ? "line-through" : "",
                                ].join(" ")}
                              >
                                {q.text}
                              </p>
                              {q.isCustom && (
                                <span className="inline-block mt-1 px-2 py-0.5 rounded-full bg-[#FEF3C7] text-[#B45309] text-[10px] font-extrabold">
                                  Propia
                                </span>
                              )}
                            </div>

                            {isHost && q.isCustom && (
                              <button
                                type="button"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  playPop();
                                  onRemoveCustomQuestion(q.id);
                                }}
                                aria-label="Eliminar pregunta"
                                className="p-1.5 text-[#E11D48] hover:bg-[#FFE4E6] rounded-full cursor-pointer"
                              >
                                <Trash2 className="w-4 h-4" />
                              </button>
                            )}
                          </div>
                        );
                      })
                    )}
                  </div>
                </>
              )}
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
