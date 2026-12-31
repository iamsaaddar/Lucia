export const CANVAS_SIZE = 1024;

export interface AnchorGuide {
  id: string;
  label: string;
  /** Normalized Y coordinate on the 1024x1024 canvas (0..1) */
  yRatio: number;
}

/** Shared anatomical anchors on the locked 1024x1024 transparent canvas */
export const ANCHOR_GUIDES: AnchorGuide[] = [
  { id: 'crown', label: 'Crown', yRatio: 0.088 },
  { id: 'eyes', label: 'Eyes', yRatio: 0.165 },
  { id: 'neck', label: 'Neck', yRatio: 0.228 },
  { id: 'shoulders', label: 'Shoulders', yRatio: 0.268 },
  { id: 'waist', label: 'Waist', yRatio: 0.448 },
  { id: 'hips', label: 'Hips', yRatio: 0.545 },
  { id: 'ankles', label: 'Ankles', yRatio: 0.878 },
];

export type SlotId =
  | 'back-hair'
  | 'base-body'
  | 'underwear'
  | 'bottoms'
  | 'tops'
  | 'outerwear'
  | 'shoes'
  | 'glasses'
  | 'headwear';

export interface SlotDefinition {
  id: SlotId;
  label: string;
  shortLabel: string;
  defaultZ: number;
  required?: boolean;
  acceptsUpload: boolean;
  description: string;
}

/** Canonical bottom -> top slot draw order */
export const SLOT_DEFINITIONS: SlotDefinition[] = [
  {
    id: 'back-hair',
    label: 'Back Hair / Cape',
    shortLabel: 'Back Hair',
    defaultZ: 0,
    acceptsUpload: true,
    description: 'Draws behind the body silhouette. Hidden automatically under caps.',
  },
  {
    id: 'base-body',
    label: 'Base Body',
    shortLabel: 'Body',
    defaultZ: 1,
    required: true,
    acceptsUpload: true,
    description: 'Locked 1024×1024 character skin & silhouette anchor.',
  },
  {
    id: 'underwear',
    label: 'Underwear / Base Layer',
    shortLabel: 'Base Layer',
    defaultZ: 2,
    acceptsUpload: true,
    description: 'Opaque matte base bra & briefs layer.',
  },
  {
    id: 'bottoms',
    label: 'Bottoms',
    shortLabel: 'Bottoms',
    defaultZ: 3,
    acceptsUpload: true,
    description: 'Shorts or pants. Moves above Tops when tucked in.',
  },
  {
    id: 'tops',
    label: 'Tops',
    shortLabel: 'Tops',
    defaultZ: 4,
    acceptsUpload: true,
    description: 'Shirts, tanks, and hoodies. Drapes over Bottoms unless tucked.',
  },
  {
    id: 'outerwear',
    label: 'Outerwear',
    shortLabel: 'Outerwear',
    defaultZ: 5,
    acceptsUpload: true,
    description: 'Open jackets and coats drawn above Tops and Bottoms.',
  },
  {
    id: 'shoes',
    label: 'Shoes',
    shortLabel: 'Shoes',
    defaultZ: 6,
    acceptsUpload: true,
    description: 'Footwear and ankle socks snapped to the ankle anchor.',
  },
  {
    id: 'glasses',
    label: 'Eyewear / Accessories',
    shortLabel: 'Glasses',
    defaultZ: 7,
    acceptsUpload: true,
    description: 'Sunglasses and face accessories aligned to the eye anchor.',
  },
  {
    id: 'headwear',
    label: 'Headwear / Cap',
    shortLabel: 'Headwear',
    defaultZ: 8,
    acceptsUpload: true,
    description: 'Caps and hats. Triggers the hair conflict rule by default.',
  },
];

export interface LayerItem {
  id: string;
  slot: SlotId;
  name: string;
  source: 'builtin' | 'custom';
  /** Public URL for builtin layers, or data/object URL resolved from IndexedDB for custom uploads */
  assetUrl: string;
  swatchHex: string;
  notes?: string;
  hidesBackHair?: boolean;
  replacesBaseBodyWith?: string;
}

export interface LayerTransform {
  offsetX: number; // px in 1024x1024 space
  offsetY: number; // px in 1024x1024 space
  scale: number; // 0.5..1.6
}

export const DEFAULT_TRANSFORM: LayerTransform = {
  offsetX: 0,
  offsetY: 0,
  scale: 1,
};

export type TopTuckMode = 'drape' | 'tuck';
export type BackdropMode = 'chalk' | 'checker' | 'dark';

export interface WardrobeState {
  equipped: Partial<Record<SlotId, string | null>>;
  visible: Record<SlotId, boolean>;
  transforms: Partial<Record<SlotId, LayerTransform>>;
  topTuckMode: TopTuckMode;
  allowHairOverride: boolean;
}

