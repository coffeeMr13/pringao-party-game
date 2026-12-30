import type {
  AvatarConfig,
  BrowStyleId,
  ExpressionId,
  EyeStyleId,
  EyewearId,
  FaceShapeId,
  FacialHairId,
  HairStyleId,
  HeadwearId,
  MouthStyleId,
  NoseStyleId,
  OutfitStyleId,
  SkinToneId,
} from "@/types/game";

export const SKIN_TONES: {
  id: SkinToneId;
  label: string;
  base: string;
  shadow: string;
  cheek: string;
}[] = [
  {
    id: "light",
    label: "Marfil",
    base: "#FFE5CE",
    shadow: "#E8C3A4",
    cheek: "#FF9EB5",
  },
  {
    id: "peach",
    label: "Melocotón",
    base: "#FBC9A1",
    shadow: "#E0A47A",
    cheek: "#FF8EA8",
  },
  {
    id: "warm",
    label: "Trigo",
    base: "#F0BA7E",
    shadow: "#D4985B",
    cheek: "#F47E8E",
  },
  {
    id: "tan",
    label: "Canela",
    base: "#DE9A67",
    shadow: "#BF7A49",
    cheek: "#EC7A8C",
  },
  {
    id: "terracotta",
    label: "Cobre Mii",
    base: "#C55A2D",
    shadow: "#9A3F1A",
    cheek: "#E85B68",
  },
  {
    id: "brown",
    label: "Caramelo",
    base: "#A6653E",
    shadow: "#844B2A",
    cheek: "#D96678",
  },
  {
    id: "deep",
    label: "Cacao",
    base: "#6F3F25",
    shadow: "#4F2915",
    cheek: "#B95264",
  },
  {
    id: "catgrey",
    label: "Gris Gato",
    base: "#C6CCD4",
    shadow: "#9BA3AE",
    cheek: "#F497B6",
  },
];

export const FACE_SHAPES: { id: FaceShapeId; label: string }[] = [
  { id: "round", label: "Redonda" },
  { id: "chubby", label: "Mofletes" },
  { id: "heart", label: "Chibi" },
  { id: "oval", label: "Ovalada" },
  { id: "square", label: "Cuadrada" },
  { id: "elf", label: "Gato / Elfo" },
];

export const EYE_STYLES: {
  id: EyeStyleId;
  label: string;
  sprite?: string;
}[] = [
  { id: "kawaii_lash", label: "Kawaii", sprite: "Eye017" },
  { id: "mii_classic", label: "Clásico Mii", sprite: "Eye000" },
  { id: "cat_giant", label: "Gato Grande" },
  { id: "glamour_lash", label: "Pestañas", sprite: "Eye055" },
  { id: "villager_round", label: "Aldeano", sprite: "Eye007" },
  { id: "half_cool", label: "Media Luna", sprite: "Eye043" },
  { id: "happy_arc", label: "Feliz ^ ^", sprite: "Eye060" },
  { id: "wink_cute", label: "Guiño", sprite: "Eye014" },
  { id: "sly_narrow", label: "Pícaro", sprite: "Eye022" },
  { id: "sleepy_lid", label: "Dormilón", sprite: "Eye033" },
  { id: "wide_shock", label: "Sorpresa", sprite: "Eye003" },
  { id: "puppy_soft", label: "Tierno", sprite: "Eye008" },
  { id: "fierce_bold", label: "Valiente", sprite: "Eye006" },
  { id: "starry_pop", label: "Estrellas" },
  { id: "retro_dot", label: "Puntos", sprite: "Eye001" },
  { id: "spiral_dizzy", label: "Espiral", sprite: "Eye062" },
];

export const EYE_COLORS: { color: string; label: string }[] = [
  { color: "#231814", label: "Negro" },
  { color: "#5B3620", label: "Castaño" },
  { color: "#7C8B99", label: "Gris" },
  { color: "#2B86D9", label: "Azul" },
  { color: "#2E9E62", label: "Verde" },
  { color: "#C98524", label: "Miel" },
  { color: "#8452C7", label: "Lila" },
  { color: "#D93B58", label: "Rubí" },
];

