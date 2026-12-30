"use client";

import React, { useId } from "react";
import { motion } from "framer-motion";
import { SKIN_TONES } from "@/lib/avatarPresets";
import type { AvatarConfig, ExpressionId, FaceShapeId } from "@/types/game";

interface TomodachiAvatarProps {
  avatar: AvatarConfig;
  size?: number;
  animateIdle?: boolean;
  panicMode?: boolean;
  className?: string;
}

const INK = "#2B2638";

function getFacePath(shape: FaceShapeId): string {
  switch (shape) {
    case "oval":
      return "M44 74 C44 43 59 30 80 30 C101 30 116 43 116 74 C116 105 100 122 80 122 C60 122 44 105 44 74 Z";
    case "square":
      return "M42 68 C42 40 54 31 80 31 C106 31 118 40 118 68 C118 96 113 118 80 120 C47 118 42 96 42 68 Z";
    case "chubby":
      return "M43 72 C43 44 56 32 80 32 C104 32 117 44 117 72 C122 98 109 121 80 122 C51 121 38 98 43 72 Z";
    case "heart":
    case "elf":
      return "M41 72 C41 44 57 31 80 31 C103 31 119 44 119 72 C119 98 97 120 80 123 C63 120 41 98 41 72 Z";
    case "round":
    default:
      return "M40 76 C40 46 57 32 80 32 C103 32 120 46 120 76 C120 104 103 121 80 121 C57 121 40 104 40 76 Z";
  }
}

function renderBackHair(style: AvatarConfig["hairStyle"], color: string) {
  switch (style) {
    case "long":
    case "hime":
      return (
        <g>
          <path
            d="M32 68 C26 102 28 134 38 144 C46 146 56 138 58 126 L102 126 C104 138 114 146 122 144 C132 134 134 102 128 68 C126 36 108 20 80 20 C52 20 34 36 32 68 Z"
            fill={color}
            stroke={INK}
            strokeWidth="3.5"
            strokeLinejoin="round"
          />
        </g>
      );
    case "bob":
    case "wavy":
      return (
        <path
          d={
            style === "wavy"
              ? "M34 68 C30 92 33 114 26 122 C36 126 46 123 52 118 L108 118 C114 123 124 126 134 122 C127 114 130 92 126 68 C124 38 108 22 80 22 C52 22 36 38 34 68 Z"
              : "M34 68 C31 94 35 114 48 119 L112 119 C125 114 129 94 126 68 C124 38 108 22 80 22 C52 22 36 38 34 68 Z"
          }
          fill={color}
          stroke={INK}
          strokeWidth="3.5"
          strokeLinejoin="round"
        />
      );
    case "braids":
      return (
        <g fill={color} stroke={INK} strokeWidth="3.3" strokeLinejoin="round">
          {/* Left braid */}
          <ellipse cx="36" cy="96" rx="10" ry="11" />
          <ellipse cx="34" cy="112" rx="9" ry="10" />
          <ellipse cx="33" cy="126" rx="7.5" ry="8.5" />
          <path d="M29 133 L24 144 L37 139 Z" />
          {/* Right braid */}
          <ellipse cx="124" cy="96" rx="10" ry="11" />
          <ellipse cx="126" cy="112" rx="9" ry="10" />
          <ellipse cx="127" cy="126" rx="7.5" ry="8.5" />
          <path d="M131 133 L136 144 L123 139 Z" />
        </g>
      );
    case "buns":
      return (
        <g fill={color} stroke={INK} strokeWidth="3.5">
          <circle cx="42" cy="34" r="17" />
          <circle cx="118" cy="34" r="17" />
        </g>
      );
    case "curls":
    case "afro":
      return (
        <g fill={color} stroke={INK} strokeWidth="3.5">
          <circle cx="80" cy="54" r={style === "curls" ? "40" : "46"} />
          <circle cx="43" cy="66" r={style === "curls" ? "20" : "24"} />
          <circle cx="117" cy="66" r={style === "curls" ? "20" : "24"} />
          <circle cx="52" cy="36" r="21" />
          <circle cx="108" cy="36" r="21" />
          <circle cx="80" cy="28" r="23" />
          <circle cx="80" cy="54" r={style === "curls" ? "37" : "43"} stroke="none" />
          <circle cx="45" cy="66" r={style === "curls" ? "17" : "21"} stroke="none" />
          <circle cx="115" cy="66" r={style === "curls" ? "17" : "21"} stroke="none" />
          <circle cx="53" cy="38" r="18" stroke="none" />
          <circle cx="107" cy="38" r="18" stroke="none" />
          <circle cx="80" cy="30" r="20" stroke="none" />
        </g>
      );
    case "pigtails":
      return (
        <g>
          {/* Left pigtail */}
          <path
            d="M38 62 C20 56 12 74 16 96 C20 112 31 114 38 102"
            fill={color}
            stroke={INK}
            strokeWidth="3.5"
            strokeLinejoin="round"
          />
          <circle cx="37" cy="65" r="5" fill="#FF6B9D" stroke={INK} strokeWidth="2.5" />
          {/* Right pigtail */}
          <path
            d="M122 62 C140 56 148 74 144 96 C140 112 129 114 122 102"
            fill={color}
            stroke={INK}
            strokeWidth="3.5"
            strokeLinejoin="round"
          />
          <circle cx="123" cy="65" r="5" fill="#FF6B9D" stroke={INK} strokeWidth="2.5" />
        </g>
      );
    default:
      return null;
  }
}

