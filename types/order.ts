import { OrderShirtColor, ShirtType, Size } from './shirt';
export type OrderStatus = 'received' | 'design_checked' | 'printing' | 'completed';
export const STATUS_FLOW: OrderStatus[] = ['received', 'design_checked', 'printing', 'completed'];
export const STATUS_LABEL: Record<OrderStatus, string> = {
  received: 'Pesanan Diterima',
  design_checked: 'Design Dicek',
  printing: 'Proses Sablon',
  completed: 'Selesai',
};

// Data mockup yang disimpan bersama pesanan.
// - Pesanan lama (mode undefined): x,y = fraksi print area, templateId = 'black-regular' dll.
// - Pesanan Studio Sablon (mode 'studio'): x,y,rot,opacity,base dalam kanvas 800 × 800.
export type MockupData = {
  templateId: string;
  x: number;
  y: number;
  scale: number;
  designWidth: number;
  designHeight: number;
  mode?: 'studio';
  colorName?: string;
  designId?: string;
  designName?: string;
  inkMode?: string;
  inkLabel?: string;
  inkBlend?: string;
  rot?: number;
  opacity?: number;
  base?: number;
  filename?: string;
};

export type Order = {
  id: string;
  customerName: string;
  phone: string;
  address: string;
  // Titik lokasi pengiriman yang dipilih pelanggan di peta OpenStreetMap (opsional untuk data lama).
  latitude?: number | null;
  longitude?: number | null;
  notes: string;
  shirtModel: string;
  shirtColor: OrderShirtColor;
  shirtType: ShirtType;
  size: Size;
  quantity: number;
  // Pratinjau gambar pesanan (pesanan lama: gambar desain; pesanan studio: PNG/JPG mockup 800 × 800).
  designImage: string;
  mockupUri?: string | null;
  mockupData: MockupData;
  status: OrderStatus;
  createdAt: string;
  // Kepemilikan pesanan untuk kontrol akses: pelanggan hanya melihat pesanannya sendiri,
  // admin melihat semua pesanan. Pesanan lama (sebelum RBAC) tidak punya userId.
  userId?: string;
  userEmail?: string;
};
