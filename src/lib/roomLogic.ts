import { pickNextQuestion } from "@/data/questions";
import { DEFAULT_AVATAR } from "@/lib/avatarPresets";
import {
  MAX_CUSTOM_QUESTIONS,
  MAX_DISABLED_QUESTIONS,
  sanitizePlayerName,
  sanitizeQuestionText,
  sanitizeSelfieDataUrl,
} from "@/lib/security";
import {
  MAX_PLAYERS,
  type AvatarConfig,
  type DifficultyLevel,
  type PairEventKind,
  type Player,
  type Question,
  type RoomPairEvent,
  type RoomSettings,
  type RoomState,
  type RoundReveal,
} from "@/types/game";

const ROOM_CODE_ALPHABET = "ABCDEFGHJKMNPQRSTUVWXYZ23456789";

export function generateRoomCode(): string {
  let code = "";
  for (let i = 0; i < 4; i++) {
    code +=
      ROOM_CODE_ALPHABET[
        Math.floor(Math.random() * ROOM_CODE_ALPHABET.length)
      ];
  }
  return code;
}

export function generatePlayerId(): string {
  if (
    typeof crypto !== "undefined" &&
    typeof crypto.randomUUID === "function"
  ) {
    return crypto.randomUUID().slice(0, 12);
  }
  return `p_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 8)}`;
}

export function normalizeCode(raw: string): string {
  return raw
    .toUpperCase()
    .replace(/[^A-Z0-9]/g, "")
    .slice(0, 4);
}

function toStringArray(raw: unknown): string[] {
  if (Array.isArray(raw)) return raw;
  if (raw && typeof raw === "object") {
    return Object.values(raw as Record<string, string>);
  }
  return [];
}

function toQuestionArray(raw: unknown): Question[] {
  if (Array.isArray(raw)) return raw;
  if (raw && typeof raw === "object") {
    return Object.values(raw as Record<string, Question>);
  }
  return [];
}

export function normalizeAvatar(raw?: Partial<AvatarConfig>): AvatarConfig {
  return {
    ...DEFAULT_AVATAR,
    ...(raw ?? {}),
    selfieDataUrl: sanitizeSelfieDataUrl(raw?.selfieDataUrl),
  };
}

/**
 * Normalizes data read back from Firebase Realtime Database (which strips empty
 * objects and may serialize arrays as keyed objects).
 */
export function normalizeRoomState(raw: unknown): RoomState | null {
  if (!raw || typeof raw !== "object") return null;
  const r = raw as Partial<RoomState>;
  if (!r.code || !r.hostId) return null;

  const rawPlayers = (r.players ?? {}) as Record<string, Player>;
  const players: Record<string, Player> = {};
  for (const [id, p] of Object.entries(rawPlayers)) {
    if (!p) continue;
    players[id] = {
      ...p,
      id,
      name: sanitizePlayerName(p.name) || "Jugador",
      isBot: Boolean(p.isBot),
      redScreenCount:
        typeof p.redScreenCount === "number" ? p.redScreenCount : 0,
      avatar: normalizeAvatar(p.avatar),
    };
  }

  let reveal: RoundReveal | null = null;
  if (r.reveal) {
    reveal = {
      winnerIds: toStringArray(r.reveal.winnerIds),
      maxVotes: r.reveal.maxVotes ?? 0,
      tallies: r.reveal.tallies ?? {},
      totalVotes: r.reveal.totalVotes ?? 0,
      noVotes: Boolean(r.reveal.noVotes),
      reactionStyle:
        r.reveal.reactionStyle === 1 || r.reveal.reactionStyle === 2
          ? r.reveal.reactionStyle
          : 0,
    };
  }

  let activePairEvent: RoomPairEvent | null = null;
  if (
    r.activePairEvent &&
    r.activePairEvent.actorAId &&
    r.activePairEvent.actorBId &&
    players[r.activePairEvent.actorAId] &&
    players[r.activePairEvent.actorBId]
  ) {
    activePairEvent = {
      id: r.activePairEvent.id ?? `pe_${r.activePairEvent.startedAt ?? 0}`,
      kind: r.activePairEvent.kind ?? "greet",
      actorAId: r.activePairEvent.actorAId,
      actorBId: r.activePairEvent.actorBId,
      startedAt: r.activePairEvent.startedAt ?? Date.now(),
      durationMs: r.activePairEvent.durationMs ?? 16000,
    };
  }

  return {
    code: r.code,
    hostId: r.hostId,
    createdAt: r.createdAt ?? Date.now(),
    phase: r.phase ?? "lobby",
    roundNumber: r.roundNumber ?? 0,
    settings: {
      difficulty: r.settings?.difficulty ?? "normal",
      allowSelfVote: r.settings?.allowSelfVote ?? false,
      timerSeconds: r.settings?.timerSeconds ?? 30,
    },
    themeChangedAt: r.themeChangedAt ?? null,
    activePairEvent,
    players,
    currentQuestion: r.currentQuestion ?? null,
    usedQuestionIds: toStringArray(r.usedQuestionIds),
    disabledQuestionIds: toStringArray(r.disabledQuestionIds),
    customQuestions: toQuestionArray(r.customQuestions),
    votes: r.votes ?? {},
    roundStartedAt: r.roundStartedAt ?? null,
    countdownStartedAt: r.countdownStartedAt ?? null,
    reveal,
  };
}

