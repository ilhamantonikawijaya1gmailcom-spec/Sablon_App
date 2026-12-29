export type Size = 'S' | 'M' | 'L' | 'XL' | 'OVERSIZE';
export type ShirtType = 'regular' | 'oversize';
export type ShirtColor =
  | 'white'
  | 'black'
  | 'navy'
  | 'red'
  | 'pastel_blue'
  | 'forest_green'
  | 'yellow'
  | 'light_grey';
export type DesignSide = 'front' | 'back';
export type PrintArea = { x: number; y: number; width: number; height: number };
export type ShirtTemplate = {
  id: string;
  name: string;
  type: ShirtType;
  color: ShirtColor;
  image: any | null; // require('../assets/...') ; null = placeholder gambar
  backImage: any | null; // render sisi belakang kaos
  availableSizes: Size[];
  printArea: PrintArea;
};
export type DesignSize = { w: number; h: number };
// Data desain untuk satu sisi kaos (dipakai di draft saat user mendesain depan dan/atau belakang).
export type SideDesign = {
  designUri: string | null;
  designSize: DesignSize | null;
  position: { x: number; y: number };
  scale: number;
};