export interface SavedPreset {
  id: string;
  name: string;
  createdAt: string;
  thumbnailDataUrl: string;
  state: WardrobeState;
}

export const BUILTIN_LAYERS: LayerItem[] = [
  // Back Hair (z0)
  {
    id: 'back-hair-wavy',
    slot: 'back-hair',
    name: 'Long Wavy Hair',
    source: 'builtin',
    assetUrl: '/layers/back-hair-wavy.png',
    swatchHex: '#3B2B23',
    notes: 'Volume behind shoulders',
  },

  // Base Body (z1)
  {
    id: 'base-lucia',
    slot: 'base-body',
    name: 'Lucia Base Body',
    source: 'builtin',
    assetUrl: '/layers/base-body.png',
    swatchHex: '#C99678',
    notes: 'Locked 1024×1024 mannequin',
    replacesBaseBodyWith: '/layers/base-body-capped.png',
  },

  // Underwear (z2)
  {
    id: 'uw-black',
    slot: 'underwear',
    name: 'Black Cotton Set',
    source: 'builtin',
    assetUrl: '/layers/underwear-black.png',
    swatchHex: '#1F1F22',
    notes: 'Default opaque base',
  },
  {
    id: 'uw-grey',
    slot: 'underwear',
    name: 'Heather Grey Set',
    source: 'builtin',
    assetUrl: '/layers/underwear-grey.png',
    swatchHex: '#848890',
    notes: 'Neutral cotton tone',
  },
  {
    id: 'uw-burgundy',
    slot: 'underwear',
    name: 'Burgundy Rib Set',
    source: 'builtin',
    assetUrl: '/layers/underwear-burgundy.png',
    swatchHex: '#7C2834',
    notes: 'Deep wine colorway',
  },

  // Bottoms (z3)
  {
    id: 'bottom-denim-shorts',
    slot: 'bottoms',
    name: 'Denim Cutoffs',
    source: 'builtin',
    assetUrl: '/layers/bottom-denim-shorts.png',
    swatchHex: '#3D5E7E',
    notes: 'High-waist + leather belt',
  },
  {
    id: 'bottom-cargo-pants',
    slot: 'bottoms',
    name: 'Charcoal Cargos',
    source: 'builtin',
    assetUrl: '/layers/bottom-cargo-pants.png',
    swatchHex: '#414440',
    notes: 'Utility pockets + cuffs',
  },

  // Tops (z4)
  {
    id: 'top-charcoal-tank',
    slot: 'tops',
    name: 'Charcoal Tank',
    source: 'builtin',
    assetUrl: '/layers/top-charcoal-tank.png',
    swatchHex: '#36373B',
    notes: 'Ribbed cropped cotton',
  },
  {
    id: 'top-white-baby-tee',
    slot: 'tops',
    name: 'White Baby Tee',
    source: 'builtin',
    assetUrl: '/layers/top-white-baby-tee.png',
    swatchHex: '#F2F2EE',
    notes: 'Fitted crew-neck',
  },
  {
    id: 'top-olive-zip-hoodie',
    slot: 'tops',
    name: 'Olive Zip Hoodie',
    source: 'builtin',
    assetUrl: '/layers/top-olive-zip-hoodie.png',
    swatchHex: '#6F755D',
    notes: 'Washed cropped fleece',
  },

  // Outerwear (z5)
  {
    id: 'outerwear-black-moto',
    slot: 'outerwear',
    name: 'Black Moto Jacket',
    source: 'builtin',
    assetUrl: '/layers/outerwear-black-moto.png',
    swatchHex: '#1D1E22',
    notes: 'Open leather shell',
  },

  // Shoes (z6)
  {
    id: 'shoes-white-sneakers',
    slot: 'shoes',
    name: 'White Sneakers',
    source: 'builtin',
    assetUrl: '/layers/shoes-white-sneakers.png',
    swatchHex: '#EAEAE4',
    notes: 'Low-top leather + socks',
  },

  // Glasses (z7)
  {
    id: 'glasses-sunglasses',
    slot: 'glasses',
    name: 'Matte Sunglasses',
    source: 'builtin',
    assetUrl: '/layers/glasses-sunglasses.png',
    swatchHex: '#202124',
    notes: 'Dark rectangular lens',
  },

  // Headwear (z8)
  {
    id: 'headwear-black-cap',
    slot: 'headwear',
    name: 'Black Baseball Cap',
    source: 'builtin',
    assetUrl: '/layers/headwear-black-cap.png',
    swatchHex: '#1B1C1F',
    notes: 'Hides conflicting hair',
    hidesBackHair: true,
  },
];

