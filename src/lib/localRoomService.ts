"use client";

import { DEMO_BOTS } from "@/lib/avatarPresets";
import {
  MAX_PLAYERS,
  applyAddCustomQuestion,
  applyFinishCountdown,
  applyRemoveCustomQuestion,
  applyReturnToLobby,
  applyStartRound,
  applyToggleQuestionDisabled,
  applyTransitionToCountdown,
  applyTriggerPairEvent,
  applyUpdateSettings,
  applyVote,
  createInitialRoom,
  generatePlayerId,
  generateRoomCode,
  normalizeAvatar,
  normalizeCode,
  normalizeRoomState,
} from "@/lib/roomLogic";
import type {
  AvatarConfig,
  DifficultyLevel,
  PairEventKind,
  RoomSettings,
  RoomState,
} from "@/types/game";

const STORAGE_PREFIX = "pringao_room_";
const CHANNEL_NAME = "pringao_party_sync_v2";

type Listener = (room: RoomState | null) => void;

const listeners = new Map<string, Set<Listener>>();
let channel: BroadcastChannel | null = null;
const botTimers = new Map<string, number[]>();

function getChannel(): BroadcastChannel | null {
  if (typeof window === "undefined") return null;
  if (!channel && "BroadcastChannel" in window) {
    channel = new BroadcastChannel(CHANNEL_NAME);
    channel.onmessage = (event) => {
      const code = event.data?.code as string | undefined;
      if (code) {
        notifyListeners(code);
      }
    };
  }
  return channel;
}

function readRoom(code: string): RoomState | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = window.localStorage.getItem(
      STORAGE_PREFIX + normalizeCode(code)
    );
    if (!raw) return null;
    return normalizeRoomState(JSON.parse(raw));
  } catch {
    return null;
  }
}

function writeRoom(room: RoomState): void {
  if (typeof window === "undefined") return;
  const code = normalizeCode(room.code);
  window.localStorage.setItem(STORAGE_PREFIX + code, JSON.stringify(room));
  getChannel()?.postMessage({ code });
  notifyListeners(code);
}

function notifyListeners(code: string): void {
  const norm = normalizeCode(code);
  const set = listeners.get(norm);
  if (!set || set.size === 0) return;
  const latest = readRoom(norm);
  set.forEach((cb) => cb(latest));
}

function clearBotTimers(code: string): void {
  const norm = normalizeCode(code);
  const timers = botTimers.get(norm);
  if (timers) {
    timers.forEach((id) => window.clearTimeout(id));
    botTimers.delete(norm);
  }
}

function scheduleBotVotes(room: RoomState): void {
  if (typeof window === "undefined") return;
  const code = normalizeCode(room.code);
  clearBotTimers(code);

  const players = Object.values(room.players);
  const bots = players.filter((p) => p.isBot);
  if (bots.length === 0) return;

  const ids: number[] = [];
  bots.forEach((bot, idx) => {
    const delay = 900 + idx * 650 + Math.floor(Math.random() * 650);
    const tid = window.setTimeout(() => {
      const current = readRoom(code);
      if (!current || current.phase !== "voting") return;
      if (current.votes[bot.id]) return;

      const eligible = Object.values(current.players).filter(
        (p) => current.settings.allowSelfVote || p.id !== bot.id
      );
      if (eligible.length === 0) return;

      const target = eligible[Math.floor(Math.random() * eligible.length)];
      const updated = applyVote(current, bot.id, target.id);
      writeRoom(updated);
    }, delay);
    ids.push(tid);
  });

  botTimers.set(code, ids);
}