function renderFrontHair(style: AvatarConfig["hairStyle"], color: string) {
  switch (style) {
    case "bald":
      return (
        <path
          d="M64 42 C70 37 82 36 90 40"
          fill="none"
          stroke="white"
          strokeWidth="4"
          strokeLinecap="round"
          opacity="0.7"
        />
      );
    case "slick":
      return (
        <path
          d="M42 63 C42 40 58 27 80 27 C102 27 118 40 118 63 C112 49 98 43 80 43 C62 43 48 49 42 63 Z"
          fill={color}
          stroke={INK}
          strokeWidth="3.4"
          strokeLinejoin="round"
        />
      );
    case "emo":
      return (
        <g>
          <path
            d="M36 72 C36 39 54 21 82 21 L94 12 L100 23 L118 18 L112 31 L128 38 L116 49 L121 73 C106 67 85 57 62 48 C52 54 43 62 36 72 Z"
            fill={color}
            stroke={INK}
            strokeWidth="3.5"
            strokeLinejoin="round"
          />
          <path
            d="M72 34 L88 41"
            stroke="white"
            strokeWidth="3"
            strokeLinecap="round"
            opacity="0.28"
          />
        </g>
      );
    case "spiky":
      return (
        <g>
          <path
            d="M39 67 C37 46 47 32 58 29 L53 19 L70 25 L80 12 L91 25 L108 18 L103 30 C115 34 123 47 121 67 C115 56 108 50 99 54 L94 45 L80 54 L67 45 L61 54 C52 50 45 56 39 67 Z"
            fill={color}
            stroke={INK}
            strokeWidth="3.5"
            strokeLinejoin="round"
          />
          <path
            d="M64 34 Q80 28 96 34"
            fill="none"
            stroke="white"
            strokeWidth="3"
            strokeLinecap="round"
            opacity="0.28"
          />
        </g>
      );
    case "pompadour":
      return (
        <g>
          <path
            d="M40 69 C38 48 45 34 55 29 C50 18 65 9 87 12 C108 15 123 29 120 50 C119 58 119 64 120 69 C114 55 103 48 85 48 C65 48 49 54 40 69 Z"
            fill={color}
            stroke={INK}
            strokeWidth="3.5"
            strokeLinejoin="round"
          />
          <path
            d="M65 25 C77 20 96 22 106 31"
            fill="none"
            stroke="white"
            strokeWidth="3.5"
            strokeLinecap="round"
            opacity="0.32"
          />
        </g>
      );
    case "wavy":
    case "braids":
    case "bob":
    case "long":
    case "buns":
      return (
        <g>
          <path
            d="M38 72 C39 40 56 26 80 26 C104 26 121 40 122 72 C114 60 107 52 96 47 C90 54 78 57 65 55 C54 54 45 61 38 72 Z"
            fill={color}
            stroke={INK}
            strokeWidth="3.5"
            strokeLinejoin="round"
          />
          <path
            d="M60 36 Q80 30 100 36"
            fill="none"
            stroke="white"
            strokeWidth="3"
            strokeLinecap="round"
            opacity="0.25"
          />
        </g>
      );
    case "hime":
      return (
        <g>
          <path
            d="M38 92 C37 52 49 24 80 24 C111 24 123 52 122 92 L113 92 L113 58 L47 58 L47 92 Z"
            fill={color}
            stroke={INK}
            strokeWidth="3.5"
            strokeLinejoin="round"
          />
          <path
            d="M58 36 Q80 31 102 36"
            fill="none"
            stroke="white"
            strokeWidth="3"
            strokeLinecap="round"
            opacity="0.25"
          />
        </g>
      );
    case "pigtails":
      return (
        <g>
          <path
            d="M39 70 C39 40 55 25 80 25 C105 25 121 40 121 70 L114 58 L108 62 L98 55 L92 61 L80 54 L68 61 L62 55 L52 62 L46 58 Z"
            fill={color}
            stroke={INK}
            strokeWidth="3.5"
            strokeLinejoin="round"
          />
          <path
            d="M61 36 Q80 31 99 36"
            fill="none"
            stroke="white"
            strokeWidth="3"
            strokeLinecap="round"
            opacity="0.26"
          />
        </g>
      );
    case "curls":
    case "afro":
      return (
        <path
          d="M44 59 C52 47 66 43 80 43 C94 43 108 47 116 59 C108 53 96 50 80 50 C64 50 52 53 44 59 Z"
          fill={color}
          stroke={INK}
          strokeWidth="3"
          strokeLinejoin="round"
        />
      );
  }
}