export const DEFAULT_WARDROBE_STATE: WardrobeState = {
  equipped: {
    'back-hair': null,
    'base-body': 'base-lucia',
    underwear: 'uw-black',
    bottoms: null,
    tops: null,
    outerwear: null,
    shoes: null,
    glasses: null,
    headwear: null,
  },
  visible: {
    'back-hair': true,
    'base-body': true,
    underwear: true,
    bottoms: true,
    tops: true,
    outerwear: true,
    shoes: true,
    glasses: true,
    headwear: true,
  },
  transforms: {},
  topTuckMode: 'drape',
  allowHairOverride: false,
};

export interface ResolvedLayerEntry {
  slot: SlotId;
  slotLabel: string;
  zIndex: number;
  item: LayerItem;
  drawUrl: string;
  visible: boolean;
  suppressedByRule: string | null;
  transform: LayerTransform;
}

export interface RuleResolution {
  drawStack: ResolvedLayerEntry[];
  activeRules: string[];
  tuckActive: boolean;
  hairSuppressed: boolean;
}

/**
 * Pure rule engine resolving slot z-order, tuck swapping, and hat/hair conflicts.
 */
export function resolveLayerStack(
  state: WardrobeState,
  allItems: LayerItem[]
): RuleResolution {
  const byId = new Map(allItems.map((i) => [i.id, i]));
  const activeRules: string[] = [];

  const equippedTop = state.equipped.tops ? byId.get(state.equipped.tops) : null;
  const equippedBottom = state.equipped.bottoms
    ? byId.get(state.equipped.bottoms)
    : null;
  const equippedHeadwear = state.equipped.headwear
    ? byId.get(state.equipped.headwear)
    : null;
  const equippedBackHair = state.equipped['back-hair']
    ? byId.get(state.equipped['back-hair'])
    : null;

  const headwearVisible =
    Boolean(equippedHeadwear) && state.visible.headwear !== false;
  const capHidesHair = Boolean(headwearVisible && equippedHeadwear?.hidesBackHair);
  const hairSuppressed = capHidesHair && !state.allowHairOverride;

  if (capHidesHair) {
    activeRules.push(
      state.allowHairOverride
        ? 'Cap equipped · Hair conflict override enabled'
        : 'Cap equipped · High ponytail & back hair suppressed'
    );
  }

  const tuckActive =
    state.topTuckMode === 'tuck' &&
    Boolean(equippedTop) &&
    Boolean(equippedBottom) &&
    state.visible.tops !== false &&
    state.visible.bottoms !== false;

  if (tuckActive) {
    activeRules.push('Tuck rule · Tops drawn beneath Bottoms (z3 ↔ z4)');
  }

  // Build ordered slot list respecting tuck swap
  const orderedSlots: SlotId[] = [
    'back-hair',
    'base-body',
    'underwear',
    tuckActive ? 'tops' : 'bottoms',
    tuckActive ? 'bottoms' : 'tops',
    'outerwear',
    'shoes',
    'glasses',
    'headwear',
  ];

  const slotMeta = new Map(SLOT_DEFINITIONS.map((s) => [s.id, s]));
  const drawStack: ResolvedLayerEntry[] = [];

  orderedSlots.forEach((slot, zIndex) => {
    const itemId = state.equipped[slot];
    if (!itemId) return;
    const item = byId.get(itemId);
    if (!item) return;

    const meta = slotMeta.get(slot);
    let visible = state.visible[slot] !== false;
    let suppressedByRule: string | null = null;
    let drawUrl = item.assetUrl;

    // Rule 1: Back hair suppressed under cap unless override toggled
    if (slot === 'back-hair' && hairSuppressed && equippedBackHair) {
      visible = false;
      suppressedByRule = 'Hidden under cap';
    }

    // Rule 2: Swap base body to ponytail-tucked plate when cap is active
    if (
      slot === 'base-body' &&
      hairSuppressed &&
      item.id === 'base-lucia' &&
      item.replacesBaseBodyWith
    ) {
      drawUrl = item.replacesBaseBodyWith;
    }

    // Skip duplicating black cap pixels on top if already baked cleanly into base-body-capped
    if (
      slot === 'headwear' &&
      item.id === 'headwear-black-cap' &&
      hairSuppressed &&
      state.equipped['base-body'] === 'base-lucia'
    ) {
      // Keep visible entry for layer inspector clarity; drawUrl draws cleanly right on top
    }

    drawStack.push({
      slot,
      slotLabel: meta?.shortLabel ?? slot,
      zIndex,
      item,
      drawUrl,
      visible,
      suppressedByRule,
      transform: state.transforms[slot] ?? DEFAULT_TRANSFORM,
    });
  });

  return {
    drawStack,
    activeRules,
    tuckActive,
    hairSuppressed,
  };
}

