"use client";

export const MAX_SELFIE_DATA_URL_LENGTH = 45_000;
export const MAX_CUSTOM_QUESTIONS = 30;
export const MAX_DISABLED_QUESTIONS = 400;

const PLAYER_ID_REGEX = /^[A-Za-z0-9_-]{3,36}$/;
const CONTROL_AND_ZERO_WIDTH_REGEX = /[\u0000-\u001F\u007F\u200B-\u200F\uFEFF]/g;
const SAFE_SELFIE_REGEX = /^data:image\/(jpeg|png|webp);base64,[A-Za-z0-9+/=]+$/i;

const rateLimitBuckets = new Map<string, number[]>();

export function sanitizePlayerId(raw: string): string {
  const cleaned = String(raw ?? "").trim();
  if (!PLAYER_ID_REGEX.test(cleaned)) {
    throw new Error("Identificador de jugador inválido.");
  }
  return cleaned;
}

export function sanitizePlayerName(raw: string): string {
  return String(raw ?? "")
    .replace(CONTROL_AND_ZERO_WIDTH_REGEX, "")
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, 14);
}

export function sanitizeQuestionText(raw: string): string {
  return String(raw ?? "")
    .replace(CONTROL_AND_ZERO_WIDTH_REGEX, "")
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, 120);
}

export function sanitizeSelfieDataUrl(raw: unknown): string | null {
  if (typeof raw !== "string") return null;
  if (raw.length === 0 || raw.length > MAX_SELFIE_DATA_URL_LENGTH) return null;
  return SAFE_SELFIE_REGEX.test(raw) ? raw : null;
}

export function assertRateLimit(
  action: string,
  maxAttempts: number,
  windowMs: number
): void {
  const now = Date.now();
  const prev = rateLimitBuckets.get(action) ?? [];
  const active = prev.filter((ts) => now - ts < windowMs);
  if (active.length >= maxAttempts) {
    throw new Error("Demasiadas peticiones seguidas. Espera unos segundos.");
  }
  active.push(now);
  rateLimitBuckets.set(action, active);
}
