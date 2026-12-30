"use client";

import { isFirebaseConfigured } from "@/lib/firebase";
import { firebaseRoomService } from "@/lib/firebaseRoomService";

export const isLiveRealtimeMode = isFirebaseConfigured;

/**
 * Production real-time room service backed exclusively by Firebase Realtime Database.
 */
export const roomService = firebaseRoomService;
