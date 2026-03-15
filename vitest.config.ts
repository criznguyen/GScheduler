import { defineConfig } from 'vitest/config';

export default defineConfig({
  test: {
    globals: true,
    environment: 'node',
    include: ['src/**/*.test.ts', 'worker/**/*.test.ts'],
    coverage: {
      provider: 'v8',
      reporter: ['text', 'json', 'lcov'],
      include: ['src/**/*.ts', 'worker/**/*.ts'],
      exclude: ['**/*.test.ts', '**/dist/**', 'src/server.ts'],
    },
  },
  resolve: {
    extensions: ['.ts'],
  },
});
