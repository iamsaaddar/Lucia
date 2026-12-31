export type CharacterViewId = 'front' | 'side' | 'back' | 'portrait';

export interface CharacterViewMeta {
  id: CharacterViewId;
  indexLabel: string;
  shortLabel: string;
  label: string;
  subtitle: string;
  imageSrc: string;
  alt: string;
  objectPosition: string;
  /** True for full-body turnaround plates selectable via horizontal scrub */
  isTurnaround: boolean;
}

export const CHARACTER_VIEWS: CharacterViewMeta[] = [
  {
    id: 'front',
    indexLabel: '01',
    shortLabel: 'Front',
    label: 'Hero Front',
    subtitle: 'Full body · Three-quarter stance',
    imageSrc: '/character/front.jpg',
    alt: 'Lucia Caminos full-body hero front view in GTA key-art style',
    objectPosition: '50% 48%',
    isTurnaround: true,
  },
  {
    id: 'side',
    indexLabel: '02',
    shortLabel: 'Side',
    label: 'Side Profile',
    subtitle: 'Full body · Right profile',
    imageSrc: '/character/side.jpg',
    alt: 'Lucia Caminos full-body right side profile view in GTA key-art style',
    objectPosition: '50% 48%',
    isTurnaround: true,
  },
  {
    id: 'back',
    indexLabel: '03',
    shortLabel: 'Back',
    label: 'Back View',
    subtitle: 'Full body · Rear elevation',
    imageSrc: '/character/back.jpg',
    alt: 'Lucia Caminos full-body back view in GTA key-art style',
    objectPosition: '50% 48%',
    isTurnaround: true,
  },
  {
    id: 'portrait',
    indexLabel: '04',
    shortLabel: 'Portrait',
    label: 'Close-Up Portrait',
    subtitle: 'Face, hair & jewelry study',
    imageSrc: '/character/portrait.jpg',
    alt: 'Lucia Caminos close-up portrait in GTA key-art style',
    objectPosition: '50% 38%',
    isTurnaround: false,
  },
];

export const TURNAROUND_ORDER: CharacterViewId[] = ['front', 'side', 'back'];

export const REFERENCE_SHEETS = [
  {
    id: 'sheet',
    label: 'All-Angles Sheet',
    src: '/character/reference-sheet.webp',
    alt: 'Original uploaded all-angles character model reference sheet',
  },
  {
    id: 'fullbody',
    label: 'Full-Body Hero',
    src: '/character/reference-fullbody.webp',
    alt: 'Original uploaded full-body hero reference illustration',
  },
] as const;