export const MOUTH_STYLES: {
  id: MouthStyleId;
  label: string;
  sprite?: string;
}[] = [
  { id: "smile_mii", label: "Sonrisa", sprite: "Mouth003" },
  { id: "grin_open", label: "Risa", sprite: "Mouth029" },
  { id: "cat_w", label: "Gatito :3" },
  { id: "fang_cute", label: "Colmillo" },
  { id: "tongue_blep", label: "Lengüita" },
  { id: "lips_soft", label: "Labios", sprite: "Mouth000" },
  { id: "smirk_side", label: "De lado", sprite: "Mouth023" },
  { id: "toothy_big", label: "Dientes", sprite: "Mouth019" },
  { id: "o_surprise", label: "Oh!", sprite: "Mouth011" },
  { id: "pout_wavy", label: "Puchero", sprite: "Mouth014" },
  { id: "kiss_heart", label: "Besito", sprite: "Mouth005" },
  { id: "calm_line", label: "Serio", sprite: "Mouth001" },
];

export const BROW_STYLES: {
  id: BrowStyleId;
  label: string;
  sprite?: string;
}[] = [
  { id: "arch_soft", label: "Suave", sprite: "Eyebrow00" },
  { id: "thick_mii", label: "Poblada", sprite: "Eyebrow01" },
  { id: "flat_chill", label: "Recta", sprite: "Eyebrow02" },
  { id: "high_curved", label: "Finas", sprite: "Eyebrow04" },
  { id: "fierce_slant", label: "Caña", sprite: "Eyebrow05" },
  { id: "short_bean", label: "Cortas", sprite: "Eyebrow07" },
  { id: "worried_sweet", label: "Tierna", sprite: "Eyebrow11" },
  { id: "sharp_angle", label: "Pico", sprite: "Eyebrow23" },
  { id: "thin_elegant", label: "Onda", sprite: "Eyebrow17" },
  { id: "none", label: "Sin cejas" },
];

export const NOSE_STYLES: { id: NoseStyleId; label: string }[] = [
  { id: "sketch", label: "Tomodachi" },
  { id: "mii3d", label: "Mii 3D" },
  { id: "button", label: "Botón" },
  { id: "cat_pink", label: "Gato Rosa" },
  { id: "villager_red", label: "Aldeano" },
  { id: "tiny", label: "Mini" },
];

export const EXPRESSIONS: {
  id: ExpressionId;
  label: string;
  emoji: string;
}[] = [
  { id: "happy", label: "Feliz", emoji: "😄" },
  { id: "wink", label: "Guiño", emoji: "😉" },
  { id: "mischievous", label: "Pícaro", emoji: "😈" },
  { id: "surprised", label: "Flipando", emoji: "😮" },
  { id: "cool", label: "Chill", emoji: "😎" },
  { id: "starry", label: "Estrella", emoji: "🤩" },
];

export const HAIR_STYLES: { id: HairStyleId; label: string }[] = [
  { id: "emo", label: "Emo Lado" },
  { id: "wavy", label: "Ondulado" },
  { id: "hime", label: "Liso Recto" },
  { id: "braids", label: "Trenzas" },
  { id: "spiky", label: "Pinchos" },
  { id: "slick", label: "Rapado Mii" },
  { id: "bob", label: "Bob" },
  { id: "long", label: "Melena" },
  { id: "pigtails", label: "Coletas" },
  { id: "buns", label: "Moñitos" },
  { id: "curls", label: "Rizos" },
  { id: "afro", label: "Afro" },
  { id: "pompadour", label: "Tupé" },
  { id: "bald", label: "Calvo" },
];

export const OUTFIT_STYLES: { id: OutfitStyleId; label: string }[] = [
  { id: "doodle", label: "Suéter Mii" },
  { id: "jacket", label: "Blazer" },
  { id: "hoodie", label: "Sudadera 33" },
  { id: "knit", label: "Jersey" },
  { id: "tee", label: "Camiseta" },
  { id: "jester", label: "Bufón" },
  { id: "bandana", label: "Bandana" },
  { id: "stripes", label: "Rayas" },
  { id: "vest", label: "Chaleco" },
];

export const HAIR_COLORS: { color: string; label: string }[] = [
  { color: "#1B181F", label: "Negro" },
  { color: "#4D2D1B", label: "Castaño" },
  { color: "#8B542F", label: "Avellana" },
  { color: "#E6A93C", label: "Rubio" },
  { color: "#C84222", label: "Pelirrojo" },
  { color: "#7A1F2E", label: "Burdeos" },
  { color: "#FF6B9D", label: "Rosa" },
  { color: "#2EA8F2", label: "Azul" },
  { color: "#46C98B", label: "Menta" },
  { color: "#F1EEE9", label: "Plata" },
];

export const SHIRT_COLORS: string[] = [
  "#F48742", // Tomodachi orange jumper (Image 1)
  "#272A32", // Crisp dark blazer/hoodie (Images 3, 4, 6)
  "#EAE5B8", // Soft cream knit sweater (Image 5)
  "#13B8A6", // Pocket Camp teal tee (Image 2)
  "#E84A5F",
  "#2EA8F2",
  "#7B808A",
  "#8B5CF6",
];

