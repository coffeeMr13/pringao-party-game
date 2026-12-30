"use client";

import type Peer from "peerjs";
import type { DataConnection } from "peerjs";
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

const PEER_PREFIX = "pringao-p2p-v1-";
const MAX_ACTIVE_CONNECTIONS = MAX_PLAYERS + 4;
const MAX_MSG_BYTES = 60_000;
const MSG_RATE_MAX = 25;
const MSG_RATE_WINDOW_MS = 10_000;
const PROBE_TIMEOUT_MS = 7_500;
const JOIN_TIMEOUT_MS = 8_000;
const HEARTBEAT_MS = 12_000;

const ICE_SERVERS = [
  { urls: "stun:stun.l.google.com:19302" },
  { urls: "stun:stun1.l.google.com:19302" },
];

type ClientMsg =
  | { type: "PROBE" }
  | {
      type: "JOIN";
      playerId: string;
      playerName: string;
      avatar: AvatarConfig;
    }
  | { type: "CAST_VOTE"; targetId: string }
  | { type: "TRIGGER_PAIR"; targetId?: string; kind?: PairEventKind }
  | { type: "FINISH_COUNTDOWN" }
  | { type: "FORCE_REVEAL_TIMEOUT" }
  | { type: "LEAVE" }
  | { type: "PONG" };

type HostMsg =
  | { type: "PROBE_ACK"; exists: boolean; full: boolean }
  | { type: "STATE_SYNC"; room: RoomState }
  | { type: "ERROR"; message: string }
  | { type: "PING" };

type RoomListener = (room: RoomState | null) => void;

const listeners = new Map<string, Set<RoomListener>>();

let activeRole: "none" | "host" | "guest" = "none";
let activeCode: string | null = null;
let currentRoom: RoomState | null = null;

let activePeer: Peer | null = null;
let hostConnections = new Set<DataConnection>();
let connToPlayerId = new Map<DataConnection, string>();
let connMessageTimes = new Map<DataConnection, number[]>();
let heartbeatTimer: number | null = null;

let guestConn: DataConnection | null = null;
let cachedProbe: { code: string; conn: DataConnection } | null = null;

function roomPeerId(code: string): string {
  return `${PEER_PREFIX}${normalizeCode(code)}`;
}

async function createPeerInstance(id?: string): Promise<Peer> {
  const { default: PeerCtor } = await import("peerjs");
  return new Promise<Peer>((resolve, reject) => {
    let settled = false;
    const peer = id
      ? new PeerCtor(id, { config: { iceServers: ICE_SERVERS } })
      : new PeerCtor({ config: { iceServers: ICE_SERVERS } });

    const timer = window.setTimeout(() => {
      if (settled) return;
      settled = true;
      try {
        peer.destroy();
      } catch {
        // Ignore cleanup errors
      }
      reject(new Error("No se pudo conectar al servidor de señalización P2P."));
    }, 9_000);

    peer.once("open", () => {
      if (settled) return;
      settled = true;
      window.clearTimeout(timer);
      resolve(peer);
    });

    peer.once("error", (err) => {
      if (settled) return;
      settled = true;
      window.clearTimeout(timer);
      try {
        peer.destroy();
      } catch {
        // Ignore cleanup errors
      }
      reject(err);
    });
  });
}

function notifySubscribers(code: string, room: RoomState | null): void {
  const norm = normalizeCode(code);
  const subs = listeners.get(norm);
  if (!subs) return;
  const clone = room ? (JSON.parse(JSON.stringify(room)) as RoomState) : null;
  subs.forEach((cb) => cb(clone));
}

function broadcastFromHost(): void {
  if (activeRole !== "host" || !currentRoom || !activeCode) return;
  const payload: HostMsg = { type: "STATE_SYNC", room: currentRoom };
  hostConnections.forEach((conn) => {
    if (conn.open) {
      try {
        conn.send(payload);
      } catch {
        // Ignore broken connection send errors
      }
    }
  });
  notifySubscribers(activeCode, currentRoom);
}

function checkConnRateLimit(conn: DataConnection): boolean {
  const now = Date.now();
  const prev = connMessageTimes.get(conn) ?? [];
  const active = prev.filter((ts) => now - ts < MSG_RATE_WINDOW_MS);
  if (active.length >= MSG_RATE_MAX) {
    return false;
  }
  active.push(now);
  connMessageTimes.set(conn, active);
  return true;
}