function renderExpression(expression: ExpressionId, panicMode: boolean) {
  if (panicMode) {
    return (
      <g>
        {/* Raised worried brows */}
        <path
          d="M52 63 Q61 57 68 61"
          fill="none"
          stroke={INK}
          strokeWidth="3"
          strokeLinecap="round"
        />
        <path
          d="M108 63 Q99 57 92 61"
          fill="none"
          stroke={INK}
          strokeWidth="3"
          strokeLinecap="round"
        />
        {/* Wide panicked eyes */}
        <circle cx="62" cy="76" r="8.5" fill="white" stroke={INK} strokeWidth="3" />
        <circle cx="62" cy="76" r="2.6" fill={INK} />
        <circle cx="98" cy="76" r="8.5" fill="white" stroke={INK} strokeWidth="3" />
        <circle cx="98" cy="76" r="2.6" fill={INK} />
        {/* Wavy screaming mouth */}
        <path
          d="M68 100 C71 92 75 96 80 93 C85 96 89 92 92 100 C92 109 86 111 80 111 C74 111 68 109 68 100 Z"
          fill="#FF5E6C"
          stroke={INK}
          strokeWidth="3"
          strokeLinejoin="round"
        />
        <path d="M73 106 Q80 102 87 106" fill="none" stroke="#FFC1C8" strokeWidth="2.5" strokeLinecap="round" />
      </g>
    );
  }

  switch (expression) {
    case "wink":
      return (
        <g>
          {/* Left sparkly eye */}
          <ellipse cx="62" cy="76" rx="5.5" ry="6.8" fill={INK} />
          <circle cx="60" cy="73.5" r="2.1" fill="white" />
          {/* Right winking eye */}
          <path
            d="M90 77 Q98 69 106 77"
            fill="none"
            stroke={INK}
            strokeWidth="3.6"
            strokeLinecap="round"
          />
          {/* Cheeky smile */}
          <path
            d="M68 96 Q80 107 93 95"
            fill="none"
            stroke={INK}
            strokeWidth="3.4"
            strokeLinecap="round"
          />
          {/* Tiny playful tongue */}
          <path
            d="M83 101 Q87 109 91 99"
            fill="#FF7B93"
            stroke={INK}
            strokeWidth="2.4"
            strokeLinecap="round"
          />
        </g>
      );
    case "mischievous":
      return (
        <g>
          {/* Slanted brows */}
          <path d="M53 64 L69 68" stroke={INK} strokeWidth="3.2" strokeLinecap="round" />
          <path d="M107 64 L91 68" stroke={INK} strokeWidth="3.2" strokeLinecap="round" />
          {/* Sly eyes */}
          <ellipse cx="62" cy="77" rx="5.2" ry="5.6" fill={INK} />
          <circle cx="60.5" cy="75" r="1.9" fill="white" />
          <ellipse cx="98" cy="77" rx="5.2" ry="5.6" fill={INK} />
          <circle cx="96.5" cy="75" r="1.9" fill="white" />
          {/* Smirk */}
          <path
            d="M68 99 Q82 104 94 94"
            fill="none"
            stroke={INK}
            strokeWidth="3.4"
            strokeLinecap="round"
          />
        </g>
      );
    case "surprised":
      return (
        <g>
          {/* High brows */}
          <path d="M54 61 Q62 56 69 61" fill="none" stroke={INK} strokeWidth="3" strokeLinecap="round" />
          <path d="M91 61 Q98 56 106 61" fill="none" stroke={INK} strokeWidth="3" strokeLinecap="round" />
          {/* Big wide eyes */}
          <circle cx="62" cy="76" r="7.5" fill="white" stroke={INK} strokeWidth="3" />
          <circle cx="62" cy="76" r="3.6" fill={INK} />
          <circle cx="60.5" cy="74" r="1.4" fill="white" />
          <circle cx="98" cy="76" r="7.5" fill="white" stroke={INK} strokeWidth="3" />
          <circle cx="98" cy="76" r="3.6" fill={INK} />
          <circle cx="96.5" cy="74" r="1.4" fill="white" />
          {/* O mouth */}
          <ellipse cx="80" cy="100" rx="6.5" ry="8" fill="#FF6B7A" stroke={INK} strokeWidth="3" />
        </g>
      );
    case "cool":
      return (
        <g>
          {/* One raised brow */}
          <path d="M53 66 L69 66" stroke={INK} strokeWidth="3" strokeLinecap="round" />
          <path d="M91 65 Q98 60 106 64" fill="none" stroke={INK} strokeWidth="3" strokeLinecap="round" />
          {/* Half-lidded chill eyes */}
          <path d="M54 75 H70" stroke={INK} strokeWidth="3.2" strokeLinecap="round" />
          <path d="M56 75 A6 6 0 0 0 68 75 Z" fill={INK} />
          <path d="M90 75 H106" stroke={INK} strokeWidth="3.2" strokeLinecap="round" />
          <path d="M92 75 A6 6 0 0 0 104 75 Z" fill={INK} />
          {/* Confident small grin */}
          <path
            d="M71 98 Q82 103 91 96"
            fill="none"
            stroke={INK}
            strokeWidth="3.2"
            strokeLinecap="round"
          />
        </g>
      );
    case "starry":
      return (
        <g>
          {/* Star eyes */}
          <path
            d="M62 67 L64.8 73.2 L71.5 74 L66.5 78.6 L67.8 85 L62 81.8 L56.2 85 L57.5 78.6 L52.5 74 L59.2 73.2 Z"
            fill="#FBBF24"
            stroke={INK}
            strokeWidth="2.4"
            strokeLinejoin="round"
          />
          <path
            d="M98 67 L100.8 73.2 L107.5 74 L102.5 78.6 L103.8 85 L98 81.8 L92.2 85 L93.5 78.6 L88.5 74 L95.2 73.2 Z"
            fill="#FBBF24"
            stroke={INK}
            strokeWidth="2.4"
            strokeLinejoin="round"
          />
          {/* Big happy D-mouth */}
          <path
            d="M66 94 Q80 97 94 94 C93 107 87 110 80 110 C73 110 67 107 66 94 Z"
            fill="#FF6B7A"
            stroke={INK}
            strokeWidth="3"
            strokeLinejoin="round"
          />
        </g>
      );
    case "happy":
    default:
      return (
        <g>
          {/* Friendly brows */}
          <path d="M55 64 Q62 61 68 64" fill="none" stroke={INK} strokeWidth="2.8" strokeLinecap="round" />
          <path d="M92 64 Q98 61 105 64" fill="none" stroke={INK} strokeWidth="2.8" strokeLinecap="round" />
          {/* Bright Nintendo Mii eyes */}
          <ellipse cx="62" cy="76" rx="5.5" ry="6.8" fill={INK} />
          <circle cx="60" cy="73.5" r="2.1" fill="white" />
          <ellipse cx="98" cy="76" rx="5.5" ry="6.8" fill={INK} />
          <circle cx="96" cy="73.5" r="2.1" fill="white" />
          {/* Warm open smile */}
          <path
            d="M67 95 Q80 97 93 95 C92 106 86 109 80 109 C74 109 68 106 67 95 Z"
            fill="#FF7685"
            stroke={INK}
            strokeWidth="3"
            strokeLinejoin="round"
          />
          <path d="M72 96 H88" stroke="white" strokeWidth="2.6" strokeLinecap="round" />
        </g>
      );
  }
}

