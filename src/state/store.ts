import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import { DEFAULT_PRESET } from '../scene/cameraPresets';

interface AtlasState {
  /** Active camera preset; `null` once the user moves the camera freely. */
  presetId: string | null;
  /** Bumped on every preset request so re-selecting the same preset flies back. */
  presetNonce: number;
  selectedId: string | null;
  hoveredId: string | null;
  /** Bloom, grain and scanlines. */
  effects: boolean;

  goToPreset(id: string): void;
  clearPreset(): void;
  select(id: string | null): void;
  hover(id: string | null): void;
  setEffects(on: boolean): void;
}

export const useAtlas = create<AtlasState>()(
  persist(
    (set) => ({
      presetId: DEFAULT_PRESET,
      presetNonce: 0,
      selectedId: null,
      hoveredId: null,
      effects: true,

      goToPreset: (id) => set((s) => ({ presetId: id, presetNonce: s.presetNonce + 1 })),
      clearPreset: () => set({ presetId: null }),
      select: (id) => set({ selectedId: id }),
      hover: (id) => set({ hoveredId: id }),
      setEffects: (on) => set({ effects: on }),
    }),
    {
      name: 'asimov-world:settings',
      // Only user preferences survive a reload.
      partialize: (s) => ({ effects: s.effects }),
    },
  ),
);
