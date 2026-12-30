"use client";

import React, { useRef, useState } from "react";
import { motion } from "framer-motion";
import {
  Camera,
  Check,
  Dices,
  Eye,
  Focus,
  Music,
  RotateCcw,
  RotateCw,
  Shirt,
  Smile,
  Sparkles,
  Trash2,
  User,
  VolumeX,
  X,
  ZoomIn,
  ZoomOut,
} from "lucide-react";
import {
  MiiPreview3D,
  type CameraCommandKind,
} from "@/components/three/MiiPreview3D";
import {
  ACCESSORY_ITEMS,
  BROW_STYLES,
  EYE_COLORS,
  EYE_STYLES,
  FACE_SHAPES,
  HAIR_COLORS,
  HAIR_STYLES,
  MOUTH_STYLES,
  NOSE_STYLES,
  OUTFIT_STYLES,
  PANTS_COLORS,
  SHIRT_COLORS,
  SKIN_TONES,
  createRandomAvatar,
} from "@/lib/avatarPresets";
import { assetUrl } from "@/lib/assetPath";
import { processSelfieFile } from "@/lib/imageUtils";
import {
  isMusicEnabled,
  playCameraTick,
  playCustomizePluck,
  playMiiSpeech,
  playPop,
  playRandomizeJingle,
  playTabSwitch,
  setMusicEnabled,
  unlockAudio,
} from "@/lib/sound";
import type { AvatarConfig } from "@/types/game";

type RailTab = "face" | "eyes" | "mouth" | "hair" | "clothes" | "extras";

interface AvatarCreatorProps {
  mode: "create" | "join";
  roomCode?: string;
  initialName: string;
  initialAvatar: AvatarConfig;
  isSubmitting: boolean;
  error: string | null;
  onBack: () => void;
  onConfirm: (name: string, avatar: AvatarConfig) => void;
}

const RAIL_TABS: { id: RailTab; label: string; icon: React.ReactNode }[] = [
  { id: "face", label: "Cabeza", icon: <User className="w-5 h-5" /> },
  { id: "eyes", label: "Ojos", icon: <Eye className="w-5 h-5" /> },
  { id: "mouth", label: "Cara", icon: <Smile className="w-5 h-5" /> },
  { id: "hair", label: "Pelo", icon: <Sparkles className="w-5 h-5" /> },
  { id: "clothes", label: "Ropa", icon: <Shirt className="w-5 h-5" /> },
  {
    id: "extras",
    label: "Extras",
    icon: <span className="text-base leading-none">👓</span>,
  },
];