export const localRoomService = {
  async roomExists(code: string): Promise<boolean> {
    return Boolean(readRoom(normalizeCode(code)));
  },

  async createRoom(
    hostId: string,
    hostName: string,
    hostAvatar: AvatarConfig
  ): Promise<RoomState> {
    let code = generateRoomCode();
    let tries = 0;
    while (readRoom(code) && tries < 10) {
      code = generateRoomCode();
      tries++;
    }
    const room = createInitialRoom(code, hostId, hostName, hostAvatar);
    writeRoom(room);
    return room;
  },

  async joinRoom(
    code: string,
    playerId: string,
    playerName: string,
    avatar: AvatarConfig
  ): Promise<RoomState> {
    const norm = normalizeCode(code);
    const room = readRoom(norm);
    if (!room) {
      throw new Error("No existe ninguna sala con ese código.");
    }

    const existing = room.players[playerId];
    if (!existing && Object.keys(room.players).length >= MAX_PLAYERS) {
      throw new Error(`La sala está llena (máximo ${MAX_PLAYERS} jugadores).`);
    }
    const updated: RoomState = {
      ...room,
      players: {
        ...room.players,
        [playerId]: {
          id: playerId,
          name: playerName.trim(),
          avatar: normalizeAvatar(avatar),
          isHost: existing?.isHost ?? room.hostId === playerId,
          isBot: false,
          joinedAt: existing?.joinedAt ?? Date.now(),
          redScreenCount: existing?.redScreenCount ?? 0,
        },
      },
    };
    writeRoom(updated);
    return updated;
  },

  async updateSettings(
    code: string,
    patch: Partial<RoomSettings>
  ): Promise<void> {
    const room = readRoom(code);
    if (!room) return;
    writeRoom(applyUpdateSettings(room, patch));
  },

  async toggleQuestionDisabled(
    code: string,
    questionId: string
  ): Promise<void> {
    const room = readRoom(code);
    if (!room) return;
    writeRoom(applyToggleQuestionDisabled(room, questionId));
  },

  async addCustomQuestion(
    code: string,
    level: DifficultyLevel,
    text: string
  ): Promise<void> {
    const room = readRoom(code);
    if (!room) return;
    writeRoom(applyAddCustomQuestion(room, level, text));
  },

  async removeCustomQuestion(
    code: string,
    questionId: string
  ): Promise<void> {
    const room = readRoom(code);
    if (!room) return;
    writeRoom(applyRemoveCustomQuestion(room, questionId));
  },

  async startRound(code: string): Promise<void> {
    const room = readRoom(code);
    if (!room) return;
    const next = applyStartRound(room);
    writeRoom(next);
    scheduleBotVotes(next);
  },

  async castVote(
    code: string,
    voterId: string,
    targetId: string
  ): Promise<void> {
    const room = readRoom(code);
    if (!room) return;
    const next = applyVote(room, voterId, targetId);
    if (next.phase !== "voting") {
      clearBotTimers(code);
    }
    writeRoom(next);
  },

  async triggerRevealEarly(code: string): Promise<void> {
    const room = readRoom(code);
    if (!room || room.phase !== "voting") return;
    clearBotTimers(code);
    writeRoom(applyTransitionToCountdown(room));
  },

  async finishCountdown(code: string): Promise<void> {
    const room = readRoom(code);
    if (!room || room.phase !== "countdown") return;
    writeRoom(applyFinishCountdown(room));
  },

  async returnToLobby(code: string): Promise<void> {
    const room = readRoom(code);
    if (!room) return;
    clearBotTimers(code);
    writeRoom(applyReturnToLobby(room));
  },

  async leaveRoom(code: string, playerId: string): Promise<void> {
    const room = readRoom(code);
    if (!room || !room.players[playerId]) return;
    const nextPlayers = { ...room.players };
    delete nextPlayers[playerId];

    const remainingHumans = Object.values(nextPlayers).filter((p) => !p.isBot);
    let nextHostId = room.hostId;
    if (room.hostId === playerId && remainingHumans.length > 0) {
      remainingHumans.sort((a, b) => a.joinedAt - b.joinedAt);
      nextHostId = remainingHumans[0].id;
      nextPlayers[nextHostId] = { ...nextPlayers[nextHostId], isHost: true };
    }

    writeRoom({
      ...room,
      hostId: nextHostId,
      players: nextPlayers,
    });
  },

  async addDemoBot(code: string): Promise<void> {
    const room = readRoom(code);
    if (!room) return;
    if (Object.keys(room.players).length >= MAX_PLAYERS) return;
    const existingNames = new Set(
      Object.values(room.players).map((p) => p.name)
    );
    const preset =
      DEMO_BOTS.find((b) => !existingNames.has(b.name)) ??
      DEMO_BOTS[Math.floor(Math.random() * DEMO_BOTS.length)];

    const botId = `bot_${generatePlayerId()}`;
    const botName = existingNames.has(preset.name)
      ? `${preset.name} ${Object.keys(room.players).length + 1}`
      : preset.name;

    writeRoom({
      ...room,
      players: {
        ...room.players,
        [botId]: {
          id: botId,
          name: botName,
          avatar: normalizeAvatar(preset.avatar),
          isHost: false,
          isBot: true,
          joinedAt: Date.now(),
          redScreenCount: 0,
        },
      },
    });
  },

  async triggerPairEvent(
    code: string,
    actorAId?: string,
    actorBId?: string,
    kind?: PairEventKind
  ): Promise<void> {
    const room = readRoom(code);
    if (!room) return;
    const next = applyTriggerPairEvent(room, actorAId, actorBId, kind);
    if (next !== room) {
      writeRoom(next);
    }
  },

  subscribeRoom(code: string, callback: Listener): () => void {
    const norm = normalizeCode(code);
    getChannel();

    let set = listeners.get(norm);
    if (!set) {
      set = new Set();
      listeners.set(norm, set);
    }
    set.add(callback);

    const onStorage = (e: StorageEvent) => {
      if (e.key === STORAGE_PREFIX + norm) {
        callback(readRoom(norm));
      }
    };
    window.addEventListener("storage", onStorage);

    const initTimer = window.setTimeout(() => {
      callback(readRoom(norm));
    }, 0);

    return () => {
      window.clearTimeout(initTimer);
      window.removeEventListener("storage", onStorage);
      set?.delete(callback);
    };
  },
};