export function createInitialRoom(
  code: string,
  hostId: string,
  hostName: string,
  hostAvatar: AvatarConfig
): RoomState {
  const now = Date.now();
  return {
    code,
    hostId,
    createdAt: now,
    phase: "lobby",
    roundNumber: 0,
    settings: {
      difficulty: "normal",
      allowSelfVote: false,
      timerSeconds: 30,
    },
    themeChangedAt: null,
    activePairEvent: null,
    players: {
      [hostId]: {
        id: hostId,
        name: sanitizePlayerName(hostName) || "Anfitrión",
        avatar: normalizeAvatar(hostAvatar),
        isHost: true,
        isBot: false,
        joinedAt: now,
        redScreenCount: 0,
      },
    },
    currentQuestion: null,
    usedQuestionIds: [],
    disabledQuestionIds: [],
    customQuestions: [],
    votes: {},
    roundStartedAt: null,
    countdownStartedAt: null,
    reveal: null,
  };
}

export function computeReveal(
  votes: Record<string, string>,
  players: Record<string, Player>,
  roundNumber: number
): RoundReveal {
  const tallies: Record<string, number> = {};
  let totalVotes = 0;

  for (const targetId of Object.values(votes)) {
    if (!players[targetId]) continue;
    tallies[targetId] = (tallies[targetId] ?? 0) + 1;
    totalVotes += 1;
  }

  const counts = Object.values(tallies);
  const maxVotes = counts.length > 0 ? Math.max(...counts) : 0;
  const reactionStyle = (((roundNumber - 1) % 3) + 3) % 3 as 0 | 1 | 2;

  if (maxVotes === 0) {
    return {
      winnerIds: [],
      maxVotes: 0,
      tallies,
      totalVotes: 0,
      noVotes: true,
      reactionStyle,
    };
  }

  const winnerIds = Object.entries(tallies)
    .filter(([, count]) => count === maxVotes)
    .map(([id]) => id);

  return {
    winnerIds,
    maxVotes,
    tallies,
    totalVotes,
    noVotes: false,
    reactionStyle,
  };
}

export function applyStartRound(room: RoomState): RoomState {
  const { question, nextUsedIds } = pickNextQuestion(
    room.settings.difficulty,
    room.usedQuestionIds,
    room.disabledQuestionIds,
    room.customQuestions
  );

  return {
    ...room,
    phase: "voting",
    roundNumber: room.roundNumber + 1,
    activePairEvent: null,
    currentQuestion: question,
    usedQuestionIds: nextUsedIds,
    votes: {},
    roundStartedAt: Date.now(),
    countdownStartedAt: null,
    reveal: null,
  };
}

export function applyTransitionToCountdown(room: RoomState): RoomState {
  if (room.phase !== "voting") return room;

  const reveal = computeReveal(room.votes, room.players, room.roundNumber);
  const updatedPlayers: Record<string, Player> = { ...room.players };

  for (const winnerId of reveal.winnerIds) {
    if (updatedPlayers[winnerId]) {
      updatedPlayers[winnerId] = {
        ...updatedPlayers[winnerId],
        redScreenCount: (updatedPlayers[winnerId].redScreenCount ?? 0) + 1,
      };
    }
  }

  return {
    ...room,
    phase: "countdown",
    players: updatedPlayers,
    countdownStartedAt: Date.now(),
    reveal,
  };
}

export function applyVote(
  room: RoomState,
  voterId: string,
  targetId: string
): RoomState {
  if (room.phase !== "voting") return room;
  if (!room.players[voterId] || !room.players[targetId]) return room;
  if (!room.settings.allowSelfVote && voterId === targetId) return room;

  const nextVotes = {
    ...room.votes,
    [voterId]: targetId,
  };

  const nextRoom: RoomState = {
    ...room,
    votes: nextVotes,
  };

  const totalPlayers = Object.keys(room.players).length;
  const votedPlayers = Object.keys(nextVotes).filter((id) =>
    Boolean(room.players[id])
  ).length;

  if (totalPlayers > 0 && votedPlayers >= totalPlayers) {
    return applyTransitionToCountdown(nextRoom);
  }

  return nextRoom;
}

