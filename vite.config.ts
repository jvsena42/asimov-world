/// <reference types="vitest/config" />
import { defineConfig, runnerImport, type Plugin } from 'vite';
import react from '@vitejs/plugin-react';
import type * as AtlasModule from './src/model/atlas';
import type * as LlmsModule from './src/seo/llmsFull';

/** The site's address, for links in the files written for search engines and LLMs. */
const SITE_URL = 'https://galacticatlas.space/';

/**
 * Writes /llms-full.txt from the atlas data, so it always matches what the map shows. The app
 * modules are loaded through Vite's module runner, not imported by this config.
 */
function llmsFull(): Plugin {
  return {
    name: 'llms-full',
    apply: 'build',
    async generateBundle() {
      const [{ module: model }, { module: seo }] = await Promise.all([
        runnerImport<typeof AtlasModule>('./src/model/atlas.ts'),
        runnerImport<typeof LlmsModule>('./src/seo/llmsFull.ts'),
      ]);
      const source = seo.buildLlmsFull(model.atlas, SITE_URL);
      this.emitFile({ type: 'asset', fileName: 'llms-full.txt', source });
    },
  };
}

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
  plugins: [noXrEmulator(), react(), llmsFull()],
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
