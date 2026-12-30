"use client";

import { isFirebaseConfigured } from "@/lib/firebase";
import { firebaseRoomService } from "@/lib/firebaseRoomService";
import { localRoomService } from "@/lib/localRoomService";

export const isLiveRealtimeMode = isFirebaseConfigured;

/**
 * Unified real-time room service.
 * Automatically uses Firebase Realtime Database when NEXT_PUBLIC_FIREBASE_*
 * environment variables are configured, or falls back seamlessly to Local Demo
 * Mode (BroadcastChannel + localStorage + optional test bots) for instant setup.
 */
export const roomService = isFirebaseConfigured
  ? firebaseRoomService
  : localRoomService;
