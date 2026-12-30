"use client";

import {
  get,
  onValue,
  ref,
  runTransaction,
  set,
  update,
} from "firebase/database";
import { ensureFirebaseAuth, getFirebaseDb } from "@/lib/firebase";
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
  generateRoomCode,
  normalizeAvatar,
  normalizeCode,
  normalizeRoomState,
} from "@/lib/roomLogic";
import {
  assertRateLimit,
  sanitizePlayerId,
  sanitizePlayerName,
} from "@/lib/security";
import type {
  AvatarConfig,
  DifficultyLevel,
  PairEventKind,
  RoomSettings,
  RoomState,
} from "@/types/game";

function roomRef(code: string) {
  const db = getFirebaseDb();
  if (!db) {
    throw new Error("Firebase Realtime Database no está configurado.");
  }
  const norm = normalizeCode(code);
  if (norm.length !== 4) {
    throw new Error("Código de sala inválido.");
  }
  return ref(db, `rooms/${norm}`);
}

export const firebaseRoomService = {
  async roomExists(code: string): Promise<boolean> {
    assertRateLimit("roomExists", 15, 60_000);
    await ensureFirebaseAuth();
    const snap = await get(roomRef(code));
    return snap.exists();
  },

  async createRoom(
    hostId: string,
    hostName: string,
    hostAvatar: AvatarConfig
  ): Promise<RoomState> {
    assertRateLimit("createRoom", 4, 60_000);
    const safeHostId = sanitizePlayerId(hostId);
    const safeHostName = sanitizePlayerName(hostName);
    if (safeHostName.length < 2) {
      throw new Error("Pon un nombre de al menos 2 letras.");
    }
    await ensureFirebaseAuth();

    let code = generateRoomCode();
    for (let i = 0; i < 8; i++) {
      const snap = await get(roomRef(code));
      if (!snap.exists()) break;
      code = generateRoomCode();
    }

    const room = createInitialRoom(code, safeHostId, safeHostName, hostAvatar);
    await set(roomRef(code), room);
    return room;
  },

  async joinRoom(
    code: string,
    playerId: string,
    playerName: string,
    avatar: AvatarConfig
  ): Promise<RoomState> {
    assertRateLimit("joinRoom", 8, 60_000);
    const norm = normalizeCode(code);
    if (norm.length !== 4) {
      throw new Error("Código de sala inválido.");
    }
    const safePlayerId = sanitizePlayerId(playerId);
    const safePlayerName = sanitizePlayerName(playerName);
    if (safePlayerName.length < 2) {
      throw new Error("Pon un nombre de al menos 2 letras.");
    }
    await ensureFirebaseAuth();

    const snap = await get(roomRef(norm));
    const room = normalizeRoomState(snap.val());

    if (!room) {
      throw new Error("No existe ninguna sala con ese código.");
    }

    const existing = room.players[safePlayerId];
    if (!existing && Object.keys(room.players).length >= MAX_PLAYERS) {
      throw new Error(`La sala está llena (máximo ${MAX_PLAYERS} jugadores).`);
    }
    const playerData = {
      id: safePlayerId,
      name: safePlayerName,
      avatar: normalizeAvatar(avatar),
      isHost: existing?.isHost ?? room.hostId === safePlayerId,
      isBot: false,
      joinedAt: existing?.joinedAt ?? Date.now(),
      redScreenCount: existing?.redScreenCount ?? 0,
    };

    const db = getFirebaseDb()!;
    await set(ref(db, `rooms/${norm}/players/${safePlayerId}`), playerData);

    return {
      ...room,
      players: {
        ...room.players,
        [safePlayerId]: playerData,
      },
    };
  },

  async updateSettings(
    code: string,
    patch: Partial<RoomSettings>
  ): Promise<void> {
    await runTransaction(roomRef(code), (current) => {
      const room = normalizeRoomState(current);
      if (!room) return current;
      return applyUpdateSettings(room, patch);
    });
  },

  async toggleQuestionDisabled(
    code: string,
    questionId: string
  ): Promise<void> {
    await runTransaction(roomRef(code), (current) => {
      const room = normalizeRoomState(current);
      if (!room) return current;
      return applyToggleQuestionDisabled(room, questionId);
    });
  },

  async addCustomQuestion(
    code: string,
    level: DifficultyLevel,
    text: string
  ): Promise<void> {
    assertRateLimit("addCustomQuestion", 10, 60_000);
    await runTransaction(roomRef(code), (current) => {
      const room = normalizeRoomState(current);
      if (!room) return current;
      return applyAddCustomQuestion(room, level, text);
    });
  },

  async removeCustomQuestion(
    code: string,
    questionId: string
  ): Promise<void> {
    await runTransaction(roomRef(code), (current) => {
      const room = normalizeRoomState(current);
      if (!room) return current;
      return applyRemoveCustomQuestion(room, questionId);
    });
  },

  async startRound(code: string): Promise<void> {
    await runTransaction(roomRef(code), (current) => {
      const room = normalizeRoomState(current);
      if (!room) return current;
      return applyStartRound(room);
    });
  },

  async castVote(
    code: string,
    voterId: string,
    targetId: string
  ): Promise<void> {
    assertRateLimit("castVote", 15, 30_000);
    const safeVoterId = sanitizePlayerId(voterId);
    const safeTargetId = sanitizePlayerId(targetId);
    await runTransaction(roomRef(code), (current) => {
      const room = normalizeRoomState(current);
      if (!room) return current;
      return applyVote(room, safeVoterId, safeTargetId);
    });
  },

  async triggerRevealEarly(code: string): Promise<void> {
    await runTransaction(roomRef(code), (current) => {
      const room = normalizeRoomState(current);
      if (!room || room.phase !== "voting") return current;
      return applyTransitionToCountdown(room);
    });
  },

  async finishCountdown(code: string): Promise<void> {
    await runTransaction(roomRef(code), (current) => {
      const room = normalizeRoomState(current);
      if (!room || room.phase !== "countdown") return current;
      return applyFinishCountdown(room);
    });
  },

  async returnToLobby(code: string): Promise<void> {
    await runTransaction(roomRef(code), (current) => {
      const room = normalizeRoomState(current);
      if (!room) return current;
      return applyReturnToLobby(room);
    });
  },

  async leaveRoom(code: string, playerId: string): Promise<void> {
    const norm = normalizeCode(code);
    const safePlayerId = sanitizePlayerId(playerId);
    const snap = await get(roomRef(norm));
    const room = normalizeRoomState(snap.val());
    if (!room || !room.players[safePlayerId]) return;

    const remaining = Object.values(room.players)
      .filter((p) => p.id !== safePlayerId)
      .sort((a, b) => a.joinedAt - b.joinedAt);

    const db = getFirebaseDb()!;
    const updates: Record<string, unknown> = {
      [`rooms/${norm}/players/${safePlayerId}`]: null,
    };

    if (room.hostId === safePlayerId && remaining.length > 0) {
      const nextHost = remaining[0];
      updates[`rooms/${norm}/hostId`] = nextHost.id;
      updates[`rooms/${norm}/players/${nextHost.id}/isHost`] = true;
    }

    await update(ref(db), updates);
  },

  async addDemoBot(_code: string): Promise<void> {
    // Bots are only used in Local Demo Mode
  },

  async triggerPairEvent(
    code: string,
    actorAId?: string,
    actorBId?: string,
    kind?: PairEventKind
  ): Promise<void> {
    assertRateLimit("triggerPairEvent", 6, 60_000);
    const safeA = actorAId ? sanitizePlayerId(actorAId) : undefined;
    const safeB = actorBId ? sanitizePlayerId(actorBId) : undefined;
    await runTransaction(roomRef(code), (current) => {
      const room = normalizeRoomState(current);
      if (!room) return current;
      return applyTriggerPairEvent(room, safeA, safeB, kind);
    });
  },

  subscribeRoom(
    code: string,
    callback: (room: RoomState | null) => void
  ): () => void {
    return onValue(roomRef(code), (snapshot) => {
      callback(normalizeRoomState(snapshot.val()));
    });
  },
};
