import { ShirtColor, ShirtTemplate, Size } from '../types/shirt';
import { SHIRT_COLORS } from './shirtColors';

// Koordinat area cetak mengikuti hasil render kaos (rasio container 1 : 1.15).
const regularArea = { x: 0.32, y: 0.26, width: 0.36, height: 0.36 };
const oversizeArea = { x: 0.3, y: 0.255, width: 0.4, height: 0.4 };

const REGULAR_SIZES: Size[] = ['S', 'M', 'L', 'XL'];
const OVERSIZE_SIZES: Size[] = ['M', 'L', 'XL', 'OVERSIZE'];

const shirtImages: Record<ShirtColor, any> = {
  white: require('../assets/shirts/pure-white.jpg'),
  black: require('../assets/shirts/jet-black.jpg'),
  navy: require('../assets/shirts/navy-blue.jpg'),
  red: require('../assets/shirts/bright-red.jpg'),
  pastel_blue: require('../assets/shirts/pastel-blue.jpg'),
  forest_green: require('../assets/shirts/forest-green.jpg'),
  yellow: require('../assets/shirts/yellow.jpg'),
  light_grey: require('../assets/shirts/light-grey.jpg'),
};

const shirtBackImages: Record<ShirtColor, any> = {
  white: require('../assets/shirts/pure-white-back.jpg'),
  black: require('../assets/shirts/jet-black-back.jpg'),
  navy: require('../assets/shirts/navy-blue-back.jpg'),
  red: require('../assets/shirts/bright-red-back.jpg'),
  pastel_blue: require('../assets/shirts/pastel-blue-back.jpg'),
  forest_green: require('../assets/shirts/forest-green-back.jpg'),
  yellow: require('../assets/shirts/yellow-back.jpg'),
  light_grey: require('../assets/shirts/light-grey-back.jpg'),
};

export const shirtTemplates: ShirtTemplate[] = SHIRT_COLORS.flatMap(({ value, label }) => [
  {
    id: `${value}-regular`,
    name: `${label} Regular T-Shirt`,
    type: 'regular',
    color: value,
    image: shirtImages[value],
    backImage: shirtBackImages[value],
    availableSizes: REGULAR_SIZES,
    printArea: regularArea,
  },
  {
    id: `${value}-oversize`,
    name: `${label} Oversize T-Shirt`,
    type: 'oversize',
    color: value,
    image: shirtImages[value],
    backImage: shirtBackImages[value],
    availableSizes: OVERSIZE_SIZES,
    printArea: oversizeArea,
  },
]);

export const getTemplate = (id: string) => shirtTemplates.find((t) => t.id === id);
export const findTemplate = (type?: string | null, color?: string | null) =>
  shirtTemplates.find((t) => t.type === type && t.color === color);