function renderFacialHair(
  facialHair: AvatarConfig["facialHair"],
  hairColor: string
) {
  if (facialHair === "mustache") {
    return (
      <path
        d="M80 91 C74 86 64 87 60 93 C66 96 74 96 80 93 C86 96 94 96 100 93 C96 87 86 86 80 91 Z"
        fill={hairColor}
        stroke={INK}
        strokeWidth="2.4"
        strokeLinejoin="round"
      />
    );
  }
  if (facialHair === "goatee") {
    return (
      <path
        d="M70 113 C72 121 76 124 80 124 C84 124 88 121 90 113 C86 116 83 117 80 117 C77 117 74 116 70 113 Z"
        fill={hairColor}
        stroke={INK}
        strokeWidth="2.4"
        strokeLinejoin="round"
      />
    );
  }
  if (facialHair === "beard") {
    return (
      <path
        d="M46 92 C48 114 62 125 80 125 C98 125 112 114 114 92 C108 98 100 103 92 104 C90 99 85 97 80 97 C75 97 70 99 68 104 C60 103 52 98 46 92 Z"
        fill={hairColor}
        stroke={INK}
        strokeWidth="3"
        strokeLinejoin="round"
        opacity="0.92"
      />
    );
  }
  return null;
}

function renderEyewear(eyewear: AvatarConfig["eyewear"]) {
  if (eyewear === "rectglasses") {
    return (
      <g>
        <rect
          x="46"
          y="67"
          width="28"
          height="18"
          rx="4"
          fill="rgba(220,238,255,0.22)"
          stroke="#1E3A5F"
          strokeWidth="3.2"
        />
        <rect
          x="86"
          y="67"
          width="28"
          height="18"
          rx="4"
          fill="rgba(220,238,255,0.22)"
          stroke="#1E3A5F"
          strokeWidth="3.2"
        />
        <path d="M74 75 H86" stroke="#1E3A5F" strokeWidth="3.2" />
        <path d="M46 73 L40 71" stroke="#1E3A5F" strokeWidth="3" strokeLinecap="round" />
        <path d="M114 73 L120 71" stroke="#1E3A5F" strokeWidth="3" strokeLinecap="round" />
      </g>
    );
  }
  if (eyewear === "glasses") {
    return (
      <g>
        <circle
          cx="61"
          cy="76"
          r="13.5"
          fill="rgba(255,255,255,0.22)"
          stroke={INK}
          strokeWidth="3.2"
        />
        <circle
          cx="99"
          cy="76"
          r="13.5"
          fill="rgba(255,255,255,0.22)"
          stroke={INK}
          strokeWidth="3.2"
        />
        <path d="M74.5 76 H85.5" stroke={INK} strokeWidth="3.2" strokeLinecap="round" />
        <path d="M47.5 75 L41 72" stroke={INK} strokeWidth="3" strokeLinecap="round" />
        <path d="M112.5 75 L119 72" stroke={INK} strokeWidth="3" strokeLinecap="round" />
        {/* Lens shine */}
        <path d="M55 71 L58 68" stroke="white" strokeWidth="2.4" strokeLinecap="round" opacity="0.8" />
        <path d="M93 71 L96 68" stroke="white" strokeWidth="2.4" strokeLinecap="round" opacity="0.8" />
      </g>
    );
  }
  if (eyewear === "sunglasses") {
    return (
      <g>
        <rect
          x="45"
          y="65"
          width="30"
          height="21"
          rx="8"
          fill="#1E1B2E"
          stroke={INK}
          strokeWidth="3.2"
        />
        <rect
          x="85"
          y="65"
          width="30"
          height="21"
          rx="8"
          fill="#1E1B2E"
          stroke={INK}
          strokeWidth="3.2"
        />
        <path d="M75 72 H85" stroke={INK} strokeWidth="3.6" />
        <path d="M45 71 L39 69" stroke={INK} strokeWidth="3" strokeLinecap="round" />
        <path d="M115 71 L121 69" stroke={INK} strokeWidth="3" strokeLinecap="round" />
        {/* Cool glossy diagonal highlights */}
        <path d="M52 79 L62 69" stroke="white" strokeWidth="3" strokeLinecap="round" opacity="0.45" />
        <path d="M92 79 L102 69" stroke="white" strokeWidth="3" strokeLinecap="round" opacity="0.45" />
      </g>
    );
  }
  return null;
}

