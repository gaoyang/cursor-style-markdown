import { defineConfig } from 'vitest/config';

export default defineConfig({
  test: {
    include: ['test/**/*.test.ts'],
    coverage: {
      provider: 'v8',
      include: ['src/shared/**', 'src/webview/renderer.ts', 'src/webview/sanitize.ts', 'src/webview/resources.ts'],
    },
  },
});