export function AvatarCreator({
  mode,
  roomCode,
  initialName,
  initialAvatar,
  isSubmitting,
  error,
  onBack,
  onConfirm,
}: AvatarCreatorProps) {
  const [name, setName] = useState(initialName);
  const [avatar, setAvatar] = useState<AvatarConfig>(initialAvatar);
  const [activeTab, setActiveTab] = useState<RailTab>("eyes");
  const [camCmd, setCamCmd] = useState<{
    kind: CameraCommandKind;
    nonce: number;
  } | null>(null);
  const [selfieError, setSelfieError] = useState<string | null>(null);
  const [localError, setLocalError] = useState<string | null>(null);
  const [musicOn, setMusicOn] = useState<boolean>(() => isMusicEnabled());
  const fileInputRef = useRef<HTMLInputElement>(null);

  const toggleMusic = () => {
    unlockAudio();
    const next = !musicOn;
    setMusicOn(next);
    setMusicEnabled(next);
    if (next) playPop();
  };

  const sendCam = (kind: CameraCommandKind) => {
    unlockAudio();
    playCameraTick();
    setCamCmd((prev) => ({ kind, nonce: (prev?.nonce ?? 0) + 1 }));
  };

  const updateAvatar = (patch: Partial<AvatarConfig>) => {
    unlockAudio();
    playCustomizePluck();
    setAvatar((prev) => ({ ...prev, ...patch }));
  };

  const handleRandomize = () => {
    unlockAudio();
    const next = createRandomAvatar();
    setAvatar(next);
    playRandomizeJingle(name.trim() || next.hairStyle);
  };

  const handleSelfieChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setSelfieError(null);
    try {
      const dataUrl = await processSelfieFile(file);
      updateAvatar({ selfieDataUrl: dataUrl });
      sendCam("face");
    } catch (err) {
      setSelfieError(
        err instanceof Error ? err.message : "No pudimos cargar esa foto."
      );
    } finally {
      e.target.value = "";
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = name.trim();
    if (cleaned.length < 2) {
      setLocalError("Pon un nombre de al menos 2 letras.");
      return;
    }
    setLocalError(null);
    unlockAudio();
    playMiiSpeech(cleaned, "happy");
    onConfirm(cleaned, avatar);
  };

  const toggleAccessory = (
    slot: "eyewear" | "headwear" | "facialHair",
    value: string
  ) => {
    const currentVal = avatar[slot];
    updateAvatar({
      [slot]: currentVal === value ? "none" : value,
    } as Partial<AvatarConfig>);
  };

  const displayedError = localError || error || selfieError;

  return (
    <motion.form
      onSubmit={handleSubmit}
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -12 }}
      transition={{ duration: 0.22 }}
      className="w-full max-w-lg mx-auto flex flex-col gap-2.5 pb-4"
    >
      {/* Top Tomodachi Switch HUD Bar */}
      <div className="flex items-center justify-between gap-2">
        <button
          type="button"
          onClick={() => {
            playPop();
            onBack();
          }}
          className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full bg-white border-2 border-b-[4px] border-[#DFC793] text-[#31251A] font-display font-bold text-xs active:translate-y-[2px] cursor-pointer touch-manipulation"
        >
          <X className="w-4 h-4 text-[#FF7A00]" />
          Salir
        </button>

        <div className="flex items-center gap-1">
          <button
            type="button"
            onClick={() => sendCam("face")}
            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-full bg-white/95 border-2 border-[#E6D09B] text-[#31251A] font-bold text-xs active:scale-95 cursor-pointer touch-manipulation"
            title="Enfocar cara"
          >
            <Focus className="w-3.5 h-3.5 text-[#FF7A00]" />
            Cara
          </button>
          <button
            type="button"
            onClick={() => sendCam("body")}
            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-full bg-white/95 border-2 border-[#E6D09B] text-[#31251A] font-bold text-xs active:scale-95 cursor-pointer touch-manipulation"
            title="Ver cuerpo entero"
          >
            Cuerpo
          </button>
          <button
            type="button"
            onClick={() => sendCam("rotate")}
            className="p-1.5 rounded-full bg-white/95 border-2 border-[#E6D09B] text-[#31251A] active:scale-95 cursor-pointer touch-manipulation"
            title="Girar 90°"
          >
            <RotateCw className="w-3.5 h-3.5 text-[#FF7A00]" />
          </button>
          <button
            type="button"
            onClick={handleRandomize}
            className="p-1.5 rounded-full bg-white/95 border-2 border-[#E6D09B] text-[#31251A] active:scale-95 cursor-pointer touch-manipulation"
            title="Mii aleatorio"
          >
            <Dices className="w-3.5 h-3.5 text-[#FF7A00]" />
          </button>
          <button
            type="button"
            onClick={toggleMusic}
            aria-label={musicOn ? "Silenciar música" : "Activar música"}
            className="p-1.5 rounded-full bg-white/95 border-2 border-[#E6D09B] text-[#31251A] active:scale-95 cursor-pointer touch-manipulation"
            title={musicOn ? "Silenciar música" : "Activar música"}
          >
            {musicOn ? (
              <Music className="w-3.5 h-3.5 text-[#FF7A00]" />
            ) : (
              <VolumeX className="w-3.5 h-3.5 text-[#A38A62]" />
            )}
          </button>
        </div>

        <button
          type="submit"
          disabled={isSubmitting}
          className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-[#FF7A00] border-2 border-b-[4px] border-[#C85A00] text-white font-display font-bold text-xs active:translate-y-[2px] disabled:opacity-50 cursor-pointer touch-manipulation"
        >
          <Check className="w-4 h-4 stroke-[3]" />
          {isSubmitting
            ? "..."
            : mode === "create"
              ? "Crear"
              : `Entrar ${roomCode ?? ""}`}
        </button>
      </div>

      {/* Main Tomodachi Creator Layout: Golden Left Rail + 3D Free-Camera Stage + Pickers */}
      <div className="flex rounded-[26px] overflow-hidden border-[3px] border-[#E8B84A] shadow-[0_6px_0_#D8A334] bg-[#FFF8DF]">
        {/* Golden Left Rail */}
        <div className="w-[58px] shrink-0 bg-[#FFB703] py-2 flex flex-col items-center gap-1 border-r-2 border-[#E69D00]">
          {RAIL_TABS.map((tab) => {
            const active = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => {
                  unlockAudio();
                  playTabSwitch();
                  setActiveTab(tab.id);
                  if (tab.id === "eyes" || tab.id === "mouth") {
                    setCamCmd((prev) => ({
                      kind: "face",
                      nonce: (prev?.nonce ?? 0) + 1,
                    }));
                  } else if (tab.id === "clothes") {
                    setCamCmd((prev) => ({
                      kind: "body",
                      nonce: (prev?.nonce ?? 0) + 1,
                    }));
                  }
                }}
                aria-label={tab.label}
                className={[
                  "w-[50px] ml-auto py-2 flex flex-col items-center justify-center gap-0.5 rounded-l-[15px] transition-colors cursor-pointer touch-manipulation",
                  active
                    ? "bg-[#FFF8DF] text-[#FF7A00] shadow-xs"
                    : "text-white hover:bg-white/15",
                ].join(" ")}
              >
                {tab.icon}
                <span className="text-[9px] font-extrabold leading-none">
                  {tab.label}
                </span>
              </button>
            );
          })}

          <div className="mt-auto pt-1.5 flex flex-col items-center">
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              title="Subir selfie"
              className={[
                "w-10 h-10 rounded-full flex items-center justify-center border-2 transition-transform active:scale-90 cursor-pointer touch-manipulation",
                avatar.selfieDataUrl
                  ? "bg-[#FF7A00] border-white text-white"
                  : "bg-white/25 border-white/70 text-white",
              ].join(" ")}
            >
              <Camera className="w-5 h-5" />
            </button>
            <input
              ref={fileInputRef}
              type="file"
              accept="image/*"
              capture="user"
              onChange={handleSelfieChange}
              className="hidden"
            />
          </div>
        </div>

        {/* Right Workspace */}
        <div className="flex-1 min-w-0 p-3 flex flex-col gap-2.5">
          {/* Interactive Free-Camera 3D Mii Stage */}
          <div className="relative rounded-[20px] bg-gradient-to-b from-[#FFFDF2] to-[#FCE8B2] border-2 border-[#EFE0B4] overflow-hidden">
            <MiiPreview3D
              avatar={avatar}
              height={235}
              interactive
              cameraCommand={camCmd}
            />

            <span className="absolute top-2 left-2.5 px-2 py-0.5 rounded-full bg-white/85 text-[10px] font-extrabold text-[#8A6D43] pointer-events-none">
              Mueve, acerca o gira la cámara 3D
            </span>

            {/* Floating Zoom / Reset Camera Mini Controls */}
            <div className="absolute bottom-2 right-2 flex items-center gap-1">
              <button
                type="button"
                onClick={() => sendCam("zoomIn")}
                aria-label="Acercar cámara"
                className="w-7 h-7 rounded-full bg-white/90 border border-[#E2CA93] text-[#31251A] flex items-center justify-center active:scale-90 cursor-pointer"
              >
                <ZoomIn className="w-3.5 h-3.5 text-[#FF7A00]" />
              </button>
              <button
                type="button"
                onClick={() => sendCam("zoomOut")}
                aria-label="Alejar cámara"
                className="w-7 h-7 rounded-full bg-white/90 border border-[#E2CA93] text-[#31251A] flex items-center justify-center active:scale-90 cursor-pointer"
              >
                <ZoomOut className="w-3.5 h-3.5 text-[#FF7A00]" />
              </button>
              <button
                type="button"
                onClick={() => sendCam("reset")}
                aria-label="Centrar cámara"
                className="w-7 h-7 rounded-full bg-white/90 border border-[#E2CA93] text-[#31251A] flex items-center justify-center active:scale-90 cursor-pointer"
              >
                <RotateCcw className="w-3.5 h-3.5 text-[#6E5338]" />
              </button>
            </div>

            {avatar.selfieDataUrl && (
              <button
                type="button"
                onClick={() => updateAvatar({ selfieDataUrl: null })}
                className="absolute top-2 right-2 inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-[#E11D48] text-white font-bold text-[10px] cursor-pointer active:scale-95"
              >
                <Trash2 className="w-3 h-3" />
                Quitar foto
              </button>
            )}
          </div>

          {/* Name Input (18px >= 16px prevents iOS zoom!) */}
          <input
            type="text"
            value={name}
            onChange={(e) => {
              setName(e.target.value);
              if (localError) setLocalError(null);
            }}
            maxLength={14}
            placeholder="Nombre de tu Mii..."
            autoComplete="nickname"
            enterKeyHint="done"
            className="w-full text-center font-display font-bold text-[18px] leading-tight text-[#31251A] placeholder:text-[#B49C74] bg-white border-[2.5px] border-[#E6CE95] focus:border-[#FF7A00] rounded-full px-4 py-2 outline-none transition-colors"
          />

          {/* Scrollable High-Variety Tomodachi Picker Area */}
          <div className="max-h-[250px] overflow-y-auto pr-0.5 space-y-3">
            {activeTab === "face" && (
              <>
                <div>
                  <p className="text-[11px] font-extrabold uppercase tracking-wider text-[#9A7A4C] mb-1.5">
                    Tono de piel (8 tonos)
                  </p>
                  <div className="grid grid-cols-4 gap-1.5">
                    {SKIN_TONES.map((tone) => {
                      const selected = avatar.skinTone === tone.id;
                      return (
                        <button
                          key={tone.id}
                          type="button"
                          onClick={() => updateAvatar({ skinTone: tone.id })}
                          className={[
                            "p-1.5 rounded-[14px] flex items-center gap-1.5 transition-all cursor-pointer touch-manipulation",
                            selected
                              ? "bg-[#FF7A00] text-white shadow-[0_3px_0_#C85A00]"
                              : "bg-white/90 text-[#5C4630] border border-[#EAD7A7]",
                          ].join(" ")}
                        >
                          <span
                            className="w-6 h-6 rounded-full border-2 border-[#31251A]/20 shrink-0"
                            style={{ backgroundColor: tone.base }}
                          />
                          <span className="text-[10px] font-bold leading-tight truncate">
                            {tone.label}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div>
                  <div className="flex items-center justify-between mb-1.5">
                    <p className="text-[11px] font-extrabold uppercase tracking-wider text-[#9A7A4C]">
                      Forma de cabeza grande
                    </p>
                    <button
                      type="button"
                      onClick={() => updateAvatar({ mole: !avatar.mole })}
                      className={[
                        "px-2.5 py-0.5 rounded-full text-[10px] font-extrabold border cursor-pointer",
                        avatar.mole
                          ? "bg-[#FF7A00] text-white border-[#C85A00]"
                          : "bg-white text-[#6E5338] border-[#EAD7A7]",
                      ].join(" ")}
                    >
                      {avatar.mole ? "✓ Con lunar" : "+ Lunar"}
                    </button>
                  </div>
                  <div className="grid grid-cols-3 gap-1.5">
                    {FACE_SHAPES.map((shape) => {
                      const selected = avatar.faceShape === shape.id;
                      return (
                        <button
                          key={shape.id}
                          type="button"
                          onClick={() => updateAvatar({ faceShape: shape.id })}
                          className={[
                            "py-2 px-1.5 rounded-[14px] font-display font-bold text-xs transition-all cursor-pointer touch-manipulation",
                            selected
                              ? "bg-[#FF7A00] text-white shadow-[0_3px_0_#C85A00]"
                              : "bg-white text-[#4A3826] border border-[#EAD7A7]",
                          ].join(" ")}
                        >
                          {shape.label}
                        </button>
                      );
                    })}
                  </div>
                </div>
              </>
            )}

            {activeTab === "eyes" && (
              <>
                <div>
                  <div className="flex items-center justify-between mb-1.5">
                    <p className="text-[11px] font-extrabold uppercase tracking-wider text-[#9A7A4C]">
                      16 Estilos de Ojos Tomodachi
                    </p>
                    <button
                      type="button"
                      onClick={() => fileInputRef.current?.click()}
                      className="inline-flex items-center gap-1 text-[11px] font-extrabold text-[#FF7A00] cursor-pointer"
                    >
                      <Camera className="w-3.5 h-3.5" />
                      Selfie
                    </button>
                  </div>
                  <div className="grid grid-cols-4 gap-1.5">
                    {EYE_STYLES.map((eye) => {
                      const cur = avatar.eyeStyle ?? "kawaii_lash";
                      const selected =
                        cur === eye.id && !avatar.selfieDataUrl;
                      return (
                        <button
                          key={eye.id}
                          type="button"
                          onClick={() =>
                            updateAvatar({
                              eyeStyle: eye.id,
                              selfieDataUrl: null,
                            })
                          }
                          className={[
                            "py-2 px-1 rounded-[14px] font-display font-bold text-[11px] flex flex-col items-center gap-1 transition-all cursor-pointer touch-manipulation",
                            selected
                              ? "bg-[#FF7A00] text-white shadow-[0_3px_0_#C85A00]"
                              : "bg-white/95 text-[#31251A] border border-[#EAD7A7]",
                          ].join(" ")}
                        >
                          {eye.sprite ? (
                            <img
                              src={assetUrl(`/mii-parts/eyes/${eye.sprite}.png`)}
                              alt=""
                              className="w-8 h-6 object-contain"
                            />
                          ) : (
                            <span className="text-base leading-6">
                              {eye.id === "cat_giant" ? "🐱" : "🤩"}
                            </span>
                          )}
                          <span className="truncate w-full text-center">
                            {eye.label}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div>
                  <p className="text-[11px] font-extrabold uppercase tracking-wider text-[#9A7A4C] mb-1.5">
                    Color de ojos
                  </p>
                  <div className="flex flex-wrap gap-2 justify-between">
                    {EYE_COLORS.map((ec) => {
                      const selected =
                        (avatar.eyeColor ?? "#5B3620") === ec.color;
                      return (
                        <button
                          key={ec.color}
                          type="button"
                          onClick={() => updateAvatar({ eyeColor: ec.color })}
                          title={ec.label}
                          aria-label={ec.label}
                          className={[
                            "w-7 h-7 rounded-full border-[2.5px] transition-transform cursor-pointer touch-manipulation",
                            selected
                              ? "border-[#FF7A00] scale-115 ring-2 ring-white"
                              : "border-white shadow-xs",
                          ].join(" ")}
                          style={{ backgroundColor: ec.color }}
                        />
                      );
                    })}
                  </div>
                </div>
              </>
            )}

            {activeTab === "mouth" && (
              <>
                <div>
                  <p className="text-[11px] font-extrabold uppercase tracking-wider text-[#9A7A4C] mb-1.5">
                    12 Bocas
                  </p>
                  <div className="grid grid-cols-4 gap-1.5">
                    {MOUTH_STYLES.map((m) => {
                      const cur = avatar.mouthStyle ?? "smile_mii";
                      const selected =
                        cur === m.id && !avatar.selfieDataUrl;
                      return (
                        <button
                          key={m.id}
                          type="button"
                          onClick={() =>
                            updateAvatar({
                              mouthStyle: m.id,
                              selfieDataUrl: null,
                            })
                          }
                          className={[
                            "py-2 px-1 rounded-[14px] font-display font-bold text-[11px] transition-all cursor-pointer touch-manipulation",
                            selected
                              ? "bg-[#FF7A00] text-white shadow-[0_3px_0_#C85A00]"
                              : "bg-white/95 text-[#31251A] border border-[#EAD7A7]",
                          ].join(" ")}
                        >
                          {m.label}
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div>
                  <p className="text-[11px] font-extrabold uppercase tracking-wider text-[#9A7A4C] mb-1.5">
                    Nariz (2D / 3D)
                  </p>
                  <div className="grid grid-cols-3 gap-1.5">
                    {NOSE_STYLES.map((n) => {
                      const cur = avatar.noseStyle ?? "sketch";
                      const selected = cur === n.id;
                      return (
                        <button
                          key={n.id}
                          type="button"
                          onClick={() => updateAvatar({ noseStyle: n.id })}
                          className={[
                            "py-1.5 px-1 rounded-[13px] font-display font-bold text-[11px] transition-all cursor-pointer touch-manipulation",
                            selected
                              ? "bg-[#FF7A00] text-white shadow-[0_3px_0_#C85A00]"
                              : "bg-white/95 text-[#31251A] border border-[#EAD7A7]",
                          ].join(" ")}
                        >
                          {n.label}
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div>
                  <p className="text-[11px] font-extrabold uppercase tracking-wider text-[#9A7A4C] mb-1.5">
                    Cejas
                  </p>
                  <div className="grid grid-cols-5 gap-1.5">
                    {BROW_STYLES.map((b) => {
                      const cur = avatar.browStyle ?? "arch_soft";
                      const selected = cur === b.id;
                      return (
                        <button
                          key={b.id}
                          type="button"
                          onClick={() => updateAvatar({ browStyle: b.id })}
                          className={[
                            "py-1.5 px-1 rounded-[12px] font-display font-bold text-[10px] transition-all cursor-pointer touch-manipulation",
                            selected
                              ? "bg-[#FF7A00] text-white shadow-[0_2px_0_#C85A00]"
                              : "bg-white/95 text-[#31251A] border border-[#EAD7A7]",
                          ].join(" ")}
                        >
                          {b.label}
                        </button>
                      );
                    })}
                  </div>
                </div>
              </>
            )}

            {activeTab === "hair" && (
              <>
                <div>
                  <p className="text-[11px] font-extrabold uppercase tracking-wider text-[#9A7A4C] mb-1.5">
                    14 Peinados 3D
                  </p>
                  <div className="grid grid-cols-4 gap-1.5">
                    {HAIR_STYLES.map((hair) => {
                      const selected = avatar.hairStyle === hair.id;
                      return (
                        <button
                          key={hair.id}
                          type="button"
                          onClick={() => updateAvatar({ hairStyle: hair.id })}
                          className={[
                            "py-2 px-1 rounded-[14px] font-display font-bold text-[11px] transition-all cursor-pointer touch-manipulation",
                            selected
                              ? "bg-[#FF7A00] text-white shadow-[0_3px_0_#C85A00]"
                              : "bg-white/95 text-[#31251A] border border-[#EAD7A7]",
                          ].join(" ")}
                        >
                          {hair.label}
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div>
                  <p className="text-[11px] font-extrabold uppercase tracking-wider text-[#9A7A4C] mb-1.5">
                    Color de pelo
                  </p>
                  <div className="flex flex-wrap gap-1.5 justify-between">
                    {HAIR_COLORS.map((hc) => {
                      const selected = avatar.hairColor === hc.color;
                      return (
                        <button
                          key={hc.color}
                          type="button"
                          onClick={() => updateAvatar({ hairColor: hc.color })}
                          title={hc.label}
                          aria-label={hc.label}
                          className={[
                            "w-7 h-7 rounded-full border-[2.5px] transition-transform cursor-pointer touch-manipulation",
                            selected
                              ? "border-[#FF7A00] scale-115 ring-2 ring-white"
                              : "border-white shadow-xs",
                          ].join(" ")}
                          style={{ backgroundColor: hc.color }}
                        />
                      );
                    })}
                  </div>
                </div>
              </>
            )}

            {activeTab === "clothes" && (
              <>
                <div>
                  <p className="text-[11px] font-extrabold uppercase tracking-wider text-[#9A7A4C] mb-1.5">
                    Texturas y Ropa Tomodachi
                  </p>
                  <div className="grid grid-cols-3 gap-1.5">
                    {OUTFIT_STYLES.map((outfit) => {
                      const selected = avatar.outfitStyle === outfit.id;
                      return (
                        <button
                          key={outfit.id}
                          type="button"
                          onClick={() =>
                            updateAvatar({ outfitStyle: outfit.id })
                          }
                          className={[
                            "py-2 px-1 rounded-[14px] font-display font-bold text-[11px] transition-all cursor-pointer touch-manipulation",
                            selected
                              ? "bg-[#FF7A00] text-white shadow-[0_3px_0_#C85A00]"
                              : "bg-white/95 text-[#31251A] border border-[#EAD7A7]",
                          ].join(" ")}
                        >
                          {outfit.label}
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div className="flex items-center justify-between gap-2">
                  <span className="text-[11px] font-extrabold text-[#9A7A4C]">
                    Color ropa
                  </span>
                  <div className="flex gap-1.5">
                    {SHIRT_COLORS.map((c) => (
                      <button
                        key={c}
                        type="button"
                        onClick={() => updateAvatar({ shirtColor: c })}
                        aria-label={`Color ropa ${c}`}
                        className={[
                          "w-6 h-6 rounded-full border-2 cursor-pointer touch-manipulation",
                          avatar.shirtColor === c
                            ? "border-[#FF7A00] scale-115"
                            : "border-white shadow-xs",
                        ].join(" ")}
                        style={{ backgroundColor: c }}
                      />
                    ))}
                  </div>
                </div>

                <div className="flex items-center justify-between gap-2">
                  <span className="text-[11px] font-extrabold text-[#9A7A4C]">
                    Pantalón
                  </span>
                  <div className="flex gap-1.5">
                    {PANTS_COLORS.map((c) => (
                      <button
                        key={c}
                        type="button"
                        onClick={() => updateAvatar({ pantsColor: c })}
                        aria-label={`Pantalón ${c}`}
                        className={[
                          "w-6 h-6 rounded-full border-2 cursor-pointer touch-manipulation",
                          avatar.pantsColor === c
                            ? "border-[#FF7A00] scale-115"
                            : "border-white shadow-xs",
                        ].join(" ")}
                        style={{ backgroundColor: c }}
                      />
                    ))}
                  </div>
                </div>
              </>
            )}

            {activeTab === "extras" && (
              <div>
                <div className="flex items-center justify-between mb-1.5">
                  <p className="text-[11px] font-extrabold uppercase tracking-wider text-[#9A7A4C]">
                    Gafas 3D, Barba y Accesorios
                  </p>
                  {(avatar.eyewear !== "none" ||
                    avatar.headwear !== "none" ||
                    avatar.facialHair !== "none") && (
                    <button
                      type="button"
                      onClick={() =>
                        updateAvatar({
                          eyewear: "none",
                          headwear: "none",
                          facialHair: "none",
                        })
                      }
                      className="text-[11px] font-extrabold text-[#E11D48] cursor-pointer"
                    >
                      Quitar todos
                    </button>
                  )}
                </div>

                <div className="grid grid-cols-3 gap-1.5">
                  {ACCESSORY_ITEMS.map((item) => {
                    const selected = avatar[item.slot] === item.value;
                    const emojiMap: Record<string, string> = {
                      rectglasses: "🟦",
                      glasses: "👓",
                      sunglasses: "🕶️",
                      cap: "🧢",
                      crown: "👑",
                      bow: "🎀",
                      goatee: "🧔‍♂️",
                      mustache: "🥸",
                      beard: "🧔",
                    };
                    return (
                      <button
                        key={`${item.slot}-${item.value}`}
                        type="button"
                        onClick={() => toggleAccessory(item.slot, item.value)}
                        className={[
                          "py-2 px-1 rounded-[14px] flex flex-col items-center gap-0.5 transition-all cursor-pointer touch-manipulation",
                          selected
                            ? "bg-[#FF7A00] text-white shadow-[0_3px_0_#C85A00]"
                            : "bg-white/95 text-[#31251A] border border-[#EAD7A7]",
                        ].join(" ")}
                      >
                        <span className="text-lg leading-none">
                          {emojiMap[item.value]}
                        </span>
                        <span className="text-[10px] font-bold leading-none">
                          {item.label}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>
            )}
          </div>
        </div>
      </div>

      {displayedError && (
        <div className="px-4 py-2 rounded-2xl bg-[#FFE4E6] border-2 border-[#FCA5A5] text-[#B91C1C] font-bold text-sm text-center">
          {displayedError}
        </div>
      )}

      <button
        type="submit"
        disabled={isSubmitting}
        className="w-full min-h-[56px] rounded-full bg-[#FF7A00] border-[2.5px] border-b-[6px] border-[#C85A00] text-white font-display font-bold text-lg flex items-center justify-center gap-2 active:translate-y-[4px] active:border-b-[2px] disabled:opacity-50 cursor-pointer touch-manipulation shadow-[0_4px_0_rgba(58,43,29,0.1)]"
      >
        <Check className="w-5 h-5 stroke-[3]" />
        {isSubmitting
          ? "Entrando..."
          : mode === "create"
            ? "¡Listo! Abrir Sala 3D"
            : `¡Listo! Entrar a ${roomCode ?? ""}`}
      </button>
    </motion.form>
  );
}
