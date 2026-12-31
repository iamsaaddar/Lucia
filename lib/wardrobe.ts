export type TopStyle =
  | 'crop-sunset'
  | 'tank'
  | 'bomber-crop'
  | 'jumpsuit-top'
  | 'silk-halter'
  | 'corset'
  | 'hoodie-crop';

export type BottomStyle =
  | 'denim-shorts'
  | 'cargo-pants'
  | 'jumpsuit-pants'
  | 'mini-skirt'
  | 'evening-skirt'
  | 'biker-shorts'
  | 'wide-trousers';

export type ShoeStyle =
  | 'sneakers'
  | 'heels'
  | 'combat-boots'
  | 'slides'
  | 'high-tops';

export type HairStyle =
  | 'wavy-down'
  | 'messy-bun'
  | 'high-ponytail'
  | 'shoulder-bob';

export type FabricType =
  | 'cotton'
  | 'denim'
  | 'silk'
  | 'leather'
  | 'knit'
  | 'metallic';

export type PatternType =
  | 'solid'
  | 'sunset-stripe'
  | 'palm-print'
  | 'denim-wash'
  | 'camo'
  | 'tie-dye'
  | 'leopard'
  | 'checkered'
  | 'geometric';

export type SunglassesStyle = 'none' | 'aviator' | 'cateye' | 'visor';

export type LightingMood =
  | 'golden-hour'
  | 'coral-dusk'
  | 'studio-clean'
  | 'ocean-night';

export type CameraPresetId = 'full' | 'upper' | 'portrait' | 'side' | 'shoes';

export interface GarmentSpec {
  primaryColor: string;
  secondaryColor: string;
  accentColor: string;
  fabric: FabricType;
  pattern: PatternType;
  roughness: number;
  metalness: number;
  sheen: number;
  graphicText?: string;
}

export interface TopSpec extends GarmentSpec {
  style: TopStyle;
}

export interface BottomSpec extends GarmentSpec {
  style: BottomStyle;
}

export interface ShoeSpec {
  style: ShoeStyle;
  primaryColor: string;
  secondaryColor: string;
  soleColor: string;
}

export interface HairSpec {
  style: HairStyle;
  color: string;
  highlightColor: string;
}

export interface AccessoriesSpec {
  hoops: boolean;
  necklace: boolean;
  sunglasses: SunglassesStyle;
  belt: boolean;
  anklet: boolean;
  metalColor: string;
}

export interface OutfitConfig {
  id: string;
  name: string;
  description: string;
  source: 'starter' | 'preset' | 'ai' | 'custom';
  createdAt: number;
  top: TopSpec;
  bottom: BottomSpec;
  shoes: ShoeSpec;
  hair: HairSpec;
  accessories: AccessoriesSpec;
  moodSuggestion?: LightingMood;
}

export const TOP_STYLE_OPTIONS: { id: TopStyle; label: string }[] = [
  { id: 'crop-sunset', label: 'Crop Jersey' },
  { id: 'tank', label: 'Ribbed Tank' },
  { id: 'silk-halter', label: 'Silk Halter' },
  { id: 'corset', label: 'Corset Top' },
  { id: 'bomber-crop', label: 'Cropped Jacket' },
  { id: 'hoodie-crop', label: 'Crop Hoodie' },
  { id: 'jumpsuit-top', label: 'Utility Shirt' },
];

export const BOTTOM_STYLE_OPTIONS: { id: BottomStyle; label: string }[] = [
  { id: 'denim-shorts', label: 'Denim Shorts' },
  { id: 'biker-shorts', label: 'Biker Shorts' },
  { id: 'cargo-pants', label: 'Cargo Pants' },
  { id: 'wide-trousers', label: 'Wide Trousers' },
  { id: 'mini-skirt', label: 'Mini Skirt' },
  { id: 'evening-skirt', label: 'Slit Skirt' },
  { id: 'jumpsuit-pants', label: 'Utility Pants' },
];