function cleanupCachedProbe(): void {
  if (!cachedProbe) return;
  try {
    cachedProbe.conn.close();
  } catch {
    // Ignore
  }
  cachedProbe = null;
}

function teardownAll(): void {
  if (heartbeatTimer !== null && typeof window !== "undefined") {
    window.clearInterval(heartbeatTimer);
    heartbeatTimer = null;
  }
  cleanupCachedProbe();

  hostConnections.forEach((conn) => {
    try {
      conn.close();
    } catch {
      // Ignore
    }
  });
  hostConnections.clear();
  connToPlayerId.clear();
  connMessageTimes.clear();

  if (guestConn) {
    try {
      guestConn.close();
    } catch {
      // Ignore
    }
    guestConn = null;
  }

  if (activePeer) {
    try {
      activePeer.destroy();
    } catch {
      // Ignore
    }
    activePeer = null;
  }

  activeRole = "none";
  activeCode = null;
  currentRoom = null;
}

function removeGuestPlayerFromHost(playerId: string): void {
  if (activeRole !== "host" || !currentRoom) return;
  if (playerId === currentRoom.hostId || !currentRoom.players[playerId]) return;

  const nextPlayers = { ...currentRoom.players };
  delete nextPlayers[playerId];

  const nextVotes = { ...currentRoom.votes };
  delete nextVotes[playerId];

  let nextRoom: RoomState = {
    ...currentRoom,
    players: nextPlayers,
    votes: nextVotes,
  };

  // Re-evaluate vote completion if a player disconnected mid-round so the game never stalls
  if (nextRoom.phase === "voting") {
    const remainingIds = Object.keys(nextRoom.players);
    const votedCount = Object.keys(nextRoom.votes).filter((id) =>
      Boolean(nextRoom.players[id])
    ).length;
    if (remainingIds.length > 0 && votedCount >= remainingIds.length) {
      nextRoom = applyTransitionToCountdown(nextRoom);
    }
  }

  currentRoom = nextRoom;
  broadcastFromHost();
}

function handleHostIncomingMessage(conn: DataConnection, raw: unknown): void {
  if (activeRole !== "host" || !currentRoom) return;

  let serializedLen = 0;
  try {
    serializedLen = JSON.stringify(raw)?.length ?? 0;
  } catch {
    return;
  }
  if (serializedLen === 0 || serializedLen > MAX_MSG_BYTES) {
    try {
      conn.close();
    } catch {
      // Ignore
    }
    return;
  }

  if (!checkConnRateLimit(conn)) {
    try {
      conn.close();
    } catch {
      // Ignore
    }
    return;
  }

  if (!raw || typeof raw !== "object") return;
  const msg = raw as Partial<ClientMsg>;

  if (msg.type === "PROBE") {
    const full = Object.keys(currentRoom.players).length >= MAX_PLAYERS;
    const reply: HostMsg = { type: "PROBE_ACK", exists: true, full };
    conn.send(reply);
    return;
  }

  if (msg.type === "PONG") return;

  if (msg.type === "JOIN") {
    let safePlayerId: string;
    try {
      safePlayerId = sanitizePlayerId(String(msg.playerId ?? ""));
    } catch {
      conn.send({
        type: "ERROR",
        message: "Identificador de jugador inválido.",
      } satisfies HostMsg);
      return;
    }

    if (safePlayerId === currentRoom.hostId) {
      conn.send({
        type: "ERROR",
        message: "Ese identificador ya pertenece al anfitrión.",
      } satisfies HostMsg);
      return;
    }

    const safeName = sanitizePlayerName(String(msg.playerName ?? ""));
    if (safeName.length < 2) {
      conn.send({
        type: "ERROR",
        message: "Pon un nombre de al menos 2 letras.",
      } satisfies HostMsg);
      return;
    }

    const existing = currentRoom.players[safePlayerId];
    if (!existing && Object.keys(currentRoom.players).length >= MAX_PLAYERS) {
      conn.send({
        type: "ERROR",
        message: `La sala está llena (máximo ${MAX_PLAYERS} jugadores).`,
      } satisfies HostMsg);
      return;
    }

    connToPlayerId.set(conn, safePlayerId);
    currentRoom = {
      ...currentRoom,
      players: {
        ...currentRoom.players,
        [safePlayerId]: {
          id: safePlayerId,
          name: safeName,
          avatar: normalizeAvatar(msg.avatar),
          isHost: false,
          isBot: false,
          joinedAt: existing?.joinedAt ?? Date.now(),
          redScreenCount: existing?.redScreenCount ?? 0,
        },
      },
    };
    broadcastFromHost();
    return;
  }

  // Every action below requires a joined, pinned connection identity
  const pinnedId = connToPlayerId.get(conn);
  if (!pinnedId || !currentRoom.players[pinnedId]) return;

  if (msg.type === "CAST_VOTE") {
    let safeTargetId: string;
    try {
      safeTargetId = sanitizePlayerId(String(msg.targetId ?? ""));
    } catch {
      return;
    }
    const next = applyVote(currentRoom, pinnedId, safeTargetId);
    if (next !== currentRoom) {
      currentRoom = next;
      broadcastFromHost();
    }
    return;
  }

  if (msg.type === "TRIGGER_PAIR") {
    const safeTarget =
      typeof msg.targetId === "string"
        ? (() => {
            try {
              return sanitizePlayerId(msg.targetId);
            } catch {
              return undefined;
            }
          })()
        : undefined;
    const next = applyTriggerPairEvent(
      currentRoom,
      pinnedId,
      safeTarget,
      msg.kind
    );
    if (next !== currentRoom) {
      currentRoom = next;
      broadcastFromHost();
    }
    return;
  }

  if (msg.type === "FINISH_COUNTDOWN") {
    if (
      currentRoom.phase === "countdown" &&
      Date.now() - (currentRoom.countdownStartedAt ?? 0) >= 2800
    ) {
      currentRoom = applyFinishCountdown(currentRoom);
      broadcastFromHost();
    }
    return;
  }

  if (msg.type === "FORCE_REVEAL_TIMEOUT") {
    const limit = currentRoom.settings.timerSeconds;
    if (
      currentRoom.phase === "voting" &&
      limit > 0 &&
      currentRoom.roundStartedAt &&
      Date.now() >= currentRoom.roundStartedAt + limit * 1000
    ) {
      currentRoom = applyTransitionToCountdown(currentRoom);
      broadcastFromHost();
    }
    return;
  }

  if (msg.type === "LEAVE") {
    connToPlayerId.delete(conn);
    removeGuestPlayerFromHost(pinnedId);
    try {
      conn.close();
    } catch {
      // Ignore
    }
  }
}

