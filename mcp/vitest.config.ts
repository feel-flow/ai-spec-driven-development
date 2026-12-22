import { defineConfig } from 'vitest/config';

// 1 テストの上限（ms）。根拠はルートの vitest.config.ts を参照。変えるときは両方を直す（Issue #655）。
const TEST_TIMEOUT_MS = 120_000;

export default defineConfig({
  test: {
    include: ['tests/**/*.test.ts'],
    testTimeout: TEST_TIMEOUT_MS,
  },
});