export const SHOE_STYLE_OPTIONS: { id: ShoeStyle; label: string }[] = [
  { id: 'sneakers', label: 'Low Sneakers' },
  { id: 'high-tops', label: 'High-Tops' },
  { id: 'heels', label: 'Strappy Heels' },
  { id: 'combat-boots', label: 'Combat Boots' },
  { id: 'slides', label: 'Pool Slides' },
];

export const HAIR_STYLE_OPTIONS: { id: HairStyle; label: string }[] = [
  { id: 'wavy-down', label: 'Wavy Down' },
  { id: 'messy-bun', label: 'Low Messy Bun' },
  { id: 'high-ponytail', label: 'High Ponytail' },
  { id: 'shoulder-bob', label: 'Layered Bob' },
];

export const FABRIC_OPTIONS: {
  id: FabricType;
  label: string;
  roughness: number;
  metalness: number;
  sheen: number;
}[] = [
  { id: 'cotton', label: 'Cotton', roughness: 0.86, metalness: 0.0, sheen: 0.18 },
  { id: 'denim', label: 'Denim', roughness: 0.9, metalness: 0.0, sheen: 0.12 },
  { id: 'silk', label: 'Silk', roughness: 0.34, metalness: 0.08, sheen: 0.9 },
  { id: 'leather', label: 'Leather', roughness: 0.42, metalness: 0.1, sheen: 0.35 },
  { id: 'knit', label: 'Ribbed Knit', roughness: 0.94, metalness: 0.0, sheen: 0.22 },
  { id: 'metallic', label: 'Metallic', roughness: 0.26, metalness: 0.82, sheen: 0.2 },
];

export const PATTERN_OPTIONS: { id: PatternType; label: string }[] = [
  { id: 'solid', label: 'Solid' },
  { id: 'sunset-stripe', label: 'Sunset Stripe' },
  { id: 'denim-wash', label: 'Denim Wash' },
  { id: 'palm-print', label: 'Palm Print' },
  { id: 'tie-dye', label: 'Tie-Dye' },
  { id: 'camo', label: 'Camo' },
  { id: 'leopard', label: 'Leopard' },
  { id: 'checkered', label: 'Checker' },
  { id: 'geometric', label: 'Geometric' },
];

export const SUNGLASSES_OPTIONS: { id: SunglassesStyle; label: string }[] = [
  { id: 'none', label: 'None' },
  { id: 'aviator', label: 'Aviator' },
  { id: 'cateye', label: 'Cat-Eye' },
  { id: 'visor', label: 'Shield Visor' },
];

export const CURATED_SWATCHES = [
  '#F5EFEA',
  '#E85D75',
  '#F29C6B',
  '#3D6B99',
  '#1F1D22',
  '#6E7278',
  '#2E5A4E',
  '#C9A25B',
  '#9A5268',
  '#7D4E38',
  '#E7D8C5',
  '#3B3154',
];

export const HAIR_SWATCHES = [
  { label: 'Espresso', color: '#241712', highlight: '#4E3325' },
  { label: 'Warm Chestnut', color: '#3E2318', highlight: '#7B4C33' },
  { label: 'Sunlit Caramel', color: '#4A2C1D', highlight: '#A87042' },
  { label: 'Jet Black', color: '#141114', highlight: '#342A30' },
  { label: 'Honey Blonde', color: '#9D7344', highlight: '#DEC08F' },
  { label: 'Deep Auburn', color: '#56211B', highlight: '#9B4834' },
];

export const METAL_SWATCHES = [
  { label: 'Gold', color: '#D8AF63' },
  { label: 'Rose Gold', color: '#D99B89' },
  { label: 'Silver', color: '#D0D3D8' },
  { label: 'Gunmetal', color: '#4D515A' },
];