export function buildRandomWardrobe(
  current: WardrobeState,
  allItems: LayerItem[]
): WardrobeState {
  const pickOptional = (slot: SlotId, chance: number): string | null => {
    const pool = allItems.filter((i) => i.slot === slot);
    if (pool.length === 0 || Math.random() > chance) return null;
    return pool[Math.floor(Math.random() * pool.length)].id;
  };
  const pickRequired = (slot: SlotId, fallback: string): string => {
    const pool = allItems.filter((i) => i.slot === slot);
    if (pool.length === 0) return fallback;
    return pool[Math.floor(Math.random() * pool.length)].id;
  };

  const headwear = pickOptional('headwear', 0.35);
  return {
    equipped: {
      'back-hair': headwear ? null : pickOptional('back-hair', 0.45),
      'base-body': current.equipped['base-body'] ?? 'base-lucia',
      underwear: pickRequired('underwear', 'uw-black'),
      bottoms: pickOptional('bottoms', 0.85),
      tops: pickOptional('tops', 0.88),
      outerwear: pickOptional('outerwear', 0.45),
      shoes: pickOptional('shoes', 0.8),
      glasses: pickOptional('glasses', 0.45),
      headwear,
    },
    visible: {
      'back-hair': true,
      'base-body': true,
      underwear: true,
      bottoms: true,
      tops: true,
      outerwear: true,
      shoes: true,
      glasses: true,
      headwear: true,
    },
    transforms: current.transforms,
    topTuckMode: Math.random() > 0.55 ? 'tuck' : 'drape',
    allowHairOverride: false,
  };
}

export function validateImportedPresetJson(
  raw: unknown,
  allItems: LayerItem[]
): { state: WardrobeState; missingSlots: string[] } | { error: string } {
  if (!raw || typeof raw !== 'object') {
    return { error: 'File must contain a valid JSON object.' };
  }
  const obj = raw as Record<string, unknown>;
  const candidate =
    obj.state && typeof obj.state === 'object'
      ? (obj.state as Record<string, unknown>)
      : obj;

  if (!candidate.equipped || typeof candidate.equipped !== 'object') {
    return { error: 'Missing "equipped" slot map in JSON preset.' };
  }

  const validItemIds = new Set(allItems.map((i) => i.id));
  const equippedInput = candidate.equipped as Record<string, unknown>;
  const equipped: Partial<Record<SlotId, string | null>> = {
    ...DEFAULT_WARDROBE_STATE.equipped,
  };
  const missingSlots: string[] = [];

  for (const def of SLOT_DEFINITIONS) {
    const val = equippedInput[def.id];
    if (val === null || val === undefined || val === '') {
      equipped[def.id] = def.required ? 'base-lucia' : null;
    } else if (typeof val === 'string' && validItemIds.has(val)) {
      equipped[def.id] = val;
    } else {
      equipped[def.id] = def.required ? 'base-lucia' : null;
      missingSlots.push(def.shortLabel);
    }
  }

  const visible: Record<SlotId, boolean> = {
    ...DEFAULT_WARDROBE_STATE.visible,
  };
  if (candidate.visible && typeof candidate.visible === 'object') {
    const visInput = candidate.visible as Record<string, unknown>;
    for (const def of SLOT_DEFINITIONS) {
      if (typeof visInput[def.id] === 'boolean') {
        visible[def.id] = visInput[def.id] as boolean;
      }
    }
  }

  const transforms: Partial<Record<SlotId, LayerTransform>> = {};
  if (candidate.transforms && typeof candidate.transforms === 'object') {
    const tInput = candidate.transforms as Record<string, unknown>;
    for (const def of SLOT_DEFINITIONS) {
      const entry = tInput[def.id];
      if (entry && typeof entry === 'object') {
        const te = entry as Record<string, unknown>;
        transforms[def.id] = {
          offsetX:
            typeof te.offsetX === 'number'
              ? Math.max(-300, Math.min(300, te.offsetX))
              : 0,
          offsetY:
            typeof te.offsetY === 'number'
              ? Math.max(-300, Math.min(300, te.offsetY))
              : 0,
          scale:
            typeof te.scale === 'number'
              ? Math.max(0.5, Math.min(1.6, te.scale))
              : 1,
        };
      }
    }
  }

  return {
    state: {
      equipped,
      visible,
      transforms,
      topTuckMode: candidate.topTuckMode === 'tuck' ? 'tuck' : 'drape',
      allowHairOverride: candidate.allowHairOverride === true,
    },
    missingSlots,
  };
}
