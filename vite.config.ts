/// <reference types="vitest/config" />
import { defineConfig, type Plugin } from 'vite';
import react from '@vitejs/plugin-react';

/**
 * @react-three/xr can load a desktop headset emulator with several megabytes of room
 * scans. We never enable it (see src/xr/xrStore.ts), so replace it with a stub instead of
 * shipping it to GitHub Pages.
 */
function noXrEmulator(): Plugin {
  const id = '\0xr-emulate-stub';
  return {
    name: 'no-xr-emulator',
    enforce: 'pre',
    resolveId(source, importer) {
      if (source === './emulate.js' && importer?.includes('@pmndrs/xr')) return id;
      return null;
    },
    load(source) {
      return source === id ? 'export function emulate() {}' : null;
    },
  };
}

export default defineConfig({
  plugins: [noXrEmulator(), react()],
  // Relative base so the static build works from any path (e.g. GitHub Pages).
  base: './',
  build: {
    // The 3D scene chunk (three.js, drei, WebXR) is loaded lazily; it is the only large one.
    chunkSizeWarningLimit: 1400,
  },
  test: {
    environment: 'node',
  },
});