export const LIGHTING_MOODS: {
  id: LightingMood;
  label: string;
  keyColor: string;
  keyIntensity: number;
  rimColor: string;
  rimIntensity: number;
  hemiSky: string;
  hemiGround: string;
  hemiIntensity: number;
  skyTop: string;
  skyMid: string;
  skyHorizon: string;
  sunColor: string;
  fogColor: string;
  exposure: number;
}[] = [
  {
    id: 'golden-hour',
    label: 'Golden Hour',
    keyColor: '#FFD5A8',
    keyIntensity: 2.55,
    rimColor: '#FF8A65',
    rimIntensity: 1.55,
    hemiSky: '#7C93B8',
    hemiGround: '#5A3A2E',
    hemiIntensity: 1.05,
    skyTop: '#242347',
    skyMid: '#B85A6C',
    skyHorizon: '#F9B372',
    sunColor: '#FFE5B4',
    fogColor: '#3B2832',
    exposure: 1.08,
  },
  {
    id: 'coral-dusk',
    label: 'Coral Dusk',
    keyColor: '#FFBDA5',
    keyIntensity: 2.25,
    rimColor: '#D66B9C',
    rimIntensity: 1.75,
    hemiSky: '#686A9C',
    hemiGround: '#4A2B32',
    hemiIntensity: 0.95,
    skyTop: '#161530',
    skyMid: '#8F3E6E',
    skyHorizon: '#F28672',
    sunColor: '#FFC0A8',
    fogColor: '#2B1F2E',
    exposure: 1.06,
  },
  {
    id: 'studio-clean',
    label: 'Studio Light',
    keyColor: '#FFF7EE',
    keyIntensity: 2.4,
    rimColor: '#D7E5F5',
    rimIntensity: 1.15,
    hemiSky: '#D5DEE8',
    hemiGround: '#584E4A',
    hemiIntensity: 1.2,
    skyTop: '#5B6778',
    skyMid: '#A6B0BD',
    skyHorizon: '#E4DCD4',
    sunColor: '#FFFFFF',
    fogColor: '#363234',
    exposure: 1.06,
  },
  {
    id: 'ocean-night',
    label: 'Ocean Night',
    keyColor: '#AFC8EE',
    keyIntensity: 1.85,
    rimColor: '#EE6D90',
    rimIntensity: 1.9,
    hemiSky: '#2E4373',
    hemiGround: '#241826',
    hemiIntensity: 0.85,
    skyTop: '#0B1024',
    skyMid: '#1C284D',
    skyHorizon: '#614163',
    sunColor: '#D9E4FF',
    fogColor: '#141729',
    exposure: 1.04,
  },
];

export const CAMERA_PRESETS: {
  id: CameraPresetId;
  label: string;
  position: [number, number, number];
  target: [number, number, number];
}[] = [
  { id: 'full', label: 'Full Body', position: [0.35, 1.38, 3.65], target: [0, 1.0, 0] },
  { id: 'upper', label: 'Upper', position: [0.22, 1.48, 2.0], target: [0, 1.28, 0] },
  { id: 'portrait', label: 'Portrait', position: [0.16, 1.66, 1.12], target: [0, 1.56, 0] },
  { id: 'side', label: 'Profile', position: [2.85, 1.32, 1.1], target: [0, 1.0, 0] },
  { id: 'shoes', label: 'Footwear', position: [0.65, 0.52, 1.55], target: [0, 0.25, 0] },
];

export const AI_PROMPT_SUGGESTIONS = [
  'Emerald velvet evening slit skirt with gold corset',
  '90s pastel windbreaker with white biker shorts and shades',
  'Midnight leather moto jacket with combat boots',
  'Sunlit linen beach set with palm print halter',
  'Rose gold sequined rooftop party outfit',
  'Olive tactical heist gear with cargo pants',
];

