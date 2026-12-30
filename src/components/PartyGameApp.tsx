"use client";

import React, { useCallback, useEffect, useRef, useState } from "react";
import { AnimatePresence } from "framer-motion";
import { Music, Volume2, VolumeX } from "lucide-react";
import { AvatarCreator } from "@/components/AvatarCreator";
import { CountdownOverlay } from "@/components/CountdownOverlay";
import { LandingScreen } from "@/components/LandingScreen";
import { LobbyScreen } from "@/components/LobbyScreen";
import { RevealScreen } from "@/components/RevealScreen";
import { ScoreboardModal } from "@/components/ScoreboardModal";
import { SettingsQuestionsModal } from "@/components/SettingsQuestionsModal";
import { ThemeChangeBanner } from "@/components/ThemeChangeBanner";
import { VotingScreen } from "@/components/VotingScreen";
import { TomodachiPairCutscene } from "@/components/three/TomodachiPairCutscene";
import { DEFAULT_AVATAR, createRandomAvatar } from "@/lib/avatarPresets";
import {
  PAIR_EVENT_INTERVAL_MS,
  generatePlayerId,
  normalizeAvatar,
  normalizeCode,
} from "@/lib/roomLogic";
import { isLiveRealtimeMode, roomService } from "@/lib/roomService";
import {
  playJoinChime,
  playMiiSpeech,
  playPop,
  setBgmScene,
  setMusicEnabled,
  setSoundEnabled,
  unlockAudio,
} from "@/lib/sound";
import type {
  AvatarConfig,
  DifficultyLevel,
  RoomSettings,
  RoomState,
} from "@/types/game";

type AppView = "landing" | "creator" | "room";

const PLAYER_ID_KEY = "pringao_player_id";
const PROFILE_KEY = "pringao_player_profile_v2";

function getOrCreatePlayerId(): string {
  if (typeof window === "undefined") return "temp";
  const existing = window.localStorage.getItem(PLAYER_ID_KEY);
  if (existing) return existing;
  const created = generatePlayerId();
  window.localStorage.setItem(PLAYER_ID_KEY, created);
  return created;
}

function loadSavedProfile(): { name: string; avatar: AvatarConfig } {
  if (typeof window === "undefined") {
    return { name: "", avatar: DEFAULT_AVATAR };
  }
  try {
    const raw = window.localStorage.getItem(PROFILE_KEY);
    if (!raw) return { name: "", avatar: createRandomAvatar() };
    const parsed = JSON.parse(raw) as {
      name?: string;
      avatar?: Partial<AvatarConfig>;
    };
    return {
      name: parsed.name ?? "",
      avatar: parsed.avatar
        ? normalizeAvatar(parsed.avatar)
        : createRandomAvatar(),
    };
  } catch {
    return { name: "", avatar: createRandomAvatar() };
  }
}

function saveProfile(name: string, avatar: AvatarConfig): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(
      PROFILE_KEY,
      JSON.stringify({ name, avatar })
    );
  } catch {
    try {
      window.localStorage.setItem(
        PROFILE_KEY,
        JSON.stringify({ name, avatar: { ...avatar, selfieDataUrl: null } })
      );
    } catch {
      // Ignore storage failures
    }
  }
}

