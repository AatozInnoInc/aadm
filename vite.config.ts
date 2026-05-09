import { defineConfig } from 'vite';

// TODO (Gate 5+): content.js must be a self-contained IIFE — no dynamic chunk
// imports — because content scripts cannot load relative extension URLs at
// runtime. Revisit rollupOptions.output when the content script gains real
// imports from the domain layer.
export default defineConfig({
  build: {
    outDir: 'dist',
    emptyOutDir: true,
    target: 'chrome120',
    rollupOptions: {
      input: {
        background: 'src/background/index.ts',
        content: 'src/content/index.ts',
        popup: 'src/popup/index.ts',
      },
      output: {
        entryFileNames: '[name].js',
        chunkFileNames: 'chunks/[name]-[hash].js',
        assetFileNames: 'assets/[name].[ext]',
      },
    },
  },
});
