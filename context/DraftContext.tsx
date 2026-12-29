import React, { createContext, useContext, useState } from 'react';
import { InkBlend, InkMode } from '../types/studio';
import { ShirtColor, ShirtType, Size } from '../types/shirt';

// Hasil Studio Sablon yang dibawa ke halaman konfirmasi pesanan.
export type DraftDesign = {
  id: string;
  kind: 'preset' | 'custom';
  name: string;
  inkMode: InkMode;
  inkLabel: string;
  inkBlend: InkBlend;
  // Koordinat kanvas 800 × 800 (lihat StudioState).
  x: number;
  y: number;
  scale: number;
  rot: number;
  opacity: number;
  base: number;
  width: number;
  height: number;
  filename: string;
};

export type Draft = {
  type: ShirtType | null;
  color: ShirtColor | null;
  size: Size | null;
  design: DraftDesign | null;
  // Pratinjau 800 × 800 (JPG) hasil ekspor Studio Sablon; disimpan bersama pesanan.
  previewUri: string | null;
};

export const emptyDraft: Draft = {
  type: null, color: null, size: null, design: null, previewUri: null,
};

const Ctx = createContext<{ draft: Draft; update: (p: Partial<Draft>) => void; reset: () => void }>(null as any);

export const DraftProvider = ({ children }: { children: React.ReactNode }) => {
  const [draft, setDraft] = useState<Draft>(emptyDraft);
  return (
    <Ctx.Provider value={{ draft, update: (p) => setDraft((d) => ({ ...d, ...p })), reset: () => setDraft(emptyDraft) }}>
      {children}
    </Ctx.Provider>
  );
};
export const useDraft = () => useContext(Ctx);
