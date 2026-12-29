import { ShirtColor } from '../types/shirt';

export type ShirtColorMeta = {
  value: ShirtColor;
  label: string;
  hex: string;
};

export const SHIRT_COLORS: ShirtColorMeta[] = [
  { value: 'white', label: 'Pure White', hex: '#FFFFFF' },
  { value: 'black', label: 'Jet Black', hex: '#121316' },
  { value: 'navy', label: 'Navy Blue', hex: '#14284E' },
  { value: 'red', label: 'Bright Red', hex: '#D51F2B' },
  { value: 'pastel_blue', label: 'Pastel Blue', hex: '#A6C8E4' },
  { value: 'forest_green', label: 'Forest Green', hex: '#174C35' },
  { value: 'yellow', label: 'Yellow', hex: '#F2C21C' },
  { value: 'light_grey', label: 'Light Grey', hex: '#BFC3C7' },
];

export const colorMeta = (color: ShirtColor): ShirtColorMeta =>
  SHIRT_COLORS.find((c) => c.value === color) ?? SHIRT_COLORS[0];

export const colorLabel = (color: ShirtColor): string => colorMeta(color).label;

// Kaos gelap/pekat: desain tidak di-multiply, tapi diberi lapisan kilau kain (screen).
export const isDarkShirt = (color: ShirtColor): boolean =>
  color === 'black' || color === 'navy' || color === 'forest_green' || color === 'red';
