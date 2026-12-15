import { defineConfig } from 'vitest/config';

/** Used only by `npm run verify:baseline`, which rewrites the verification baseline and report. */
export default defineConfig({
  test: {
    include: ['src/verification/**/*.baseline.ts'],
  },
});
