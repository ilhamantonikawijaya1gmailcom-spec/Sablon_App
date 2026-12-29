import React, { createContext, useContext, useState } from 'react';
import { DesignSide, ShirtColor, ShirtType, SideDesign, Size } from '../types/shirt';

export type Draft = {
  type: ShirtType | null; color: ShirtColor | null; size: Size | null;
  activeSide: DesignSide; // sisi yang sedang dilihat / diedit (DEPAN atau BELAKANG)
  designs: Record<DesignSide, SideDesign>; // desain per sisi — boleh hanya salah satu atau keduanya
};
export const emptySideDesign: SideDesign = {
  designUri: null, designSize: null, position: { x: 0, y: 0 }, scale: 1,
};
export const emptyDraft: Draft = {
  type: null, color: null, size: null, activeSide: 'front',
  designs: { front: { ...emptySideDesign }, back: { ...emptySideDesign } },
};
const Ctx = createContext<{
  draft: Draft;
  update: (p: Partial<Draft>) => void;
  updateSide: (side: DesignSide, p: Partial<SideDesign>) => void;
  reset: () => void;
}>(null as any);

export const DraftProvider = ({ children }: { children: React.ReactNode }) => {
  const [draft, setDraft] = useState<Draft>(emptyDraft);
  return (
    <Ctx.Provider
      value={{
        draft,
        update: (p) => setDraft((d) => ({ ...d, ...p })),
        updateSide: (side, p) =>
          setDraft((d) => ({
            ...d,
            designs: {
              front: d.designs?.front ?? emptySideDesign,
              back: d.designs?.back ?? emptySideDesign,
              [side]: { ...(d.designs?.[side] ?? emptySideDesign), ...p },
            },
          })),
        reset: () => setDraft(emptyDraft),
      }}
    >
      {children}
    </Ctx.Provider>
  );
};
export const useDraft = () => useContext(Ctx);