function attachHostListeners(peer: Peer): void {
  peer.on("connection", (conn) => {
    if (hostConnections.size >= MAX_ACTIVE_CONNECTIONS) {
      try {
        conn.close();
      } catch {
        // Ignore
      }
      return;
    }

    hostConnections.add(conn);

    conn.on("data", (data) => {
      handleHostIncomingMessage(conn, data);
    });

    const handleDisconnect = () => {
      hostConnections.delete(conn);
      connMessageTimes.delete(conn);
      const pid = connToPlayerId.get(conn);
      connToPlayerId.delete(conn);
      if (pid) {
        removeGuestPlayerFromHost(pid);
      }
    };

    conn.on("close", handleDisconnect);
    conn.on("error", handleDisconnect);
  });

  if (typeof window !== "undefined") {
    if (heartbeatTimer !== null) window.clearInterval(heartbeatTimer);
    heartbeatTimer = window.setInterval(() => {
      hostConnections.forEach((conn) => {
        if (conn.open) {
          try {
            conn.send({ type: "PING" } satisfies HostMsg);
          } catch {
            // Ignore
          }
        }
      });
    }, HEARTBEAT_MS);
  }
}

async function ensureGuestPeer(): Promise<Peer> {
  if (activePeer && !activePeer.destroyed && activeRole !== "host") {
    return activePeer;
  }
  if (activeRole === "host") {
    teardownAll();
  }
  const peer = await createPeerInstance();
  activePeer = peer;
  return peer;
}

function attachGuestMessageStream(code: string, conn: DataConnection): void {
  const norm = normalizeCode(code);
  conn.on("data", (raw) => {
    if (!raw || typeof raw !== "object") return;
    const msg = raw as Partial<HostMsg>;
    if (msg.type === "PING") {
      try {
        conn.send({ type: "PONG" } satisfies ClientMsg);
      } catch {
        // Ignore
      }
      return;
    }
    if (msg.type === "STATE_SYNC" && msg.room) {
      const normalized = normalizeRoomState(msg.room);
      if (normalized) {
        currentRoom = normalized;
        notifySubscribers(norm, normalized);
      }
    }
  });

  const onClose = () => {
    if (guestConn === conn) {
      guestConn = null;
      currentRoom = null;
      activeCode = null;
      activeRole = "none";
      notifySubscribers(norm, null);
    }
  };
  conn.on("close", onClose);
  conn.on("error", onClose);
}