function renderHeadwear(headwear: AvatarConfig["headwear"]) {
  if (headwear === "cap") {
    return (
      <g>
        {/* Cap dome */}
        <path
          d="M39 49 C40 24 58 14 80 14 C102 14 120 24 121 49 Z"
          fill="#FF5E6C"
          stroke={INK}
          strokeWidth="3.5"
          strokeLinejoin="round"
        />
        {/* White front panel patch */}
        <path
          d="M65 20 C72 18 88 18 95 20 L98 44 H62 Z"
          fill="white"
          opacity="0.92"
        />
        {/* Visor */}
        <path
          d="M36 49 C52 41 108 41 128 50 C131 52 129 57 123 57 C100 52 60 52 38 56 C33 56 32 51 36 49 Z"
          fill="#E11D48"
          stroke={INK}
          strokeWidth="3.2"
          strokeLinejoin="round"
        />
        {/* Top button */}
        <circle cx="80" cy="14" r="4.5" fill="#FBBF24" stroke={INK} strokeWidth="2.5" />
      </g>
    );
  }
  if (headwear === "crown") {
    return (
      <g transform="translate(0, -4)">
        <path
          d="M52 36 L48 14 L67 24 L80 9 L93 24 L112 14 L108 36 Z"
          fill="#FBBF24"
          stroke={INK}
          strokeWidth="3.2"
          strokeLinejoin="round"
        />
        <circle cx="80" cy="25" r="3.5" fill="#FF5E6C" />
        <circle cx="63" cy="28" r="2.8" fill="#38BDF8" />
        <circle cx="97" cy="28" r="2.8" fill="#34D399" />
      </g>
    );
  }
  if (headwear === "bow") {
    return (
      <g transform="translate(88, 12) rotate(14)">
        <path
          d="M16 14 L0 4 C-3 12 -2 20 3 25 Z"
          fill="#FF6B9D"
          stroke={INK}
          strokeWidth="3"
          strokeLinejoin="round"
        />
        <path
          d="M16 14 L34 3 C37 11 36 20 30 25 Z"
          fill="#FF6B9D"
          stroke={INK}
          strokeWidth="3"
          strokeLinejoin="round"
        />
        <circle cx="16" cy="14" r="5.5" fill="#FF9EBD" stroke={INK} strokeWidth="3" />
      </g>
    );
  }
  return null;
}

