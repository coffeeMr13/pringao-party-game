"use client";

import React from "react";
import { playPop, unlockAudio } from "@/lib/sound";

type ButtonVariant =
  | "orange"
  | "amber"
  | "cream"
  | "green"
  | "red"
  | "violet"
  | "coral"
  | "sky"
  | "mint"
  | "sunny"
  | "white";

type ButtonSize = "sm" | "md" | "lg" | "xl";

const VARIANT_CLASSES: Record<ButtonVariant, string> = {
  orange:
    "bg-[#FF7A00] text-white border-[#C85A00] hover:bg-[#FF8A1A] active:bg-[#E86D00]",
  coral:
    "bg-[#FF7A00] text-white border-[#C85A00] hover:bg-[#FF8A1A] active:bg-[#E86D00]",
  amber:
    "bg-[#FFB703] text-[#3B2600] border-[#D38D00] hover:bg-[#FFC42E] active:bg-[#EAA400]",
  sunny:
    "bg-[#FFB703] text-[#3B2600] border-[#D38D00] hover:bg-[#FFC42E] active:bg-[#EAA400]",
  cream:
    "bg-white text-[#31251A] border-[#D9C08B] hover:bg-[#FFFBF0] active:bg-[#F8ECCB]",
  white:
    "bg-white text-[#31251A] border-[#D9C08B] hover:bg-[#FFFBF0] active:bg-[#F8ECCB]",
  sky:
    "bg-white text-[#31251A] border-[#D9C08B] hover:bg-[#FFFBF0] active:bg-[#F8ECCB]",
  green:
    "bg-[#25B865] text-white border-[#158344] hover:bg-[#2EC770] active:bg-[#1FA157]",
  mint:
    "bg-[#25B865] text-white border-[#158344] hover:bg-[#2EC770] active:bg-[#1FA157]",
  red:
    "bg-[#E11D48] text-white border-[#9F1239] hover:bg-[#F43F5E] active:bg-[#BE123C]",
  violet:
    "bg-[#7C3AED] text-white border-[#5B21B6] hover:bg-[#8B5CF6] active:bg-[#6D28D9]",
};

const SIZE_CLASSES: Record<ButtonSize, string> = {
  sm: "min-h-[40px] px-4 py-1.5 text-sm rounded-full border-2 border-b-[4px] active:border-b-[2px] active:translate-y-[2px]",
  md: "min-h-[48px] px-5 py-2 text-base rounded-full border-2 border-b-[5px] active:border-b-[2px] active:translate-y-[3px]",
  lg: "min-h-[54px] px-6 py-3 text-lg rounded-full border-2 border-b-[5px] active:border-b-[2px] active:translate-y-[3px]",
  xl: "min-h-[60px] px-7 py-3.5 text-xl rounded-full border-[2.5px] border-b-[6px] active:border-b-[2px] active:translate-y-[4px]",
};

export interface TactileButtonProps
  extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ButtonVariant;
  size?: ButtonSize;
  fullWidth?: boolean;
  silent?: boolean;
}

export function TactileButton({
  variant = "orange",
  size = "lg",
  fullWidth = false,
  silent = false,
  className = "",
  onClick,
  disabled,
  children,
  type = "button",
  ...rest
}: TactileButtonProps) {
  const handleClick = (e: React.MouseEvent<HTMLButtonElement>) => {
    if (disabled) return;
    unlockAudio();
    if (!silent) playPop();
    onClick?.(e);
  };

  return (
    <button
      type={type}
      disabled={disabled}
      onClick={handleClick}
      className={[
        "font-display font-bold tracking-wide inline-flex items-center justify-center gap-2",
        "select-none touch-manipulation cursor-pointer",
        "transition-transform transition-colors duration-100 ease-out",
        "shadow-[0_4px_0_rgba(58,43,29,0.08)]",
        "disabled:opacity-45 disabled:cursor-not-allowed disabled:active:translate-y-0",
        VARIANT_CLASSES[variant],
        SIZE_CLASSES[size],
        fullWidth ? "w-full" : "",
        className,
      ]
        .filter(Boolean)
        .join(" ")}
      {...rest}
    >
      {children}
    </button>
  );
}
