import { defineConfig } from "vitest/config";

// 1 テストの上限（ms）。固まって終わらないテストを見つけるための値で、速さの検査には使わない（Issue #655）。
// bash・git・node を起動するテストは環境と負荷で大きく延びる。実測の最大は次のとおりで、37.4 秒の約 3 倍まで待つ。
// - Windows（MSYS bash）の全体実行: 6.5 秒（Issue #577）
// - macOS で複数の作業が並行し、負荷平均が 108 のとき: 37.4 秒（Issue #655）
// mcp/vitest.config.ts にも同じ値がある。変えるときは両方を直す。
const TEST_TIMEOUT_MS = 120_000;

export default defineConfig({
  test: {
    environment: "node",
    include: ["docs-template/scripts/ace/**/*.test.ts", "scripts/**/*.test.ts"],
    testTimeout: TEST_TIMEOUT_MS,
  },
});