export function TomodachiAvatar({
  avatar,
  size = 120,
  animateIdle = false,
  panicMode = false,
  className = "",
}: TomodachiAvatarProps) {
  const uniqueId = useId().replace(/:/g, "");
  const clipId = `face-clip-${uniqueId}`;

  const skin =
    SKIN_TONES.find((t) => t.id === avatar.skinTone) ?? SKIN_TONES[1];
  const facePath = getFacePath(avatar.faceShape);
  const hasSelfie = Boolean(avatar.selfieDataUrl);

  const animationProps = panicMode
    ? {
        animate: {
          x: [0, -3, 3, -2.5, 2.5, 0],
          rotate: [0, -2.5, 2.5, -1.5, 1.5, 0],
        },
        transition: {
          duration: 0.42,
          repeat: Infinity,
          ease: "easeInOut" as const,
        },
      }
    : animateIdle
      ? {
          animate: {
            y: [0, -5, 0],
            scaleY: [1, 1.025, 0.985, 1],
            scaleX: [1, 0.985, 1.015, 1],
          },
          transition: {
            duration: 2.3,
            repeat: Infinity,
            ease: "easeInOut" as const,
          },
        }
      : {};

  return (
    <motion.div
      style={{ width: size, height: Math.round(size * 1.06) }}
      className={`relative inline-flex items-center justify-center shrink-0 select-none ${className}`}
      {...animationProps}
    >
      <svg
        viewBox="0 0 160 170"
        width="100%"
        height="100%"
        className="overflow-visible drop-shadow-[0_6px_10px_rgba(43,38,56,0.12)]"
        aria-hidden="true"
      >
        <defs>
          <clipPath id={clipId}>
            <path d={facePath} />
          </clipPath>
        </defs>

        {/* Ground soft shadow */}
        <ellipse cx="80" cy="161" rx="38" ry="6" fill="rgba(43,38,56,0.12)" />

        {/* Back hair (only when not using selfie or behind head) */}
        {!hasSelfie && renderBackHair(avatar.hairStyle, avatar.hairColor)}

        {/* Cute Tomodachi Body / Outfit */}
        <path
          d="M42 158 C42 134 57 124 80 124 C103 124 118 134 118 158 C118 162 114 164 108 164 H52 C46 164 42 162 42 158 Z"
          fill={avatar.shirtColor || "#7B808A"}
          stroke={INK}
          strokeWidth="3.5"
          strokeLinejoin="round"
        />
        {avatar.outfitStyle === "jacket" ? (
          <path d="M69 125 H91 V162 H69 Z" fill="#F5F0E1" />
        ) : avatar.outfitStyle === "vest" ? (
          <g>
            <path d="M70 125 L80 144 L90 125 Z" fill="#FFFFFF" />
            <path d="M77 129 H83 L84 143 L80 148 L76 143 Z" fill="#FF8A00" />
          </g>
        ) : avatar.outfitStyle === "hoodie" ? (
          <g>
            <text
              x="80"
              y="153"
              textAnchor="middle"
              fill="#F5F0E1"
              fontSize="16"
              fontWeight="900"
              fontFamily="sans-serif"
            >
              33
            </text>
            <path d="M73 128 V142 M87 128 V142" stroke="#F5F0E1" strokeWidth="2.5" strokeLinecap="round" />
          </g>
        ) : avatar.outfitStyle === "jester" ? (
          <g>
            <path d="M80 125 H116 C116 142 117 158 117 162 H80 Z" fill="rgba(255,255,255,0.22)" />
            <path d="M62 126 L71 138 L80 127 L89 138 L98 126" fill="none" stroke="#FDE047" strokeWidth="3.5" strokeLinejoin="round" />
          </g>
        ) : avatar.outfitStyle === "stripes" || avatar.outfitStyle === "bandana" ? (
          <g stroke="white" strokeWidth="4" opacity="0.82">
            <path d="M47 141 H113" />
            <path d="M44 153 H116" />
          </g>
        ) : (
          <path
            d="M66 125 Q80 137 94 125"
            fill="none"
            stroke="white"
            strokeWidth="3.5"
            strokeLinecap="round"
            opacity="0.7"
          />
        )}
        {/* Neck */}
        <rect
          x="70"
          y="112"
          width="20"
          height="17"
          rx="8"
          fill={skin.shadow}
          stroke={INK}
          strokeWidth="3.2"
        />

        {/* Ears (Pointed Elf/Cat ears when faceShape === "elf") */}
        {avatar.faceShape === "elf" ? (
          <g fill={skin.base} stroke={INK} strokeWidth="3.3" strokeLinejoin="round">
            <path d="M43 71 L22 57 L39 89 Z" />
            <path d="M117 71 L138 57 L121 89 Z" />
          </g>
        ) : (
          <g>
            <circle cx="41" cy="80" r="9.5" fill={skin.base} stroke={INK} strokeWidth="3.3" />
            <circle cx="119" cy="80" r="9.5" fill={skin.base} stroke={INK} strokeWidth="3.3" />
            <path d="M39 78 Q42 80 39 83" fill="none" stroke={skin.shadow} strokeWidth="2.4" strokeLinecap="round" />
            <path d="M121 78 Q118 80 121 83" fill="none" stroke={skin.shadow} strokeWidth="2.4" strokeLinecap="round" />
          </g>
        )}

        {/* Head / Face Base */}
        <path
          d={facePath}
          fill={skin.base}
          stroke={INK}
          strokeWidth="3.5"
          strokeLinejoin="round"
        />

        {hasSelfie && avatar.selfieDataUrl ? (
          <g>
            <image
              href={avatar.selfieDataUrl}
              x="36"
              y="28"
              width="88"
              height="96"
              preserveAspectRatio="xMidYMid slice"
              clipPath={`url(#${clipId})`}
            />
            {/* Crisp head outline on top of selfie */}
            <path
              d={facePath}
              fill="none"
              stroke={INK}
              strokeWidth="3.8"
              strokeLinejoin="round"
            />
          </g>
        ) : (
          <g>
            {/* Subtle chin shadow */}
            <path
              d="M54 113 Q80 123 106 113"
              fill="none"
              stroke={skin.shadow}
              strokeWidth="5"
              strokeLinecap="round"
              opacity="0.45"
            />
            {/* Rosy Tomodachi Cheeks */}
            <ellipse
              cx="53"
              cy="89"
              rx="8"
              ry="4.8"
              fill={skin.cheek}
              opacity="0.52"
            />
            <ellipse
              cx="107"
              cy="89"
              rx="8"
              ry="4.8"
              fill={skin.cheek}
              opacity="0.52"
            />
            {/* Cute nose (supports pink cat nose & red villager nose) */}
            {avatar.noseStyle === "cat_pink" ? (
              <polygon
                points="74,82 86,82 80,90"
                fill="#F7AFC0"
                stroke={INK}
                strokeWidth="2.2"
                strokeLinejoin="round"
              />
            ) : avatar.noseStyle === "villager_red" ? (
              <polygon
                points="80,78 75,88 85,88"
                fill="#DC3D2A"
                stroke={INK}
                strokeWidth="2"
                strokeLinejoin="round"
              />
            ) : (
              <path
                d="M78 84 Q80 88 82 84"
                fill="none"
                stroke={skin.shadow}
                strokeWidth="2.8"
                strokeLinecap="round"
              />
            )}
            {/* Beauty mark / mole */}
            {avatar.mole && <circle cx="57" cy="92" r="2.1" fill={INK} />}
            {/* Facial hair behind/around mouth */}
            {renderFacialHair(avatar.facialHair, avatar.hairColor)}
            {/* Eyes & Mouth */}
            {renderExpression(avatar.expression, panicMode)}
            {/* Front Hair */}
            {renderFrontHair(avatar.hairStyle, avatar.hairColor)}
          </g>
        )}

        {/* Accessories layer (also works hilariously on top of selfies!) */}
        {renderEyewear(avatar.eyewear)}
        {renderHeadwear(avatar.headwear)}

        {/* Panic sweat drops on Red Screen */}
        {panicMode && (
          <g>
            <path
              d="M126 42 C126 42 134 53 134 58 C134 62.4 130.4 66 126 66 C121.6 66 118 62.4 118 58 C118 53 126 42 126 42 Z"
              fill="#38BDF8"
              stroke={INK}
              strokeWidth="2.8"
            />
            <circle cx="124" cy="57" r="2" fill="white" />
            <path
              d="M32 52 C32 52 38 60 38 64 C38 67.3 35.3 70 32 70 C28.7 70 26 67.3 26 64 C26 60 32 52 32 52 Z"
              fill="#38BDF8"
              stroke={INK}
              strokeWidth="2.6"
            />
          </g>
        )}
      </svg>
    </motion.div>
  );
}
