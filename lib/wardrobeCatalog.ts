export type OutfitId =
  | 'starter-tank-denim'
  | 'vice-sunset'
  | 'leonida-yard'
  | 'ocean-drive'
  | 'night-runner'
  | 'bayfront-linen';

export type StudioMoodId =
  | 'studio-ivory'
  | 'golden-hour'
  | 'coral-dusk'
  | 'cool-slate';

export type FilmToneId = 'natural' | 'warm-film' | 'crisp' | 'noir';

export interface OutfitItem {
  id: OutfitId;
  name: string;
  tag: string;
  description: string;
  pieces: string;
  swatches: [string, string, string];
  imageSrc: string;
  hasMultiAngle: boolean;
  defaultMood: StudioMoodId;
  isStarter?: boolean;
}

export const WARDROBE_OUTFITS: OutfitItem[] = [
  {
    id: 'starter-tank-denim',
    name: 'Base Tank & Denim',
    tag: 'Starter',
    description:
      'Signature everyday look with cropped charcoal tank, frayed denim shorts, leather belt, and clean white sneakers.',
    pieces: 'Charcoal tank · Frayed denim shorts · White sneakers · Gold hoops',
    swatches: ['#3A3B40', '#4273A1', '#EDE8E2'],
    imageSrc: '/character/front.jpg',
    hasMultiAngle: true,
    defaultMood: 'studio-ivory',
    isStarter: true,
  },
  {
    id: 'vice-sunset',
    name: 'Vice Sunset',
    tag: 'Streetwear',
    description:
      'Retro cropped white jersey with bold coral and sunset-orange chest stripes paired with denim cutoffs and coral-trim sneakers.',
    pieces: 'Sunset stripe crop tee · Denim shorts · Coral sneakers',
    swatches: ['#F6F1EB', '#E86C6A', '#F4A261'],
    imageSrc: '/character/outfits/vice-sunset.jpg',
    hasMultiAngle: false,
    defaultMood: 'golden-hour',
  },
  {
    id: 'leonida-yard',
    name: 'Leonida Yard',
    tag: 'Utility',
    description:
      'Slate-grey correctional utility shirt layered over a crisp white crew tee, matching trousers, black boots, and a low messy bun.',
    pieces: 'Slate work shirt · Utility trousers · Black boots · Low bun',
    swatches: ['#63707A', '#E9ECEF', '#242326'],
    imageSrc: '/character/outfits/leonida-yard.jpg',
    hasMultiAngle: false,
    defaultMood: 'cool-slate',
  },
  {
    id: 'ocean-drive',
    name: 'Ocean Drive',
    tag: 'Evening',
    description:
      'Draped champagne-gold silk halter paired with a sleek obsidian high-slit satin midi skirt and strappy gold heels.',
    pieces: 'Champagne silk halter · Black slit skirt · Gold stilettos',
    swatches: ['#E4CFA8', '#1D1920', '#CFA45A'],
    imageSrc: '/character/outfits/ocean-drive.jpg',
    hasMultiAngle: false,
    defaultMood: 'coral-dusk',
  },
  {
    id: 'night-runner',
    name: 'Night Runner',
    tag: 'After-Hours',
    description:
      'Cropped matte-black leather moto jacket with aviators tucked into a white ribbed tank, charcoal cargo pants, and combat boots.',
    pieces: 'Black moto jacket · Cargo pants · Combat boots · Aviators',
    swatches: ['#212025', '#424448', '#EDE6DC'],
    imageSrc: '/character/outfits/night-runner.jpg',
    hasMultiAngle: false,
    defaultMood: 'coral-dusk',
  },
  {
    id: 'bayfront-linen',
    name: 'Bayfront Linen',
    tag: 'Resort',
    description:
      'Knotted cream palm-print linen halter paired with tailored sand-beige wide-leg trousers, woven belt, and tan platform slides.',
    pieces: 'Palm-print halter · Wide linen trousers · Platform slides',
    swatches: ['#EFE6D8', '#7D9280', '#C49A6C'],
    imageSrc: '/character/outfits/bayfront-linen.jpg',
    hasMultiAngle: false,
    defaultMood: 'golden-hour',
  },
];

export interface StudioMood {
  id: StudioMoodId;
  label: string;
  baseHex: string;
  glowGradient: string;
  vignetteGradient: string;
  tintOverlay?: string;
}

export const STUDIO_MOODS: StudioMood[] = [
  {
    id: 'studio-ivory',
    label: 'Warm Studio',
    baseHex: '#F3ECE4',
    glowGradient:
      'radial-gradient(ellipse 68% 76% at 50% 42%, rgba(255,251,246,0.72) 0%, rgba(243,236,228,0) 72%)',
    vignetteGradient:
      'radial-gradient(ellipse 96% 96% at 50% 50%, rgba(243,236,228,0) 56%, rgba(214,198,184,0.44) 100%)',
  },
  {
    id: 'golden-hour',
    label: 'Golden Hour',
    baseHex: '#F2E3D0',
    glowGradient:
      'radial-gradient(ellipse 72% 76% at 72% 30%, rgba(255,198,132,0.34) 0%, rgba(242,227,208,0) 68%)',
    vignetteGradient:
      'radial-gradient(ellipse 95% 95% at 50% 50%, rgba(242,227,208,0) 48%, rgba(208,144,98,0.36) 100%)',
    tintOverlay: 'rgba(255, 196, 130, 0.08)',
  },
  {
    id: 'coral-dusk',
    label: 'Coral Dusk',
    baseHex: '#EDE0DE',
    glowGradient:
      'radial-gradient(ellipse 72% 76% at 24% 34%, rgba(220,120,164,0.22) 0%, rgba(237,224,222,0) 68%), radial-gradient(ellipse 66% 72% at 78% 28%, rgba(242,148,112,0.28) 0%, rgba(237,224,222,0) 68%)',
    vignetteGradient:
      'radial-gradient(ellipse 95% 95% at 50% 50%, rgba(237,224,222,0) 46%, rgba(164,108,132,0.32) 100%)',
    tintOverlay: 'rgba(220, 128, 152, 0.07)',
  },
  {
    id: 'cool-slate',
    label: 'Clean Slate',
    baseHex: '#E8ECEF',
    glowGradient:
      'radial-gradient(ellipse 72% 76% at 50% 34%, rgba(255,255,255,0.68) 0%, rgba(232,236,239,0) 70%)',
    vignetteGradient:
      'radial-gradient(ellipse 95% 95% at 50% 50%, rgba(232,236,239,0) 52%, rgba(148,163,178,0.32) 100%)',
    tintOverlay: 'rgba(130, 155, 180, 0.06)',
  },
];

export const FILM_TONES: { id: FilmToneId; label: string; filter: string }[] = [
  { id: 'natural', label: 'Original', filter: 'none' },
  {
    id: 'warm-film',
    label: 'Warm Film',
    filter: 'saturate(1.08) contrast(1.03) sepia(0.08)',
  },
  {
    id: 'crisp',
    label: 'Punchy Art',
    filter: 'saturate(1.16) contrast(1.08)',
  },
  {
    id: 'noir',
    label: 'Noir Mono',
    filter: 'grayscale(1) contrast(1.12)',
  },
];

export const STYLIST_PROMPTS = [
  'Rooftop dinner on Ocean Drive at dusk',
  'Fast late-night getaway in the rain',
  'Sunny afternoon along Vice Beach boardwalk',
  'Low-key yard day fresh out of lockup',
  'Golden-hour cruise down the bayfront',
];