export function PartyGameApp() {
  const [view, setView] = useState<AppView>("landing");
  const [creatorMode, setCreatorMode] = useState<"create" | "join">("create");
  const [pendingJoinCode, setPendingJoinCode] = useState<string>("");
  const [initialUrlCode, setInitialUrlCode] = useState<string>("");

  const [myPlayerId, setMyPlayerId] = useState<string>("");
  const [savedName, setSavedName] = useState<string>("");
  const [savedAvatar, setSavedAvatar] = useState<AvatarConfig>(DEFAULT_AVATAR);

  const [activeRoomCode, setActiveRoomCode] = useState<string | null>(null);
  const [room, setRoom] = useState<RoomState | null>(null);

  const [isCheckingCode, setIsCheckingCode] = useState(false);
  const [joinError, setJoinError] = useState<string | null>(null);
  const [isSubmittingCreator, setIsSubmittingCreator] = useState(false);
  const [creatorError, setCreatorError] = useState<string | null>(null);

  const [muted, setMuted] = useState(false);
  const [musicMuted, setMusicMuted] = useState(false);
  const [scoreboardOpen, setScoreboardOpen] = useState(false);
  const [settingsModal, setSettingsModal] = useState<{
    open: boolean;
    tab: "rules" | "questions";
  }>({ open: false, tab: "rules" });
  const [themeBannerLevel, setThemeBannerLevel] =
    useState<DifficultyLevel | null>(null);
  const [dismissedPairEventId, setDismissedPairEventId] = useState<
    string | null
  >(null);

  const prevPlayerCountRef = useRef<number>(0);
  const lastThemeChangeRef = useRef<number | null>(null);

  useEffect(() => {
    setMyPlayerId(getOrCreatePlayerId());
    const profile = loadSavedProfile();
    setSavedName(profile.name);
    setSavedAvatar(profile.avatar);

    const params = new URLSearchParams(window.location.search);
    const roomParam = normalizeCode(params.get("room") ?? "");
    if (roomParam.length === 4) {
      setInitialUrlCode(roomParam);
    }
  }, []);

  // Subscribe to real-time room updates
  useEffect(() => {
    if (!activeRoomCode) return;

    const unsubscribe = roomService.subscribeRoom(activeRoomCode, (nextRoom) => {
      if (!nextRoom) {
        setRoom(null);
        setActiveRoomCode(null);
        setView("landing");
        setJoinError("La sala se ha cerrado.");
        return;
      }

      const count = Object.keys(nextRoom.players).length;
      if (
        nextRoom.phase === "lobby" &&
        prevPlayerCountRef.current > 0 &&
        count > prevPlayerCountRef.current
      ) {
        playJoinChime();
      }
      prevPlayerCountRef.current = count;

      // Trigger mobile Theme Change Animation on EVERY phone when Host switches theme!
      if (
        nextRoom.themeChangedAt &&
        lastThemeChangeRef.current !== null &&
        nextRoom.themeChangedAt !== lastThemeChangeRef.current
      ) {
        setThemeBannerLevel(nextRoom.settings.difficulty);
      }
      lastThemeChangeRef.current = nextRoom.themeChangedAt ?? 0;

      setRoom(nextRoom);
    });

    return () => {
      unsubscribe();
      prevPlayerCountRef.current = 0;
      lastThemeChangeRef.current = null;
    };
  }, [activeRoomCode]);

  // Unlock Web Audio on first user interaction so cozy Tomodachi BGM starts cleanly
  useEffect(() => {
    const onFirstGesture = () => {
      unlockAudio();
    };
    window.addEventListener("pointerdown", onFirstGesture, { once: true });
    return () => {
      window.removeEventListener("pointerdown", onFirstGesture);
    };
  }, []);

  // Switch procedural Tomodachi Life BGM scene based on active screen/phase
  const currentPhase = room?.phase ?? null;
  useEffect(() => {
    if (view === "creator") {
      setBgmScene("creator");
    } else if (view === "landing" || currentPhase === "lobby") {
      setBgmScene("lobby");
    } else if (currentPhase === "voting") {
      setBgmScene("voting");
    } else {
      setBgmScene("off");
    }
  }, [view, currentPhase]);

  const handleToggleSound = () => {
    unlockAudio();
    const nextMuted = !muted;
    setMuted(nextMuted);
    setSoundEnabled(!nextMuted);
    if (!nextMuted) playPop();
  };

  const handleToggleMusic = () => {
    unlockAudio();
    const nextMusicMuted = !musicMuted;
    setMusicMuted(nextMusicMuted);
    setMusicEnabled(!nextMusicMuted);
    if (!nextMusicMuted && !muted) playPop();
  };

  const handleStartCreate = () => {
    setCreatorMode("create");
    setPendingJoinCode("");
    setCreatorError(null);
    setView("creator");
  };

  const handleValidateJoinCode = async (code: string) => {
    setIsCheckingCode(true);
    setJoinError(null);
    try {
      const exists = await roomService.roomExists(code);
      if (!exists) {
        setJoinError(
          `No existe ninguna sala con el código ${code}. Revisa las letras.`
        );
        return;
      }
      setCreatorMode("join");
      setPendingJoinCode(code);
      setCreatorError(null);
      setView("creator");
    } catch {
      setJoinError("Error al conectar. Revisa tu conexión e inténtalo de nuevo.");
    } finally {
      setIsCheckingCode(false);
    }
  };

  const handleConfirmCharacter = async (name: string, avatar: AvatarConfig) => {
    const pid = myPlayerId || getOrCreatePlayerId();
    setMyPlayerId(pid);
    setSavedName(name);
    setSavedAvatar(avatar);
    saveProfile(name, avatar);

    setIsSubmittingCreator(true);
    setCreatorError(null);

    try {
      let joinedRoom: RoomState;
      if (creatorMode === "create") {
        joinedRoom = await roomService.createRoom(pid, name, avatar);
      } else {
        joinedRoom = await roomService.joinRoom(
          pendingJoinCode,
          pid,
          name,
          avatar
        );
      }

      prevPlayerCountRef.current = Object.keys(joinedRoom.players).length;
      lastThemeChangeRef.current = joinedRoom.themeChangedAt ?? 0;
      setRoom(joinedRoom);
      setActiveRoomCode(joinedRoom.code);
      setView("room");
      playJoinChime();

      const url = new URL(window.location.href);
      url.searchParams.set("room", joinedRoom.code);
      window.history.replaceState({}, "", url.toString());
    } catch (err) {
      setCreatorError(
        err instanceof Error
          ? err.message
          : "No se pudo entrar a la sala. Inténtalo de nuevo."
      );
    } finally {
      setIsSubmittingCreator(false);
    }
  };

  const handleUpdateSettings = useCallback(
    (patch: Partial<RoomSettings>) => {
      if (!activeRoomCode) return;
      roomService.updateSettings(activeRoomCode, patch).catch(() => {});
    },
    [activeRoomCode]
  );

  const handleToggleQuestion = useCallback(
    (questionId: string) => {
      if (!activeRoomCode) return;
      roomService
        .toggleQuestionDisabled(activeRoomCode, questionId)
        .catch(() => {});
    },
    [activeRoomCode]
  );

  const handleAddCustomQuestion = useCallback(
    (level: DifficultyLevel, text: string) => {
      if (!activeRoomCode) return;
      roomService
        .addCustomQuestion(activeRoomCode, level, text)
        .catch(() => {});
    },
    [activeRoomCode]
  );

  const handleRemoveCustomQuestion = useCallback(
    (questionId: string) => {
      if (!activeRoomCode) return;
      roomService
        .removeCustomQuestion(activeRoomCode, questionId)
        .catch(() => {});
    },
    [activeRoomCode]
  );

  const handleStartOrNextRound = useCallback(() => {
    if (!activeRoomCode) return;
    roomService.startRound(activeRoomCode).catch(() => {});
  }, [activeRoomCode]);

  const handleCastVote = useCallback(
    (targetId: string) => {
      if (!activeRoomCode || !myPlayerId) return;
      roomService.castVote(activeRoomCode, myPlayerId, targetId).catch(() => {});
    },
    [activeRoomCode, myPlayerId]
  );

  const handleForceReveal = useCallback(() => {
    if (!activeRoomCode) return;
    roomService.triggerRevealEarly(activeRoomCode).catch(() => {});
  }, [activeRoomCode]);

  const handleFinishCountdown = useCallback(() => {
    if (!activeRoomCode) return;
    roomService.finishCountdown(activeRoomCode).catch(() => {});
  }, [activeRoomCode]);

  const handleReturnToLobby = useCallback(() => {
    if (!activeRoomCode) return;
    roomService.returnToLobby(activeRoomCode).catch(() => {});
  }, [activeRoomCode]);

  const handleAddBot = useCallback(() => {
    if (!activeRoomCode) return;
    unlockAudio();
    playMiiSpeech(`bot-${Date.now() % 97}`, "curious");
    roomService.addDemoBot(activeRoomCode).catch(() => {});
  }, [activeRoomCode]);

  const handleTapPlayerInRoom = useCallback(
    (targetPlayerId: string) => {
      if (!activeRoomCode || !myPlayerId || targetPlayerId === myPlayerId) {
        return;
      }
      unlockAudio();
      const targetName = room?.players[targetPlayerId]?.name ?? "mii";
      playMiiSpeech(targetName, "curious");
      roomService
        .triggerPairEvent(activeRoomCode, myPlayerId, targetPlayerId)
        .catch(() => {});
    },
    [activeRoomCode, myPlayerId, room]
  );

  // Host dispatches rare Tomodachi 2-Mii events roughly every ~3 minutes in the Lobby!
  const playerCount = room ? Object.keys(room.players).length : 0;
  const isHostInLobby =
    view === "room" &&
    room?.phase === "lobby" &&
    room.hostId === myPlayerId &&
    playerCount >= 2;

  useEffect(() => {
    if (!isHostInLobby || !activeRoomCode) return;

    const interval = window.setInterval(() => {
      roomService.triggerPairEvent(activeRoomCode).catch(() => {});
    }, PAIR_EVENT_INTERVAL_MS);

    return () => {
      window.clearInterval(interval);
    };
  }, [isHostInLobby, activeRoomCode]);

  const handleLeaveRoom = useCallback(async () => {
    if (activeRoomCode && myPlayerId) {
      await roomService.leaveRoom(activeRoomCode, myPlayerId).catch(() => {});
    }
    setActiveRoomCode(null);
    setRoom(null);
    setView("landing");
    const url = new URL(window.location.href);
    url.searchParams.delete("room");
    window.history.replaceState({}, "", url.toString());
  }, [activeRoomCode, myPlayerId]);

  const isRedScreenActive =
    view === "room" &&
    room?.phase === "reveal" &&
    Boolean(room.reveal && !room.reveal.noVotes) &&
    Boolean(room.reveal?.winnerIds.includes(myPlayerId));

  const isCountdownActive = view === "room" && room?.phase === "countdown";

  return (
    <div className="min-h-[100dvh] w-full flex flex-col safe-area-shell">
      {/* Minimal Nintendo-Style Corner Utility Strip (No AI SaaS Top Bar!) */}
      {!isRedScreenActive && !isCountdownActive && view !== "creator" && (
        <div className="w-full max-w-md mx-auto flex items-center justify-between mb-2">
          <span className="inline-flex items-center gap-1.5 text-[11px] font-extrabold text-[#8A6D43]">
            <span
              className={`w-2 h-2 rounded-full ${isLiveRealtimeMode ? "bg-[#25B865]" : "bg-[#FF7A00]"}`}
            />
            {isLiveRealtimeMode ? "Online" : "Demo local"}
          </span>

          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={handleToggleMusic}
              aria-label={musicMuted ? "Activar música" : "Silenciar música"}
              title={musicMuted ? "Activar música" : "Silenciar música"}
              className="w-9 h-9 rounded-full bg-white border-2 border-[#E4CE97] text-[#31251A] flex items-center justify-center active:scale-95 cursor-pointer touch-manipulation"
            >
              <Music
                className={`w-4 h-4 ${musicMuted || muted ? "text-[#A38A62]" : "text-[#FF7A00]"}`}
              />
            </button>

            <button
              type="button"
              onClick={handleToggleSound}
              aria-label={muted ? "Activar sonido" : "Silenciar sonido"}
              title={muted ? "Activar sonido" : "Silenciar sonido"}
              className="w-9 h-9 rounded-full bg-white border-2 border-[#E4CE97] text-[#31251A] flex items-center justify-center active:scale-95 cursor-pointer touch-manipulation"
            >
              {muted ? (
                <VolumeX className="w-4 h-4 text-[#A38A62]" />
              ) : (
                <Volume2 className="w-4 h-4 text-[#FF7A00]" />
              )}
            </button>
          </div>
        </div>
      )}

      {/* Main Content */}
      <main className="flex-1 flex flex-col justify-center w-full">
        <AnimatePresence mode="wait">
          {view === "landing" && (
            <LandingScreen
              key={`landing-${initialUrlCode}`}
              initialJoinCode={initialUrlCode}
              joinError={joinError}
              isCheckingCode={isCheckingCode}
              onStartCreate={handleStartCreate}
              onValidateJoinCode={handleValidateJoinCode}
              onClearJoinError={() => setJoinError(null)}
            />
          )}

          {view === "creator" && (
            <AvatarCreator
              key="creator"
              mode={creatorMode}
              roomCode={pendingJoinCode}
              initialName={savedName}
              initialAvatar={savedAvatar}
              isSubmitting={isSubmittingCreator}
              error={creatorError}
              onBack={() => setView("landing")}
              onConfirm={handleConfirmCharacter}
            />
          )}

          {view === "room" && room && (
            <React.Fragment key={`room-${room.phase}-${room.roundNumber}`}>
              {room.phase === "lobby" && (
                <LobbyScreen
                  room={room}
                  myPlayerId={myPlayerId}
                  isLiveMode={isLiveRealtimeMode}
                  onUpdateSettings={handleUpdateSettings}
                  onStartGame={handleStartOrNextRound}
                  onAddBot={handleAddBot}
                  onTapPlayer={handleTapPlayerInRoom}
                  onLeaveRoom={handleLeaveRoom}
                  onOpenSettings={(tab) => setSettingsModal({ open: true, tab })}
                  onOpenScoreboard={() => setScoreboardOpen(true)}
                />
              )}

              {room.phase === "voting" && (
                <VotingScreen
                  room={room}
                  myPlayerId={myPlayerId}
                  onCastVote={handleCastVote}
                  onForceReveal={handleForceReveal}
                />
              )}

              {room.phase === "reveal" && (
                <RevealScreen
                  room={room}
                  myPlayerId={myPlayerId}
                  onNextQuestion={handleStartOrNextRound}
                  onReturnToLobby={handleReturnToLobby}
                  onOpenScoreboard={() => setScoreboardOpen(true)}
                />
              )}
            </React.Fragment>
          )}
        </AnimatePresence>
      </main>

      {/* Instant full-screen 3-2-1 Countdown Overlay (never leaves blank frame!) */}
      <AnimatePresence>
        {view === "room" && room?.phase === "countdown" && (
          <CountdownOverlay
            countdownStartedAt={room.countdownStartedAt}
            isHost={room.hostId === myPlayerId}
            onFinish={handleFinishCountdown}
          />
        )}
      </AnimatePresence>

      {/* Private 2-Mii Tomodachi Life Close-Up Cutscene (ONLY shown to the 2 involved players!) */}
      {(() => {
        const pe =
          view === "room" && room?.phase === "lobby"
            ? room.activePairEvent
            : null;
        const isInvolved =
          Boolean(pe) &&
          pe!.id !== dismissedPairEventId &&
          (pe!.actorAId === myPlayerId || pe!.actorBId === myPlayerId) &&
          Date.now() - pe!.startedAt < pe!.durationMs;

        const pA = isInvolved && room ? room.players[pe!.actorAId] ?? null : null;
        const pB = isInvolved && room ? room.players[pe!.actorBId] ?? null : null;

        return (
          <TomodachiPairCutscene
            event={isInvolved ? pe : null}
            playerA={pA}
            playerB={pB}
            theme={room?.settings.difficulty ?? "normal"}
            onClose={() => {
              if (pe) setDismissedPairEventId(pe.id);
            }}
          />
        );
      })()}

      {/* Theme Change Animated Mobile Alert (fires across all connected devices!) */}
      <ThemeChangeBanner
        activeLevel={themeBannerLevel}
        onDismiss={() => setThemeBannerLevel(null)}
      />

      {/* Pre-Game Settings & Question Browser Modal */}
      {room && (
        <SettingsQuestionsModal
          open={settingsModal.open}
          room={room}
          isHost={room.hostId === myPlayerId}
          initialTab={settingsModal.tab}
          onClose={() => setSettingsModal((prev) => ({ ...prev, open: false }))}
          onUpdateSettings={handleUpdateSettings}
          onToggleQuestion={handleToggleQuestion}
          onAddCustomQuestion={handleAddCustomQuestion}
          onRemoveCustomQuestion={handleRemoveCustomQuestion}
        />
      )}

      {/* Session Hall of Fame Modal */}
      {room && (
        <ScoreboardModal
          open={scoreboardOpen}
          players={Object.values(room.players)}
          roundNumber={room.roundNumber}
          onClose={() => setScoreboardOpen(false)}
        />
      )}
    </div>
  );
}
