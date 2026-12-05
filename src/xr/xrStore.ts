import { createXRStore } from '@react-three/xr';

/** WebXR session state (v2 preview, docs/DESIGN.md §9). No emulator: real headsets only. */
export const xrStore = createXRStore({ emulate: false, hand: false });
