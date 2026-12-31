export type TopId =
  | 'base'
  | 'charcoal-tank'
  | 'white-baby-tee'
  | 'olive-zip-hoodie'
  | 'black-moto-jacket';

export interface GarmentPlate {
  id: TopId;
  name: string;
  shortLabel: string;
  category: 'Base Layer' | 'Tops';
  material: string;
  fit: string;
  description: string;
  imageSrc: string;
  swatchHex: string;
  bgHex: string;
  /** Fine-tuned percentage offset to lock Lucia's head and stance across swaps */
  offsetXPercent: number;
  offsetYPercent: number;
  isBase?: boolean;
}

export const BASE_MODEL: GarmentPlate = {
  id: 'base',
  name: 'Default Base',
  shortLabel: 'Base',
  category: 'Base Layer',
  material: 'Matte black cotton',
  fit: 'Fitted base layer',
  description:
    'Default Lucia model in opaque black sports bra and matching briefs. Select any top below to dress her.',
  imageSrc: '/character/tops/base-default.jpg',
  swatchHex: '#1F1F22',
  bgHex: '#F0EBE1',
  offsetXPercent: 0,
  offsetYPercent: 0,
  isBase: true,
};

export const TOPS_CATALOG: GarmentPlate[] = [
  {
    id: 'charcoal-tank',
    name: 'Charcoal Ribbed Tank',
    shortLabel: 'Tank',
    category: 'Tops',
    material: 'Ribbed cotton',
    fit: 'Slim cropped',
    description:
      'Fitted dark charcoal-grey ribbed tank top with thin shoulder straps over the default base.',
    imageSrc: '/character/tops/charcoal-tank.jpg',
    swatchHex: '#3A3A3F',
    bgHex: '#F0EDE5',
    offsetXPercent: 0.89,
    offsetYPercent: -0.42,
  },
  {
    id: 'white-baby-tee',
    name: 'White Baby Tee',
    shortLabel: 'Baby Tee',
    category: 'Tops',
    material: 'Heavyweight cotton',
    fit: 'Fitted cropped',
    description:
      'Crisp optic-white crew-neck baby tee with short cap sleeves and clean hem stitching.',
    imageSrc: '/character/tops/white-baby-tee.jpg',
    swatchHex: '#F4F4F1',
    bgHex: '#EFEFE9',
    offsetXPercent: 0.78,
    offsetYPercent: -0.42,
  },
  {
    id: 'olive-zip-hoodie',
    name: 'Olive Zip Hoodie',
    shortLabel: 'Hoodie',
    category: 'Tops',
    material: 'Washed fleece',
    fit: 'Relaxed cropped',
    description:
      'Muted olive cropped zip-up hoodie worn half-zipped with ribbed cuffs and silver hardware.',
    imageSrc: '/character/tops/olive-zip-hoodie.jpg',
    swatchHex: '#6E745C',
    bgHex: '#F3EBE1',
    offsetXPercent: 0.22,
    offsetYPercent: -0.17,
  },
  {
    id: 'black-moto-jacket',
    name: 'Black Moto Jacket',
    shortLabel: 'Moto',
    category: 'Tops',
    material: 'Matte leather',
    fit: 'Structured cropped',
    description:
      'Open cropped leather moto jacket with quilted shoulder panels and brushed silver zippers.',
    imageSrc: '/character/tops/black-moto-jacket.jpg',
    swatchHex: '#1D1E22',
    bgHex: '#EDEDE8',
    offsetXPercent: 0.67,
    offsetYPercent: -0.17,
  },
];

export const ALL_PLATES: GarmentPlate[] = [BASE_MODEL, ...TOPS_CATALOG];

export function getPlateById(id: TopId): GarmentPlate {
  return ALL_PLATES.find((item) => item.id === id) ?? BASE_MODEL;
}