export function applyFinishCountdown(room: RoomState): RoomState {
  if (room.phase !== "countdown") return room;
  return {
    ...room,
    phase: "reveal",
  };
}

export function applyUpdateSettings(
  room: RoomState,
  patch: Partial<RoomSettings>
): RoomState {
  const difficultyChanged =
    Boolean(patch.difficulty) && patch.difficulty !== room.settings.difficulty;

  return {
    ...room,
    settings: {
      ...room.settings,
      ...patch,
    },
    themeChangedAt: difficultyChanged ? Date.now() : room.themeChangedAt,
  };
}

export function applyToggleQuestionDisabled(
  room: RoomState,
  questionId: string
): RoomState {
  const exists = room.disabledQuestionIds.includes(questionId);
  if (!exists && room.disabledQuestionIds.length >= MAX_DISABLED_QUESTIONS) {
    return room;
  }
  const nextDisabled = exists
    ? room.disabledQuestionIds.filter((id) => id !== questionId)
    : [...room.disabledQuestionIds, questionId];

  return {
    ...room,
    disabledQuestionIds: nextDisabled,
  };
}

export function applyAddCustomQuestion(
  room: RoomState,
  level: DifficultyLevel,
  text: string
): RoomState {
  if (room.customQuestions.length >= MAX_CUSTOM_QUESTIONS) return room;
  const cleaned = sanitizeQuestionText(text);
  if (cleaned.length < 6) return room;
  const nextQuestion: Question = {
    id: `custom_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 5)}`,
    level,
    text: cleaned,
    isCustom: true,
  };
  return {
    ...room,
    customQuestions: [...room.customQuestions, nextQuestion],
  };
}

export function applyRemoveCustomQuestion(
  room: RoomState,
  questionId: string
): RoomState {
  return {
    ...room,
    customQuestions: room.customQuestions.filter((q) => q.id !== questionId),
    disabledQuestionIds: room.disabledQuestionIds.filter(
      (id) => id !== questionId
    ),
  };
}

export function applyReturnToLobby(room: RoomState): RoomState {
  return {
    ...room,
    phase: "lobby",
    activePairEvent: null,
    currentQuestion: null,
    votes: {},
    roundStartedAt: null,
    countdownStartedAt: null,
    reveal: null,
  };
}

const PAIR_KINDS: PairEventKind[] = ["greet", "kiss", "exes", "secret", "cards"];

// Rare Tomodachi pair event timing: ~3-minute cadence & 16-second cutscene duration!
export const PAIR_EVENT_INTERVAL_MS = 180_000;
export const PAIR_EVENT_DURATION_MS = 16_000;
const MIN_PAIR_COOLDOWN_MS = 155_000;

export function applyTriggerPairEvent(
  room: RoomState,
  actorAId?: string,
  actorBId?: string,
  preferredKind?: PairEventKind
): RoomState {
  if (room.phase !== "lobby") return room;
  const ids = Object.keys(room.players);
  if (ids.length < 2) return room;

  const now = Date.now();
  // Keep pair interactions rare (~every 3 minutes) so they feel like a special Tomodachi event!
  if (
    room.activePairEvent &&
    now - room.activePairEvent.startedAt < MIN_PAIR_COOLDOWN_MS
  ) {
    return room;
  }

  let a = actorAId && room.players[actorAId] ? actorAId : "";
  let b = actorBId && room.players[actorBId] && actorBId !== a ? actorBId : "";

  if (!a) {
    // Prefer picking a real human player ~70% of the time so humans experience private cutscenes often!
    const humans = ids.filter((id) => !room.players[id].isBot);
    if (humans.length > 0 && Math.random() < 0.72) {
      a = humans[Math.floor(Math.random() * humans.length)];
    } else {
      a = ids[Math.floor(Math.random() * ids.length)];
    }
  }

  if (!b) {
    const others = ids.filter((id) => id !== a);
    b = others[Math.floor(Math.random() * others.length)];
  }

  const kind =
    preferredKind ?? PAIR_KINDS[Math.floor(Math.random() * PAIR_KINDS.length)];

  return {
    ...room,
    activePairEvent: {
      id: `pair_${now.toString(36)}_${Math.random().toString(36).slice(2, 5)}`,
      kind,
      actorAId: a,
      actorBId: b,
      startedAt: now,
      durationMs: PAIR_EVENT_DURATION_MS,
    },
  };
}

export { MAX_PLAYERS };
