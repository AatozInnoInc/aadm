import { defineConfig } from 'vite';

// Entry points and MV3 manifest wiring are configured in Gate 4.
export default defineConfig({
  build: {
    outDir: 'dist',
    emptyOutDir: true,
    target: 'chrome120',
  },
});