function sendGuestMsg(msg: ClientMsg): void {
  if (guestConn && guestConn.open) {
    try {
      guestConn.send(msg);
    } catch {
      // Ignore send failure
    }
  }
}

function hostMutate(
  code: string,
  fn: (room: RoomState) => RoomState
): void {
  if (activeRole !== "host" || !currentRoom) return;
  if (normalizeCode(code) !== activeCode) return;
  const next = fn(currentRoom);
  if (next !== currentRoom) {
    currentRoom = next;
    broadcastFromHost();
  }
}

export const peerRoomService = {
  async roomExists(code: string): Promise<boolean> {
    assertRateLimit("roomExists", 15, 60_000);
    const norm = normalizeCode(code);
    if (norm.length !== 4) return false;

    cleanupCachedProbe();
    const peer = await ensureGuestPeer();
    const targetId = roomPeerId(norm);

    return new Promise<boolean>((resolve) => {
      let settled = false;
      const finish = (exists: boolean, conn?: DataConnection) => {
        if (settled) return;
        settled = true;
        window.clearTimeout(timer);
        peer.off("error", onPeerErr);
        if (exists && conn) {
          cachedProbe = { code: norm, conn };
        } else if (conn) {
          try {
            conn.close();
          } catch {
            // Ignore
          }
        }
        resolve(exists);
      };

      const onPeerErr = (err: { type?: string }) => {
        if (err?.type === "peer-unavailable") {
          finish(false);
        }
      };
      peer.on("error", onPeerErr);

      const timer = window.setTimeout(() => {
        finish(false, conn);
      }, PROBE_TIMEOUT_MS);

      const conn = peer.connect(targetId, {
        reliable: true,
        serialization: "json",
      });

      const onData = (raw: unknown) => {
        if (
          raw &&
          typeof raw === "object" &&
          (raw as Partial<HostMsg>).type === "PROBE_ACK"
        ) {
          conn.off("data", onData);
          finish(Boolean((raw as { exists?: boolean }).exists), conn);
        }
      };

      conn.on("data", onData);
      conn.once("open", () => {
        try {
          conn.send({ type: "PROBE" } satisfies ClientMsg);
        } catch {
          finish(false, conn);
        }
      });
      conn.once("close", () => finish(false));
      conn.once("error", () => finish(false, conn));
    });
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

    teardownAll();

    let code = "";
    let peer: Peer | null = null;
    for (let attempt = 0; attempt < 6; attempt++) {
      const candidate = generateRoomCode();
      try {
        peer = await createPeerInstance(roomPeerId(candidate));
        code = candidate;
        break;
      } catch (err) {
        const errType = (err as { type?: string })?.type;
        if (errType === "unavailable-id") continue;
        throw new Error(
          "No se pudo abrir la sala P2P. Revisa tu conexión e inténtalo de nuevo."
        );
      }
    }

    if (!peer || !code) {
      throw new Error("No se pudo reservar un código de sala libre.");
    }

    const room = createInitialRoom(code, safeHostId, safeHostName, hostAvatar);
    activePeer = peer;
    activeRole = "host";
    activeCode = code;
    currentRoom = room;
    attachHostListeners(peer);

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

    let conn: DataConnection;
    if (cachedProbe && cachedProbe.code === norm && cachedProbe.conn.open) {
      conn = cachedProbe.conn;
      cachedProbe = null;
    } else {
      cleanupCachedProbe();
      const peer = await ensureGuestPeer();
      conn = peer.connect(roomPeerId(norm), {
        reliable: true,
        serialization: "json",
      });
    }

    const sendJoin = () => {
      conn.send({
        type: "JOIN",
        playerId: safePlayerId,
        playerName: safePlayerName,
        avatar: normalizeAvatar(avatar),
      } satisfies ClientMsg);
    };

    const joinedRoom = await new Promise<RoomState>((resolve, reject) => {
      let settled = false;
      const done = (err?: Error, room?: RoomState) => {
        if (settled) return;
        settled = true;
        window.clearTimeout(timer);
        conn.off("data", onData);
        if (err) {
          try {
            conn.close();
          } catch {
            // Ignore
          }
          reject(err);
        } else if (room) {
          resolve(room);
        }
      };

      const timer = window.setTimeout(() => {
        done(
          new Error(
            "La sala no respondió a tiempo. Comprueba el código e inténtalo de nuevo."
          )
        );
      }, JOIN_TIMEOUT_MS);

      const onData = (raw: unknown) => {
        if (!raw || typeof raw !== "object") return;
        const msg = raw as Partial<HostMsg>;
        if (msg.type === "ERROR") {
          done(new Error(msg.message || "No se pudo entrar a la sala."));
        } else if (msg.type === "STATE_SYNC" && msg.room) {
          const normalized = normalizeRoomState(msg.room);
          if (normalized) done(undefined, normalized);
        }
      };

      conn.on("data", onData);
      conn.once("error", () =>
        done(new Error("No se pudo conectar con la sala."))
      );

      if (conn.open) {
        sendJoin();
      } else {
        conn.once("open", sendJoin);
      }
    });

    guestConn = conn;
    activeRole = "guest";
    activeCode = norm;
    currentRoom = joinedRoom;
    attachGuestMessageStream(norm, conn);

    return joinedRoom;
  },

  async updateSettings(
    code: string,
    patch: Partial<RoomSettings>
  ): Promise<void> {
    hostMutate(code, (room) => applyUpdateSettings(room, patch));
  },

  async toggleQuestionDisabled(
    code: string,
    questionId: string
  ): Promise<void> {
    hostMutate(code, (room) => applyToggleQuestionDisabled(room, questionId));
  },

  async addCustomQuestion(
    code: string,
    level: DifficultyLevel,
    text: string
  ): Promise<void> {
    assertRateLimit("addCustomQuestion", 10, 60_000);
    hostMutate(code, (room) => applyAddCustomQuestion(room, level, text));
  },

  async removeCustomQuestion(
    code: string,
    questionId: string
  ): Promise<void> {
    hostMutate(code, (room) => applyRemoveCustomQuestion(room, questionId));
  },

  async startRound(code: string): Promise<void> {
    hostMutate(code, (room) => applyStartRound(room));
  },

  async castVote(
    code: string,
    voterId: string,
    targetId: string
  ): Promise<void> {
    assertRateLimit("castVote", 15, 30_000);
    const safeVoterId = sanitizePlayerId(voterId);
    const safeTargetId = sanitizePlayerId(targetId);

    if (activeRole === "host") {
      hostMutate(code, (room) => applyVote(room, safeVoterId, safeTargetId));
    } else if (activeRole === "guest") {
      sendGuestMsg({ type: "CAST_VOTE", targetId: safeTargetId });
    }
  },

  async triggerRevealEarly(code: string): Promise<void> {
    if (activeRole === "host") {
      hostMutate(code, (room) =>
        room.phase === "voting" ? applyTransitionToCountdown(room) : room
      );
    } else if (activeRole === "guest") {
      sendGuestMsg({ type: "FORCE_REVEAL_TIMEOUT" });
    }
  },

  async finishCountdown(code: string): Promise<void> {
    if (activeRole === "host") {
      hostMutate(code, (room) =>
        room.phase === "countdown" ? applyFinishCountdown(room) : room
      );
    } else if (activeRole === "guest") {
      sendGuestMsg({ type: "FINISH_COUNTDOWN" });
    }
  },

  async returnToLobby(code: string): Promise<void> {
    hostMutate(code, (room) => applyReturnToLobby(room));
  },

  async leaveRoom(_code: string, _playerId: string): Promise<void> {
    if (activeRole === "guest") {
      sendGuestMsg({ type: "LEAVE" });
    }
    teardownAll();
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

    if (activeRole === "host") {
      hostMutate(code, (room) =>
        applyTriggerPairEvent(room, safeA, safeB, kind)
      );
    } else if (activeRole === "guest") {
      sendGuestMsg({ type: "TRIGGER_PAIR", targetId: safeB, kind });
    }
  },

  subscribeRoom(code: string, callback: RoomListener): () => void {
    const norm = normalizeCode(code);
    let subs = listeners.get(norm);
    if (!subs) {
      subs = new Set();
      listeners.set(norm, subs);
    }
    subs.add(callback);

    if (activeCode === norm && currentRoom) {
      callback(JSON.parse(JSON.stringify(currentRoom)) as RoomState);
    }

    return () => {
      const s = listeners.get(norm);
      if (s) {
        s.delete(callback);
        if (s.size === 0) listeners.delete(norm);
      }
    };
  },
};
