import { DesignSide, ShirtColor, ShirtType, Size } from './shirt';
export type OrderStatus = 'received' | 'design_checked' | 'printing' | 'completed';
export const STATUS_FLOW: OrderStatus[] = ['received', 'design_checked', 'printing', 'completed'];
export const STATUS_LABEL: Record<OrderStatus, string> = {
  received: 'Pesanan Diterima',
  design_checked: 'Design Dicek',
  printing: 'Proses Sablon',
  completed: 'Selesai',
};
// Data desain + posisi mockup untuk satu sisi kaos pada pesanan.
export type OrderSideDesign = {
  designImage: string;
  x: number; y: number; scale: number; designWidth: number; designHeight: number;
};
export type Order = {
  id: string;
  customerName: string;
  phone: string;
  address: string;
  notes: string;
  shirtModel: string;
  shirtColor: ShirtColor;
  shirtType: ShirtType;
  size: Size;
  quantity: number;
  designImage: string; // sisi utama (depan jika ada, kalau tidak belakang) — dipertahankan untuk kompatibilitas
  // x,y = offset desain dari tengah print area (fraksi 0-1 dari lebar/tinggi print area)
  mockupData: { templateId: string; x: number; y: number; scale: number; designWidth: number; designHeight: number };
  designSide?: DesignSide; // sisi utama pesanan (pesanan lama belum punya field ini)
  designs?: Partial<Record<DesignSide, OrderSideDesign>>; // desain per sisi: depan, belakang, atau keduanya
  latitude?: number | null; // titik lokasi pengiriman dari peta (opsional)
  longitude?: number | null;
  status: OrderStatus;
  createdAt: string;
};