export const PANTS_COLORS: string[] = [
  "#F1EAD8", // Cream trousers (Images 1 & 4)
  "#262730", // Dark denim / skirt (Images 2, 5, 6)
  "#354A6A", // Classic jeans
  "#6B5344", // Warm brown
  "#3F6E58", // Forest
  "#7C3A52", // Berry
];

export interface AccessoryItem {
  slot: "eyewear" | "headwear" | "facialHair";
  value: EyewearId | HeadwearId | FacialHairId;
  label: string;
}

export const ACCESSORY_ITEMS: AccessoryItem[] = [
  { slot: "eyewear", value: "rectglasses", label: "Gafas Mii" },
  { slot: "eyewear", value: "glasses", label: "Redondas" },
  { slot: "eyewear", value: "sunglasses", label: "Gafas Sol" },
  { slot: "headwear", value: "cap", label: "Gorra" },
  { slot: "headwear", value: "crown", label: "Corona" },
  { slot: "headwear", value: "bow", label: "Lazo" },
  { slot: "facialHair", value: "goatee", label: "Perilla 3D" },
  { slot: "facialHair", value: "mustache", label: "Bigote" },
  { slot: "facialHair", value: "beard", label: "Barba" },
];

function pickRandom<T>(arr: readonly T[]): T {
  return arr[Math.floor(Math.random() * arr.length)];
}

export function createRandomAvatar(): AvatarConfig {
  const humanSkins = SKIN_TONES.slice(0, 7);
  const useCatSkin = Math.random() < 0.12;
  const skin = useCatSkin ? SKIN_TONES[7] : pickRandom(humanSkins);

  const eyewearPool: EyewearId[] = [
    "none",
    "none",
    "none",
    "rectglasses",
    "glasses",
    "sunglasses",
  ];
  const headwearPool: HeadwearId[] = [
    "none",
    "none",
    "none",
    "none",
    "cap",
    "crown",
    "bow",
  ];
  const facialPool: FacialHairId[] = [
    "none",
    "none",
    "none",
    "none",
    "goatee",
    "mustache",
  ];

  return {
    skinTone: skin.id,
    faceShape: useCatSkin ? "elf" : pickRandom(FACE_SHAPES).id,
    expression: pickRandom(EXPRESSIONS).id,
    eyeStyle: useCatSkin ? "cat_giant" : pickRandom(EYE_STYLES.slice(0, 14)).id,
    eyeColor: pickRandom(EYE_COLORS).color,
    mouthStyle: useCatSkin ? "fang_cute" : pickRandom(MOUTH_STYLES).id,
    browStyle: pickRandom(BROW_STYLES.slice(0, 9)).id,
    noseStyle: useCatSkin ? "cat_pink" : pickRandom(NOSE_STYLES).id,
    mole: Math.random() < 0.2,
    hairStyle: pickRandom(HAIR_STYLES.slice(0, 13)).id,
    hairColor: pickRandom(HAIR_COLORS).color,
    outfitStyle: pickRandom(OUTFIT_STYLES).id,
    shirtColor: pickRandom(SHIRT_COLORS),
    pantsColor: pickRandom(PANTS_COLORS),
    eyewear: pickRandom(eyewearPool),
    headwear: pickRandom(headwearPool),
    facialHair: pickRandom(facialPool),
    selfieDataUrl: null,
  };
}

export const DEFAULT_AVATAR: AvatarConfig = {
  skinTone: "warm",
  faceShape: "heart",
  expression: "happy",
  eyeStyle: "kawaii_lash",
  eyeColor: "#5B3620",
  mouthStyle: "smile_mii",
  browStyle: "arch_soft",
  noseStyle: "sketch",
  mole: false,
  hairStyle: "wavy",
  hairColor: "#4D2D1B",
  outfitStyle: "jacket",
  shirtColor: "#272A32",
  pantsColor: "#F1EAD8",
  eyewear: "none",
  headwear: "none",
  facialHair: "none",
  selfieDataUrl: null,
};

