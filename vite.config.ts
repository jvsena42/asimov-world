/// <reference types="vitest/config" />
import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig({
  plugins: [react()],
  // Relative base so the static build works from any path (e.g. GitHub Pages).
  base: './',
  build: {
    // three.js + drei make one large vendor chunk; revisit with code splitting in M7.
    chunkSizeWarningLimit: 1800,
  },
  test: {
    environment: 'node',
  },
});
