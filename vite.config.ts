import { defineConfig } from 'vitest/config';

export default defineConfig({
  base: './',
  test: { testTimeout: 40000 },
  build: { target: 'es2022', assetsInlineLimit: 0, chunkSizeWarningLimit: 900 },
});