export const STARTER_OUTFIT: OutfitConfig = {
  id: 'starter-vice-sunset',
  name: 'Vice Sunset',
  description: 'Signature sunset crop top paired with high-waisted frayed denim shorts, gold hoops, and clean low-top sneakers.',
  source: 'starter',
  createdAt: 1,
  top: {
    style: 'crop-sunset',
    primaryColor: '#F5EFEA',
    secondaryColor: '#E85C7E',
    accentColor: '#F49D6E',
    fabric: 'cotton',
    pattern: 'sunset-stripe',
    roughness: 0.84,
    metalness: 0.0,
    sheen: 0.2,
    graphicText: 'VICE',
  },
  bottom: {
    style: 'denim-shorts',
    primaryColor: '#4B749F',
    secondaryColor: '#8FB0CF',
    accentColor: '#D6A45C',
    fabric: 'denim',
    pattern: 'denim-wash',
    roughness: 0.9,
    metalness: 0.0,
    sheen: 0.12,
  },
  shoes: {
    style: 'sneakers',
    primaryColor: '#F3EEE9',
    secondaryColor: '#E85C7E',
    soleColor: '#D8CFC5',
  },
  hair: {
    style: 'wavy-down',
    color: '#251712',
    highlightColor: '#69402C',
  },
  accessories: {
    hoops: true,
    necklace: true,
    sunglasses: 'none',
    belt: true,
    anklet: true,
    metalColor: '#D8AF63',
  },
  moodSuggestion: 'golden-hour',
};

