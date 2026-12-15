import { defineConfig } from 'vite';

// Builds the live preview as one self-contained script for DevTools or a
// bookmarklet. Kept apart from the extension build in vite.config.ts.
export default defineConfig({
  publicDir: false,
  build: {
    outDir: 'dist-preview',
    emptyOutDir: true,
    target: 'chrome120',
    lib: {
      entry: 'src/preview/index.ts',
      formats: ['iife'],
      name: 'AadmPreview',
      fileName: () => 'aadm-preview.js',
    },
  },
});