export const DEMO_BOTS: { name: string; avatar: AvatarConfig }[] = [
  {
    // Inspired directly by Image 4 (Wavy side-part lob + blazer + big kawaii eyes!)
    name: "Lucía",
    avatar: {
      skinTone: "warm",
      faceShape: "heart",
      expression: "happy",
      eyeStyle: "kawaii_lash",
      eyeColor: "#7C8B99",
      mouthStyle: "smile_mii",
      browStyle: "arch_soft",
      noseStyle: "button",
      mole: false,
      hairStyle: "wavy",
      hairColor: "#4D2D1B",
      outfitStyle: "jacket",
      shirtColor: "#272A32",
      pantsColor: "#F1EAD8",
      eyewear: "none",
      headwear: "none",
      facialHair: "none",
      selfieDataUrl: null,
    },
  },
  {
    // Inspired directly by Image 6 (Allameenx Mii: terracotta skin, slick Mii hair, blue rect glasses, 3D goatee!)
    name: "Carlos",
    avatar: {
      skinTone: "terracotta",
      faceShape: "square",
      expression: "cool",
      eyeStyle: "mii_classic",
      eyeColor: "#231814",
      mouthStyle: "smirk_side",
      browStyle: "thick_mii",
      noseStyle: "mii3d",
      mole: false,
      hairStyle: "slick",
      hairColor: "#1B181F",
      outfitStyle: "tee",
      shirtColor: "#272A32",
      pantsColor: "#262730",
      eyewear: "rectglasses",
      headwear: "none",
      facialHair: "goatee",
      selfieDataUrl: null,
    },
  },
  {
    // Inspired directly by Image 3 (Braided pigtails, half-moon lashed eyes, beauty mark, hoodie 33!)
    name: "Sofía",
    avatar: {
      skinTone: "light",
      faceShape: "chubby",
      expression: "wink",
      eyeStyle: "half_cool",
      eyeColor: "#231814",
      mouthStyle: "cat_w",
      browStyle: "arch_soft",
      noseStyle: "button",
      mole: true,
      hairStyle: "braids",
      hairColor: "#2D221E",
      outfitStyle: "hoodie",
      shirtColor: "#233446",
      pantsColor: "#262730",
      eyewear: "none",
      headwear: "none",
      facialHair: "none",
      selfieDataUrl: null,
    },
  },
  {
    // Inspired directly by Image 1 (Grey cat-elf Mii with emo spikes, huge eyes, fang, orange Tomodachi jumper!)
    name: "Mateo",
    avatar: {
      skinTone: "catgrey",
      faceShape: "elf",
      expression: "surprised",
      eyeStyle: "cat_giant",
      eyeColor: "#1B181F",
      mouthStyle: "fang_cute",
      browStyle: "none",
      noseStyle: "cat_pink",
      mole: false,
      hairStyle: "emo",
      hairColor: "#1B181F",
      outfitStyle: "doodle",
      shirtColor: "#F48742",
      pantsColor: "#F1EAD8",
      eyewear: "none",
      headwear: "none",
      facialHair: "none",
      selfieDataUrl: null,
    },
  },
  {
    // Inspired directly by Image 5 (Straight hime bangs, big sparkly eyes, soft lips, cream knit sweater!)
    name: "Nerea",
    avatar: {
      skinTone: "warm",
      faceShape: "heart",
      expression: "happy",
      eyeStyle: "glamour_lash",
      eyeColor: "#3A2218",
      mouthStyle: "lips_soft",
      browStyle: "high_curved",
      noseStyle: "sketch",
      mole: true,
      hairStyle: "hime",
      hairColor: "#4D2D1B",
      outfitStyle: "knit",
      shirtColor: "#EAE5B8",
      pantsColor: "#262730",
      eyewear: "none",
      headwear: "none",
      facialHair: "none",
      selfieDataUrl: null,
    },
  },
  {
    // Inspired directly by Image 2 (Spiky villager boy with round eyes, red triangle nose, teal tee!)
    name: "Hugo",
    avatar: {
      skinTone: "peach",
      faceShape: "round",
      expression: "happy",
      eyeStyle: "villager_round",
      eyeColor: "#231814",
      mouthStyle: "smile_mii",
      browStyle: "short_bean",
      noseStyle: "villager_red",
      mole: false,
      hairStyle: "spiky",
      hairColor: "#4D2D1B",
      outfitStyle: "tee",
      shirtColor: "#13B8A6",
      pantsColor: "#262730",
      eyewear: "none",
      headwear: "none",
      facialHair: "none",
      selfieDataUrl: null,
    },
  },
  {
    name: "Valeria",
    avatar: {
      skinTone: "peach",
      faceShape: "oval",
      expression: "happy",
      eyeStyle: "happy_arc",
      eyeColor: "#5B3620",
      mouthStyle: "tongue_blep",
      browStyle: "arch_soft",
      noseStyle: "button",
      mole: false,
      hairStyle: "buns",
      hairColor: "#FF6B9D",
      outfitStyle: "doodle",
      shirtColor: "#E84A5F",
      pantsColor: "#F1EAD8",
      eyewear: "none",
      headwear: "bow",
      facialHair: "none",
      selfieDataUrl: null,
    },
  },
  {
    name: "Leo",
    avatar: {
      skinTone: "tan",
      faceShape: "square",
      expression: "cool",
      eyeStyle: "sly_narrow",
      eyeColor: "#2E9E62",
      mouthStyle: "smirk_side",
      browStyle: "flat_chill",
      noseStyle: "mii3d",
      mole: false,
      hairStyle: "curls",
      hairColor: "#1B181F",
      outfitStyle: "jacket",
      shirtColor: "#7B808A",
      pantsColor: "#262730",
      eyewear: "glasses",
      headwear: "none",
      facialHair: "mustache",
      selfieDataUrl: null,
    },
  },
  {
    name: "Paula",
    avatar: {
      skinTone: "light",
      faceShape: "round",
      expression: "wink",
      eyeStyle: "wink_cute",
      eyeColor: "#2B86D9",
      mouthStyle: "grin_open",
      browStyle: "arch_soft",
      noseStyle: "tiny",
      mole: false,
      hairStyle: "pigtails",
      hairColor: "#E6A93C",
      outfitStyle: "bandana",
      shirtColor: "#8B5CF6",
      pantsColor: "#354A6A",
      eyewear: "none",
      headwear: "none",
      facialHair: "none",
      selfieDataUrl: null,
    },
  },
  {
    name: "Martín",
    avatar: {
      skinTone: "brown",
      faceShape: "oval",
      expression: "mischievous",
      eyeStyle: "fierce_bold",
      eyeColor: "#5B3620",
      mouthStyle: "toothy_big",
      browStyle: "fierce_slant",
      noseStyle: "mii3d",
      mole: false,
      hairStyle: "pompadour",
      hairColor: "#1B181F",
      outfitStyle: "vest",
      shirtColor: "#F48742",
      pantsColor: "#6B5344",
      eyewear: "none",
      headwear: "cap",
      facialHair: "none",
      selfieDataUrl: null,
    },
  },
  {
    name: "Claudia",
    avatar: {
      skinTone: "peach",
      faceShape: "chubby",
      expression: "starry",
      eyeStyle: "starry_pop",
      eyeColor: "#C98524",
      mouthStyle: "grin_open",
      browStyle: "high_curved",
      noseStyle: "sketch",
      mole: false,
      hairStyle: "long",
      hairColor: "#8B542F",
      outfitStyle: "jester",
      shirtColor: "#E84A5F",
      pantsColor: "#354A6A",
      eyewear: "none",
      headwear: "crown",
      facialHair: "none",
      selfieDataUrl: null,
    },
  },
  {
    name: "Diego",
    avatar: {
      skinTone: "tan",
      faceShape: "round",
      expression: "surprised",
      eyeStyle: "sleepy_lid",
      eyeColor: "#231814",
      mouthStyle: "pout_wavy",
      browStyle: "flat_chill",
      noseStyle: "mii3d",
      mole: false,
      hairStyle: "bob",
      hairColor: "#2EA8F2",
      outfitStyle: "stripes",
      shirtColor: "#13B8A6",
      pantsColor: "#F1EAD8",
      eyewear: "sunglasses",
      headwear: "none",
      facialHair: "none",
      selfieDataUrl: null,
    },
  },
  {
    name: "Elena",
    avatar: {
      skinTone: "deep",
      faceShape: "heart",
      expression: "happy",
      eyeStyle: "kawaii_lash",
      eyeColor: "#5B3620",
      mouthStyle: "lips_soft",
      browStyle: "arch_soft",
      noseStyle: "button",
      mole: true,
      hairStyle: "afro",
      hairColor: "#1B181F",
      outfitStyle: "doodle",
      shirtColor: "#8B5CF6",
      pantsColor: "#F1EAD8",
      eyewear: "none",
      headwear: "crown",
      facialHair: "none",
      selfieDataUrl: null,
    },
  },
  {
    name: "Álvaro",
    avatar: {
      skinTone: "peach",
      faceShape: "square",
      expression: "wink",
      eyeStyle: "puppy_soft",
      eyeColor: "#2E9E62",
      mouthStyle: "smile_mii",
      browStyle: "worried_sweet",
      noseStyle: "sketch",
      mole: false,
      hairStyle: "bald",
      hairColor: "#C84222",
      outfitStyle: "hoodie",
      shirtColor: "#2EA8F2",
      pantsColor: "#6B5344",
      eyewear: "rectglasses",
      headwear: "none",
      facialHair: "beard",
      selfieDataUrl: null,
    },
  },
];