export const PRESET_OUTFITS: OutfitConfig[] = [
  STARTER_OUTFIT,
  {
    id: 'preset-leonida-utility',
    name: 'Leonida Yard',
    description: 'Two-piece slate correctional utility set with crisp white undershirt trim and low messy bun.',
    source: 'preset',
    createdAt: 2,
    top: {
      style: 'jumpsuit-top',
      primaryColor: '#5B6269',
      secondaryColor: '#ECE8E3',
      accentColor: '#3C4248',
      fabric: 'cotton',
      pattern: 'solid',
      roughness: 0.9,
      metalness: 0.0,
      sheen: 0.1,
      graphicText: 'LCD',
    },
    bottom: {
      style: 'jumpsuit-pants',
      primaryColor: '#555C63',
      secondaryColor: '#3E434A',
      accentColor: '#C9CDD1',
      fabric: 'cotton',
      pattern: 'solid',
      roughness: 0.9,
      metalness: 0.0,
      sheen: 0.08,
    },
    shoes: {
      style: 'combat-boots',
      primaryColor: '#252326',
      secondaryColor: '#3A373C',
      soleColor: '#19171A',
    },
    hair: {
      style: 'messy-bun',
      color: '#211410',
      highlightColor: '#4E3124',
    },
    accessories: {
      hoops: false,
      necklace: false,
      sunglasses: 'none',
      belt: false,
      anklet: false,
      metalColor: '#C8CCD2',
    },
    moodSuggestion: 'studio-clean',
  },
  {
    id: 'preset-ocean-silk',
    name: 'Ocean Drive',
    description: 'Champagne silk halter paired with a sleek espresso slit skirt, strappy heels, and cat-eye shades.',
    source: 'preset',
    createdAt: 3,
    top: {
      style: 'silk-halter',
      primaryColor: '#E8CDB0',
      secondaryColor: '#C89B6E',
      accentColor: '#D8AF63',
      fabric: 'silk',
      pattern: 'solid',
      roughness: 0.3,
      metalness: 0.14,
      sheen: 0.92,
    },
    bottom: {
      style: 'evening-skirt',
      primaryColor: '#2A1D22',
      secondaryColor: '#482F38',
      accentColor: '#D8AF63',
      fabric: 'silk',
      pattern: 'solid',
      roughness: 0.34,
      metalness: 0.08,
      sheen: 0.85,
    },
    shoes: {
      style: 'heels',
      primaryColor: '#D8AF63',
      secondaryColor: '#B5893D',
      soleColor: '#2A1D1B',
    },
    hair: {
      style: 'high-ponytail',
      color: '#241712',
      highlightColor: '#7A4A2E',
    },
    accessories: {
      hoops: true,
      necklace: true,
      sunglasses: 'cateye',
      belt: false,
      anklet: true,
      metalColor: '#D8AF63',
    },
    moodSuggestion: 'coral-dusk',
  },
  {
    id: 'preset-night-heist',
    name: 'Night Runner',
    description: 'Matte leather cropped jacket, tactical charcoal cargo trousers, and lace-up boots for after-hours.',
    source: 'preset',
    createdAt: 4,
    top: {
      style: 'bomber-crop',
      primaryColor: '#1E1B20',
      secondaryColor: '#37323A',
      accentColor: '#B74C5B',
      fabric: 'leather',
      pattern: 'solid',
      roughness: 0.42,
      metalness: 0.14,
      sheen: 0.32,
    },
    bottom: {
      style: 'cargo-pants',
      primaryColor: '#2D2E32',
      secondaryColor: '#43454B',
      accentColor: '#8B9098',
      fabric: 'cotton',
      pattern: 'camo',
      roughness: 0.88,
      metalness: 0.02,
      sheen: 0.1,
    },
    shoes: {
      style: 'combat-boots',
      primaryColor: '#1C1A1E',
      secondaryColor: '#3B363E',
      soleColor: '#141215',
    },
    hair: {
      style: 'shoulder-bob',
      color: '#191315',
      highlightColor: '#453238',
    },
    accessories: {
      hoops: true,
      necklace: true,
      sunglasses: 'aviator',
      belt: true,
      anklet: false,
      metalColor: '#C8CDD3',
    },
    moodSuggestion: 'ocean-night',
  },
  {
    id: 'preset-south-beach',
    name: 'Bayfront Linen',
    description: 'Relaxed palm-print ribbed tank with wide cream trousers and poolside platform slides.',
    source: 'preset',
    createdAt: 5,
    top: {
      style: 'tank',
      primaryColor: '#F3ECE2',
      secondaryColor: '#366E5E',
      accentColor: '#E38E6B',
      fabric: 'knit',
      pattern: 'palm-print',
      roughness: 0.9,
      metalness: 0.0,
      sheen: 0.2,
    },
    bottom: {
      style: 'wide-trousers',
      primaryColor: '#E6D8C6',
      secondaryColor: '#CBB8A0',
      accentColor: '#B5895A',
      fabric: 'cotton',
      pattern: 'solid',
      roughness: 0.88,
      metalness: 0.0,
      sheen: 0.16,
    },
    shoes: {
      style: 'slides',
      primaryColor: '#D6B999',
      secondaryColor: '#9C734B',
      soleColor: '#4D3726',
    },
    hair: {
      style: 'wavy-down',
      color: '#342017',
      highlightColor: '#96643C',
    },
    accessories: {
      hoops: true,
      necklace: true,
      sunglasses: 'aviator',
      belt: true,
      anklet: true,
      metalColor: '#D8AF63',
    },
    moodSuggestion: 'golden-hour',
  },
  {
    id: 'preset-sunset-track',
    name: 'Starlight Sport',
    description: 'Cropped coral hoodie paired with fitted midnight biker shorts, high-tops, and shield visor.',
    source: 'preset',
    createdAt: 6,
    top: {
      style: 'hoodie-crop',
      primaryColor: '#D96B5E',
      secondaryColor: '#F6D3C3',
      accentColor: '#2B2330',
      fabric: 'cotton',
      pattern: 'tie-dye',
      roughness: 0.88,
      metalness: 0.0,
      sheen: 0.18,
    },
    bottom: {
      style: 'biker-shorts',
      primaryColor: '#1E1B24',
      secondaryColor: '#E8785A',
      accentColor: '#F2EFEA',
      fabric: 'knit',
      pattern: 'geometric',
      roughness: 0.72,
      metalness: 0.04,
      sheen: 0.28,
    },
    shoes: {
      style: 'high-tops',
      primaryColor: '#F2ECE6',
      secondaryColor: '#D96B5E',
      soleColor: '#262028',
    },
    hair: {
      style: 'high-ponytail',
      color: '#221612',
      highlightColor: '#6E4530',
    },
    accessories: {
      hoops: true,
      necklace: false,
      sunglasses: 'visor',
      belt: false,
      anklet: false,
      metalColor: '#D99B89',
    },
    moodSuggestion: 'golden-hour',
  },
];

