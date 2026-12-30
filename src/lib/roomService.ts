"use client";

import { isFirebaseConfigured } from "@/lib/firebase";
import { firebaseRoomService } from "@/lib/firebaseRoomService";
import { peerRoomService } from "@/lib/peerRoomService";

export const isLiveRealtimeMode = true;

/**
 * Production real-time room service.
 * Uses Firebase Realtime Database when NEXT_PUBLIC_FIREBASE_* env vars are set,
 * or works directly with zero database over encrypted WebRTC P2P (PeerJS).
 */
export const roomService = isFirebaseConfigured
  ? firebaseRoomService
  : peerRoomService;
