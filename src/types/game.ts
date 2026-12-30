export const MAX_PLAYERS = 15;

export type SkinToneId =
  | "light"
  | "peach"
  | "warm"
  | "tan"
  | "terracotta"
  | "brown"
  | "deep"
  | "catgrey";

export type FaceShapeId =
  | "round"
  | "oval"
  | "chubby"
  | "square"
  | "heart"
  | "elf";

export type ExpressionId =
  | "happy"
  | "wink"
  | "surprised"
  | "cool"
  | "mischievous"
  | "starry";

export type EyeStyleId =
  | "mii_classic"
  | "kawaii_lash"
  | "cat_giant"
  | "happy_arc"
  | "half_cool"
  | "villager_round"
  | "wink_cute"
  | "sleepy_lid"
  | "sly_narrow"
  | "wide_shock"
  | "starry_pop"
  | "glamour_lash"
  | "fierce_bold"
  | "puppy_soft"
  | "retro_dot"
  | "spiral_dizzy";

export type MouthStyleId =
  | "smile_mii"
  | "grin_open"
  | "cat_w"
  | "fang_cute"
  | "tongue_blep"
  | "lips_soft"
  | "smirk_side"
  | "toothy_big"
  | "o_surprise"
  | "pout_wavy"
  | "kiss_heart"
  | "calm_line";

export type BrowStyleId =
  | "arch_soft"
  | "thick_mii"
  | "flat_chill"
  | "high_curved"
  | "fierce_slant"
  | "worried_sweet"
  | "short_bean"
  | "sharp_angle"
  | "thin_elegant"
  | "none";

export type NoseStyleId =
  | "mii3d"
  | "sketch"
  | "button"
  | "cat_pink"
  | "villager_red"
  | "tiny";

export type HairStyleId =
  | "emo"
  | "spiky"
  | "braids"
  | "wavy"
  | "hime"
  | "slick"
  | "bob"
  | "long"
  | "pigtails"
  | "afro"
  | "pompadour"
  | "buns"
  | "curls"
  | "bald";

export type OutfitStyleId =
  | "doodle"
  | "jacket"
  | "hoodie"
  | "knit"
  | "tee"
  | "jester"
  | "bandana"
  | "stripes"
  | "vest";

export type EyewearId = "none" | "glasses" | "rectglasses" | "sunglasses";
export type HeadwearId = "none" | "cap" | "crown" | "bow";
export type FacialHairId = "none" | "mustache" | "beard" | "goatee";

export interface AvatarConfig {
  skinTone: SkinToneId;
  faceShape: FaceShapeId;
  expression: ExpressionId;
  eyeStyle?: EyeStyleId;
  eyeColor?: string;
  mouthStyle?: MouthStyleId;
  browStyle?: BrowStyleId;
  noseStyle?: NoseStyleId;
  mole?: boolean;
  hairStyle: HairStyleId;
  hairColor: string;
  outfitStyle: OutfitStyleId;
  shirtColor: string;
  pantsColor: string;
  eyewear: EyewearId;
  headwear: HeadwearId;
  facialHair: FacialHairId;
  selfieDataUrl: string | null;
}

export interface Player {
  id: string;
  name: string;
  avatar: AvatarConfig;
  isHost: boolean;
  isBot: boolean;
  joinedAt: number;
  redScreenCount: number;
}

export type DifficultyLevel = "normal" | "picante" | "caotico";

export type TimerSeconds = 0 | 20 | 30;

export type GamePhase = "lobby" | "voting" | "countdown" | "reveal";

export interface Question {
  id: string;
  text: string;
  level: DifficultyLevel;
  isCustom?: boolean;
}

export interface RoomSettings {
  difficulty: DifficultyLevel;
  allowSelfVote: boolean;
  timerSeconds: TimerSeconds;
}

export type PairEventKind = "greet" | "kiss" | "exes" | "secret" | "cards";

export interface RoomPairEvent {
  id: string;
  kind: PairEventKind;
  actorAId: string;
  actorBId: string;
  startedAt: number;
  durationMs: number;
}

export interface RoundReveal {
  winnerIds: string[];
  maxVotes: number;
  /** Strictly anonymous vote counts per voted playerId (never exposes who voted). */
  tallies: Record<string, number>;
  totalVotes: number;
  noVotes: boolean;
  /** Picks which 3D reaction animation plays for everyone else (0..2). */
  reactionStyle: 0 | 1 | 2;
}

export interface RoomState {
  code: string;
  hostId: string;
  createdAt: number;
  phase: GamePhase;
  roundNumber: number;
  settings: RoomSettings;
  themeChangedAt: number | null;
  activePairEvent: RoomPairEvent | null;
  players: Record<string, Player>;
  currentQuestion: Question | null;
  usedQuestionIds: string[];
  disabledQuestionIds: string[];
  customQuestions: Question[];
  /** Stored for round resolution; UI only ever reads count and current player's voted status. */
  votes: Record<string, string>;
  roundStartedAt: number | null;
  countdownStartedAt: number | null;
  reveal: RoundReveal | null;
}
