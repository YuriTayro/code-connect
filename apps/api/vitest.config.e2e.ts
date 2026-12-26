import { defineConfig } from 'vitest/config';
import { TEST_DATABASE_URL } from './test/database.js';

export default defineConfig({
  resolve: { tsconfigPaths: true },
  test: {
    globals: true,
    root: './',
    include: ['**/*.e2e-spec.ts'],
    env: {
      JWT_SECRET: 'e2e-secret-with-at-least-32-bytes-0123456789',
      DATABASE_URL: TEST_DATABASE_URL,
    },
    globalSetup: ['./test/global-setup.ts'],
    // The test files share one database.
    fileParallelism: false,
  },
});