const HEX_RE = /^#[0-9a-fA-F]{6}$/;

export function clampNumber(value: unknown, min: number, max: number, fallback: number): number {
  const num = typeof value === 'number' ? value : Number(value);
  if (!Number.isFinite(num)) return fallback;
  return Math.min(max, Math.max(min, num));
}

export function normalizeHex(value: unknown, fallback: string): string {
  if (typeof value !== 'string') return fallback;
  const trimmed = value.trim();
  if (HEX_RE.test(trimmed)) return trimmed.toUpperCase();
  return fallback;
}

export function pickEnum<T extends string>(
  value: unknown,
  allowed: readonly T[],
  fallback: T
): T {
  return typeof value === 'string' && (allowed as readonly string[]).includes(value)
    ? (value as T)
    : fallback;
}

export function sanitizeOutfit(raw: unknown, fallbackId?: string): OutfitConfig {
  const src = (raw && typeof raw === 'object' ? raw : {}) as Record<string, unknown>;
  const topRaw = (src.top && typeof src.top === 'object' ? src.top : {}) as Record<string, unknown>;
  const bottomRaw = (src.bottom && typeof src.bottom === 'object' ? src.bottom : {}) as Record<string, unknown>;
  const shoesRaw = (src.shoes && typeof src.shoes === 'object' ? src.shoes : {}) as Record<string, unknown>;
  const hairRaw = (src.hair && typeof src.hair === 'object' ? src.hair : {}) as Record<string, unknown>;
  const accRaw = (src.accessories && typeof src.accessories === 'object' ? src.accessories : {}) as Record<string, unknown>;

  const topStyles: TopStyle[] = ['crop-sunset', 'tank', 'bomber-crop', 'jumpsuit-top', 'silk-halter', 'corset', 'hoodie-crop'];
  const bottomStyles: BottomStyle[] = ['denim-shorts', 'cargo-pants', 'jumpsuit-pants', 'mini-skirt', 'evening-skirt', 'biker-shorts', 'wide-trousers'];
  const shoeStyles: ShoeStyle[] = ['sneakers', 'heels', 'combat-boots', 'slides', 'high-tops'];
  const hairStyles: HairStyle[] = ['wavy-down', 'messy-bun', 'high-ponytail', 'shoulder-bob'];
  const fabrics: FabricType[] = ['cotton', 'denim', 'silk', 'leather', 'knit', 'metallic'];
  const patterns: PatternType[] = ['solid', 'sunset-stripe', 'palm-print', 'denim-wash', 'camo', 'tie-dye', 'leopard', 'checkered', 'geometric'];
  const shades: SunglassesStyle[] = ['none', 'aviator', 'cateye', 'visor'];
  const moods: LightingMood[] = ['golden-hour', 'coral-dusk', 'studio-clean', 'ocean-night'];

  const rawText = typeof topRaw.graphicText === 'string' ? topRaw.graphicText.trim().slice(0, 10) : undefined;

  return {
    id:
      typeof src.id === 'string' && src.id.trim().length > 0
        ? src.id
        : fallbackId ?? `ai-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
    name: typeof src.name === 'string' && src.name.trim() ? src.name.trim().slice(0, 32) : 'Custom Look',
    description:
      typeof src.description === 'string' && src.description.trim()
        ? src.description.trim().slice(0, 160)
        : 'AI-styled outfit tailored for Lucia.',
    source: pickEnum(src.source, ['starter', 'preset', 'ai', 'custom'] as const, 'ai'),
    createdAt: typeof src.createdAt === 'number' ? src.createdAt : Date.now(),
    top: {
      style: pickEnum(topRaw.style, topStyles, STARTER_OUTFIT.top.style),
      primaryColor: normalizeHex(topRaw.primaryColor, STARTER_OUTFIT.top.primaryColor),
      secondaryColor: normalizeHex(topRaw.secondaryColor, STARTER_OUTFIT.top.secondaryColor),
      accentColor: normalizeHex(topRaw.accentColor, STARTER_OUTFIT.top.accentColor),
      fabric: pickEnum(topRaw.fabric, fabrics, 'cotton'),
      pattern: pickEnum(topRaw.pattern, patterns, 'solid'),
      roughness: clampNumber(topRaw.roughness, 0.12, 1, 0.78),
      metalness: clampNumber(topRaw.metalness, 0, 0.95, 0.02),
      sheen: clampNumber(topRaw.sheen, 0, 1, 0.2),
      ...(rawText ? { graphicText: rawText } : {}),
    },
    bottom: {
      style: pickEnum(bottomRaw.style, bottomStyles, STARTER_OUTFIT.bottom.style),
      primaryColor: normalizeHex(bottomRaw.primaryColor, STARTER_OUTFIT.bottom.primaryColor),
      secondaryColor: normalizeHex(bottomRaw.secondaryColor, STARTER_OUTFIT.bottom.secondaryColor),
      accentColor: normalizeHex(bottomRaw.accentColor, STARTER_OUTFIT.bottom.accentColor),
      fabric: pickEnum(bottomRaw.fabric, fabrics, 'denim'),
      pattern: pickEnum(bottomRaw.pattern, patterns, 'solid'),
      roughness: clampNumber(bottomRaw.roughness, 0.12, 1, 0.85),
      metalness: clampNumber(bottomRaw.metalness, 0, 0.95, 0.02),
      sheen: clampNumber(bottomRaw.sheen, 0, 1, 0.16),
    },
    shoes: {
      style: pickEnum(shoesRaw.style, shoeStyles, STARTER_OUTFIT.shoes.style),
      primaryColor: normalizeHex(shoesRaw.primaryColor, STARTER_OUTFIT.shoes.primaryColor),
      secondaryColor: normalizeHex(shoesRaw.secondaryColor, STARTER_OUTFIT.shoes.secondaryColor),
      soleColor: normalizeHex(shoesRaw.soleColor, STARTER_OUTFIT.shoes.soleColor),
    },
    hair: {
      style: pickEnum(hairRaw.style, hairStyles, STARTER_OUTFIT.hair.style),
      color: normalizeHex(hairRaw.color, STARTER_OUTFIT.hair.color),
      highlightColor: normalizeHex(hairRaw.highlightColor, STARTER_OUTFIT.hair.highlightColor),
    },
    accessories: {
      hoops: typeof accRaw.hoops === 'boolean' ? accRaw.hoops : true,
      necklace: typeof accRaw.necklace === 'boolean' ? accRaw.necklace : true,
      sunglasses: pickEnum(accRaw.sunglasses, shades, 'none'),
      belt: typeof accRaw.belt === 'boolean' ? accRaw.belt : false,
      anklet: typeof accRaw.anklet === 'boolean' ? accRaw.anklet : false,
      metalColor: normalizeHex(accRaw.metalColor, '#D8AF63'),
    },
    moodSuggestion:
      typeof src.moodSuggestion === 'string' && (moods as string[]).includes(src.moodSuggestion)
        ? (src.moodSuggestion as LightingMood)
        : undefined,
  };
}

export function cloneOutfit(outfit: OutfitConfig): OutfitConfig {
  return {
    ...outfit,
    top: { ...outfit.top },
    bottom: { ...outfit.bottom },
    shoes: { ...outfit.shoes },
    hair: { ...outfit.hair },
    accessories: { ...outfit.accessories },
  };
}
