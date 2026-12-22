import { describe, it, expect, beforeAll, afterAll } from "vitest";
import { spawnSync } from "node:child_process";
import { mkdtempSync, writeFileSync, chmodSync, rmSync, mkdirSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { gitFixtureEnv } from "./git-fixture-env";
// Issue #572: bash / sh / git の在処と子の PATH は shell-tools.ts で決める（Windows では Git for Windows の絶対パス）
import { childPath, shellPath, TOOLS, withChildPath } from "./shell-tools";

// 自前レビュー基盤（claude/copilot/gemini/cursor-review.sh + review-common.sh）の
// 決定論的 smoke test（Issue #452）。
// PR #449 で multi-agent.sh の長期潜伏バグが発覚した教訓（ACE-449-1）に基づき、
// レビューインフラ自体の分岐を実 CLI なしで回帰テストする。
//
// 検証する分岐:
// - SKIP_<X>_REVIEW=1 → exit 0（スキップ）
// - SKIP と REQUIRE の同時指定 → exit 2（設定エラー）
// - CLI 不在（soft skip）→ exit 0 / REQUIRE=1 なら exit 2
// - スタブ CLI + 実 diff → Verdict PASS で exit 0 / FAIL で exit 1
// - レビュアーの出力 → PASS / FAIL / ERROR の読み取り（parse_verdict。Issue #646）
// - 変更なし → exit 0（Nothing to review）

const REPO_ROOT = resolve(__dirname, "..");
/** 子プロセス 1 回あたりの上限（ミリ秒） */
const CHILD_TIMEOUT_MS = 60_000;

interface ReviewScript {
  script: string;
  cli: string;
  envPrefix: string;
}

const SCRIPTS: ReviewScript[] = [
  { script: "claude-review.sh", cli: "claude", envPrefix: "CLAUDE" },
  { script: "copilot-review.sh", cli: "copilot", envPrefix: "COPILOT" },
  { script: "gemini-review.sh", cli: "gemini", envPrefix: "GEMINI" },
  { script: "cursor-review.sh", cli: "cursor-agent", envPrefix: "CURSOR" },
];

let passStubDir: string | undefined;
let failStubDir: string | undefined;
let fixtureRepo: string | undefined;
let cleanRepo: string | undefined;

function makeStubDir(verdict: "PASS" | "FAIL"): string {
  const dir = mkdtempSync(join(tmpdir(), `review-stub-${verdict.toLowerCase()}-`));
  for (const { cli } of SCRIPTS) {
    const stub = join(dir, cli);
    // stdin（diff）のバイト数を検証してから verdict を出す偽 CLI。
    // diff の受け渡しが壊れている（空 stdin）のに PASS するサイレント成功を防ぐ。
    writeFileSync(
      stub,
      [
        "#!/bin/sh",
        'bytes=$(cat | wc -c)',
        'if [ "$bytes" -eq 0 ]; then',
        '  echo "stub: no diff received on stdin" >&2',
        "  exit 1",
        "fi",
        `echo "Verdict: ${verdict}"`,
        "",
      ].join("\n"),
    );
    chmodSync(stub, 0o755);
  }
  // cursor-review.sh は timeout コマンド必須（ハング対策）なので、
  // 第1引数（秒数）を捨てて残りを実行するだけの偽 timeout も用意する
  const timeoutStub = join(dir, "timeout");
  writeFileSync(timeoutStub, `#!/bin/sh\nshift\nexec "$@"\n`);
  chmodSync(timeoutStub, 0o755);
  return dir;
}

/**
 * フィクスチャ用の git 環境。継承 GIT_* を捨て、identity は専用 config と
 * AUTHOR/COMMITTER env に閉じる（Issue #529）。local user.name は書かない。
 */
function sanitizedGitEnv(): Record<string, string> {
  return gitFixtureEnv();
}

function initGitRepo(dir: string): (...args: string[]) => void {
  const git = (...args: string[]) => {
    const r = spawnSync(TOOLS.git, args, {
      cwd: dir,
      encoding: "utf8",
      env: sanitizedGitEnv(),
    });
    // 起動できなかったときは stderr が空なので、起動エラー（r.error）を優先して出す
    if (r.status !== 0) throw new Error(`git ${args.join(" ")} failed: ${r.error?.message ?? r.stderr}`);
  };
  git("init", "-b", "develop");
  writeFileSync(join(dir, "base.txt"), "base\n");
  git("add", ".");
  git("commit", "-m", "init");
  return git;
}

/** develop ブランチ + 差分ありの feature ブランチを持つ使い捨て git リポジトリ */
function makeFixtureRepo(): string {
  const dir = mkdtempSync(join(tmpdir(), "review-fixture-"));
  const git = initGitRepo(dir);
  git("checkout", "-b", "feature/test");
  mkdirSync(join(dir, "src"), { recursive: true });
  writeFileSync(join(dir, "src", "change.ts"), "export const x = 1;\n");
  git("add", ".");
  git("commit", "-m", "feat: change");
  return dir;
}

/** develop のみ（差分なし）の使い捨て git リポジトリ — 「変更なし」テスト専用（共有状態を持たない） */
function makeCleanRepo(): string {
  const dir = mkdtempSync(join(tmpdir(), "review-clean-"));
  initGitRepo(dir);
  return dir;
}

function runReview(
  script: string,
  args: string[],
  opts: { cwd?: string; stubDirs?: string[]; env?: Record<string, string> } = {},
) {
  const result = spawnSync(TOOLS.bash, [shellPath(join(REPO_ROOT, "scripts", script)), ...args], {
    cwd: opts.cwd ?? REPO_ROOT,
    encoding: "utf8",
    timeout: CHILD_TIMEOUT_MS,
    env: {
      HOME: process.env.HOME,
      // TMPDIR を落とすと macOS の git が confstr 警告を stderr に出し、
      // review-common.sh の `git diff ... 2>&1` に混入して誤判定するため引き継ぐ
      TMPDIR: process.env.TMPDIR,
      // 子の PATH は childPath()（git 等の基本コマンドだけを含む最小 PATH。実 CLI を確実に見えなくする）
      PATH: childPath(...(opts.stubDirs ?? [])),
      // Claude Code セッション検出による early-skip を無効化（明示テスト以外）
      CLAUDECODE: "",
      ...opts.env,
    },
  });
  return { ...result, output: `${result.stdout}\n${result.stderr}` };
}

beforeAll(() => {
  passStubDir = makeStubDir("PASS");
  failStubDir = makeStubDir("FAIL");
  fixtureRepo = makeFixtureRepo();
  cleanRepo = makeCleanRepo();
});

afterAll(() => {
  for (const dir of [passStubDir, failStubDir, fixtureRepo, cleanRepo]) {
    if (dir) {
      rmSync(dir, { recursive: true, force: true });
    }
  }
});

describe.each(SCRIPTS)("$script の環境変数ガード", ({ script, envPrefix }) => {
  it(`SKIP_${envPrefix}_REVIEW=1 で exit 0（スキップ）`, () => {
    const r = runReview(script, [], { env: { [`SKIP_${envPrefix}_REVIEW`]: "1" } });
    expect(r.status).toBe(0);
    expect(r.output).toMatch(/Skipping/i);
  });

  it("SKIP と REQUIRE の同時指定は exit 2（設定エラー）", () => {
    const r = runReview(script, [], {
      env: {
        [`SKIP_${envPrefix}_REVIEW`]: "1",
        [`REQUIRE_${envPrefix}_REVIEW`]: "1",
      },
    });
    expect(r.status).toBe(2);
    expect(r.output).toMatch(/cannot both be set/i);
  });

  it("CLI 不在時は soft skip（exit 0）", () => {
    const r = runReview(script, []);
    expect(r.status).toBe(0);
    expect(r.output).toMatch(/not found, skipping/i);
  });

  it(`CLI 不在 + REQUIRE_${envPrefix}_REVIEW=1 は exit 2`, () => {
    const r = runReview(script, [], { env: { [`REQUIRE_${envPrefix}_REVIEW`]: "1" } });
    expect(r.status).toBe(2);
    expect(r.output).toMatch(/not found/i);
  });
});

describe("claude-review.sh の Claude Code セッション検出", () => {
  it("CLAUDECODE 設定時は CLI review を skip（exit 0）", () => {
    const r = runReview("claude-review.sh", [], { env: { CLAUDECODE: "1" } });
    expect(r.status).toBe(0);
    expect(r.output).toMatch(/Claude Code session detected/i);
  });
});

describe.each(SCRIPTS)("$script のレビュー実行（スタブ CLI）", ({ script, cli }) => {
  it("Verdict: PASS ×5 で Overall APPROVED（exit 0）", () => {
    const r = runReview(script, ["--branch"], {
      cwd: fixtureRepo,
      stubDirs: [passStubDir as string],
      env: { REVIEW_BASE_BRANCH: "develop" },
    });
    expect(r.status).toBe(0);
    expect(r.output).toContain("Overall: APPROVED");
  });

  it("Verdict: FAIL で Overall REJECTED（exit 1）", () => {
    const r = runReview(script, ["--branch"], {
      cwd: fixtureRepo,
      stubDirs: [failStubDir as string],
      env: { REVIEW_BASE_BRANCH: "develop" },
    });
    expect(r.status).toBe(1);
    expect(r.output).toContain("Overall: REJECTED");
  });

  it(`変更なし（差分ゼロの専用リポジトリ）では ${cli} を呼ばず exit 0`, () => {
    const r = runReview(script, ["--branch"], {
      cwd: cleanRepo,
      stubDirs: [passStubDir as string],
      env: { REVIEW_BASE_BRANCH: "develop" },
    });
    expect(r.status).toBe(0);
    expect(r.output).toMatch(/No changes found/i);
  });
});

// review-common.sh のフェイルセーフ分岐は全スクリプト共通なので代表1本（claude）で検証する
describe("review-common.sh のフェイルセーフ（代表: claude-review.sh）", () => {
  function makeBrokenStubDir(body: string): string {
    const dir = mkdtempSync(join(tmpdir(), "review-stub-broken-"));
    writeFileSync(join(dir, "claude"), `#!/bin/sh\n${body}\n`);
    chmodSync(join(dir, "claude"), 0o755);
    const timeoutStub = join(dir, "timeout");
    writeFileSync(timeoutStub, `#!/bin/sh\nshift\nexec "$@"\n`);
    chmodSync(timeoutStub, 0o755);
    return dir;
  }

  it("Verdict 行のない出力は ERROR 扱いで REJECTED（exit 1）— 誤 APPROVED を出さない", () => {
    const dir = makeBrokenStubDir('cat >/dev/null\necho "I could not review this."');
    try {
      const r = runReview("claude-review.sh", ["--branch"], {
        cwd: fixtureRepo,
        stubDirs: [dir],
        env: { REVIEW_BASE_BRANCH: "develop" },
      });
      expect(r.status).toBe(1);
      expect(r.output).toContain("Overall: REJECTED");
      expect(r.output).toMatch(/ERROR/);
    } finally {
      rmSync(dir, { recursive: true, force: true });
    }
  });

  // Issue #646: 不合格の出力が、スクリプト全体を通しても合格にならないこと（読み取りの詳細は parse_verdict の表で見る）
  it.each([
    ["出力例の見出しを写した出力", ["### Verdict: PASS or FAIL", "FAIL"], "? ERROR"],
    ["説明に PASS の語がある FAIL", ["### Verdict: FAIL (cannot PASS)"], "✗ FAIL"],
  ])("%s は REJECTED（exit 1）", (_name, lines, shown) => {
    const dir = makeBrokenStubDir(["cat >/dev/null", ...lines.map((line) => `echo "${line}"`)].join("\n"));
    try {
      const r = runReview("claude-review.sh", ["--branch"], {
        cwd: fixtureRepo,
        stubDirs: [dir],
        env: { REVIEW_BASE_BRANCH: "develop" },
      });
      expect(r.status).toBe(1);
      expect(r.output).toContain(shown);
      expect(r.output).not.toContain("✓ PASS");
      expect(r.output).toContain("Overall: REJECTED");
    } finally {
      rmSync(dir, { recursive: true, force: true });
    }
  });

  it("CLI が非ゼロ終了したら ERROR 扱いで REJECTED（exit 1）", () => {
    const dir = makeBrokenStubDir("cat >/dev/null\nexit 3");
    try {
      const r = runReview("claude-review.sh", ["--branch"], {
        cwd: fixtureRepo,
        stubDirs: [dir],
        env: { REVIEW_BASE_BRANCH: "develop" },
      });
      expect(r.status).toBe(1);
      expect(r.output).toContain("Overall: REJECTED");
    } finally {
      rmSync(dir, { recursive: true, force: true });
    }
  });

  it("timeout（exit 124）は TIMEOUT 扱いで REJECTED（exit 1）", () => {
    const dir = makeBrokenStubDir("cat >/dev/null\nexit 124");
    try {
      const r = runReview("claude-review.sh", ["--branch"], {
        cwd: fixtureRepo,
        stubDirs: [dir],
        env: { REVIEW_BASE_BRANCH: "develop" },
      });
      expect(r.status).toBe(1);
      expect(r.output).toContain("TIMEOUT");
      expect(r.output).toContain("Overall: REJECTED");
    } finally {
      rmSync(dir, { recursive: true, force: true });
    }
  });

  it("--staged: ステージ済み変更をレビューして APPROVED（pre-commit の本番経路）", () => {
    const dir = mkdtempSync(join(tmpdir(), "review-staged-"));
    try {
      const git = initGitRepo(dir);
      writeFileSync(join(dir, "staged.ts"), "export const staged = true;\n");
      git("add", "staged.ts");
      const r = runReview("claude-review.sh", ["--staged"], {
        cwd: dir,
        stubDirs: [passStubDir as string],
      });
      expect(r.status).toBe(0);
      expect(r.output).toContain("Overall: APPROVED");
    } finally {
      rmSync(dir, { recursive: true, force: true });
    }
  });

  it("引数なし（auto）: ステージなしならブランチ diff に fallback して APPROVED", () => {
    const r = runReview("claude-review.sh", [], {
      cwd: fixtureRepo,
      stubDirs: [passStubDir as string],
      env: { REVIEW_BASE_BRANCH: "develop" },
    });
    expect(r.status).toBe(0);
    expect(r.output).toContain("Overall: APPROVED");
  });

  it("lockfile のみの変更はレビュー対象外としてスキップ（exit 0）", () => {
    const dir = mkdtempSync(join(tmpdir(), "review-lockfile-"));
    try {
      const git = initGitRepo(dir);
      git("checkout", "-b", "feature/lockfile");
      writeFileSync(join(dir, "package-lock.json"), "{}\n");
      git("add", ".");
      git("commit", "-m", "chore: lockfile update");
      const r = runReview("claude-review.sh", ["--branch"], {
        cwd: dir,
        stubDirs: [passStubDir as string],
        env: { REVIEW_BASE_BRANCH: "develop" },
      });
      expect(r.status).toBe(0);
      expect(r.output).toMatch(/Only auto-generated files/i);
    } finally {
      rmSync(dir, { recursive: true, force: true });
    }
  });

  it("サブディレクトリの lockfile（mcp/package-lock.json）のみもスキップ（exit 0）— Issue #457", () => {
    const dir = mkdtempSync(join(tmpdir(), "review-sublock-"));
    try {
      const git = initGitRepo(dir);
      git("checkout", "-b", "feature/sublock");
      mkdirSync(join(dir, "mcp"), { recursive: true });
      writeFileSync(join(dir, "mcp", "package-lock.json"), "{}\n");
      git("add", ".");
      git("commit", "-m", "chore: sub lockfile update");
      const r = runReview("claude-review.sh", ["--branch"], {
        cwd: dir,
        stubDirs: [passStubDir as string],
        env: { REVIEW_BASE_BRANCH: "develop" },
      });
      expect(r.status).toBe(0);
      expect(r.output).toMatch(/Only auto-generated files/i);
    } finally {
      rmSync(dir, { recursive: true, force: true });
    }
  });
});

// Issue #646: スクリプト全体を通すと FAIL と ERROR の区別が見えにくいので、review-common.sh を source して
// parse_verdict を直接呼び、書き出された判定の値まで見る
describe("parse_verdict の読み取り（Issue #646）", () => {
  type Verdict = "PASS" | "FAIL" | "ERROR";

  /** review-prompts.sh と review-common.sh を source した bash で body を実行し、stdout を返す */
  function runWithReviewLib(body: string[], input = ""): string {
    const libs = ["review-prompts.sh", "review-common.sh"].map((name) =>
      shellPath(join(REPO_ROOT, "scripts", name)),
    );
    const script = ["set -eo pipefail", 'source "$1"', 'source "$2"', ...body].join("\n");
    const r = spawnSync(TOOLS.bash, ["-c", script, "review-lib", ...libs], {
      input,
      encoding: "utf8",
      timeout: CHILD_TIMEOUT_MS,
      env: { HOME: process.env.HOME, TMPDIR: process.env.TMPDIR, PATH: childPath() },
    });
    if (r.status !== 0) throw new Error(`review-common.sh の呼び出しに失敗: ${r.error?.message ?? r.stderr}`);
    return r.stdout.trim();
  }

  const PARSE_STDIN = [
    'cat > "$TEMP_DIR/output.md"',
    'parse_verdict 0 "$TEMP_DIR/output.md" "$TEMP_DIR/result.verdict"',
  ];
  const parseVerdict = (reviewerOutput: string) =>
    runWithReviewLib([...PARSE_STDIN, 'cat "$TEMP_DIR/result.verdict"'], reviewerOutput);

  // 厳しくしすぎて通常の出力まで ERROR にしていないこと。どれも修正の前後で同じ結果になる
  const UNCHANGED: [string, Verdict][] = [
    ["Verdict: PASS\n", "PASS"],
    ["Verdict: PASS", "PASS"],
    ["Verdict: PASS\r\n", "PASS"],
    ["verdict: pass\n", "PASS"],
    ["Verdict: PASSED\n", "PASS"],
    ["### Verdict: PASS\n", "PASS"],
    ["### Verdict: **PASS**\n", "PASS"],
    ["**Verdict: PASS**\n", "PASS"],
    ["**Verdict:** PASS\n", "PASS"],
    ["Overall Verdict: `PASS`\n", "PASS"],
    ["### Verdict: [PASS]\n", "PASS"],
    ["### Verdict: PASS (no typed files)\n", "PASS"],
    ["### Verdict: PASS - no failures found, 0 failed\n", "PASS"],
    ["### Verdict: PASS with a note: no typed files\n", "PASS"],
    ["### Verdict: PASS — no issues\n", "PASS"],
    ["### Verdict: PASS（指摘なし）\n", "PASS"],
    ["### Verdict: **PASS** ✅\n", "PASS"],
    ["### Verdict: PASS\nNo issue would make this FAIL.\n", "PASS"],
    ["Verdict: FAIL\n", "FAIL"],
    ["Verdict: FAIL\r\n", "FAIL"],
    ["verdict: fail\n", "FAIL"],
    ["Verdict: FAILED\n", "FAIL"],
    ["### Verdict: **FAIL**\n", "FAIL"],
    ["### Verdict: FAIL (2 critical issues)\n", "FAIL"],
    ["### Verdict:\nPASS\n", "ERROR"],
    ["PASS\n", "ERROR"],
  ];

  it.each(UNCHANGED)("通常の出力 %j は %s", (reviewerOutput, expected) => {
    expect(parseVerdict(reviewerOutput)).toBe(expected);
  });

  // 修正前はどれも PASS になっていた
  const FORMERLY_PASS: [string, Verdict][] = [
    ["### Verdict: PASS or FAIL\nFAIL\n", "ERROR"],
    ["### Verdict: PASS or FAIL\n### Verdict: FAIL\n", "ERROR"],
    ["### Verdict: PASS/FAIL\n", "ERROR"],
    ["verdict: pass or fail\n", "ERROR"],
    ["### Verdict: PASSED / FAILED\n", "ERROR"],
    ["### Verdict: PASS or FAILED\n", "ERROR"],
    ["### Verdict: PASS, 2 tests failed\n", "ERROR"],
    ["### Verdict: PASS, 10 failed\n", "ERROR"],
    ["### Verdict: PASS不可（重要な指摘あり）\n", "ERROR"],
    ["### Verdict: PASS にできません\n", "ERROR"],
    ["### Verdict: PASS is not possible\n", "ERROR"],
    ["### Verdict: NOT PASS\n", "ERROR"],
    ["### Verdict: password is hardcoded\n", "ERROR"],
    ["### Verdict: cannot PASS\nVerdict: PASS\n", "ERROR"],
    ["### Verdict: PASS\n### Verdict: FAIL\n", "ERROR"],
    ["Verdict: PASS | Verdict: FAILED\n", "ERROR"],
    ["Verdict: FAIL | Verdict: PASS\n", "ERROR"],
    ['- a.sh:1 - prints "Verdict: PASS" on error\n### Verdict: FAIL\n', "ERROR"],
    ["> Verdict: PASS\n**Verdict**: FAIL\n", "ERROR"],
    ["> Verdict: PASS\n### Verdict: <verdict>\nFAIL\n", "ERROR"],
    ["> Verdict: PASS\n### Verdict:\nFAIL\n", "ERROR"],
    // 英数字以外の文字が判定の前にあると意味を読み取れない（「不合格（PASS にできない）」と「✅ PASS」を区別しない）
    ["### Verdict: 不合格（PASS にできない）\n", "ERROR"],
    ["### Verdict: ✅ PASS\n", "ERROR"],
    ["### Verdict: FAIL (cannot PASS)\n", "FAIL"],
    ["### Verdict: FAIL - tests do not pass\n", "FAIL"],
    ["### Verdict: FAIL - password is hardcoded\n", "FAIL"],
    ["### Verdict: FAIL - bypasses validation\n", "FAIL"],
  ];

  it.each(FORMERLY_PASS)("不合格か、判定が 1 つに決まらない出力 %j は %s", (reviewerOutput, expected) => {
    expect(parseVerdict(reviewerOutput)).toBe(expected);
  });

  // 修正前は ERROR だった。コロンが強調の外にあるだけで、判定は 1 つに決まる
  it.each([
    ["**Verdict**: PASS\n", "PASS"],
    ["**Verdict**: FAIL\n", "FAIL"],
  ])("コロンが強調の外にある出力 %j は %s", (reviewerOutput, expected) => {
    expect(parseVerdict(reviewerOutput)).toBe(expected);
  });

  it("ERROR のときは、判定を読み取れなかったことを出力に書き足す", () => {
    const output = runWithReviewLib([...PARSE_STDIN, 'cat "$TEMP_DIR/output.md"'], "### Verdict: PASS or FAIL\n");
    expect(output).toContain("WARNING: Could not parse verdict");
  });

  it("プロンプトをそのまま写した出力は、どのレビュアーでも ERROR", () => {
    const output = runWithReviewLib([
      'for reviewer in "${REVIEWERS[@]}"; do',
      '  get_prompt "$reviewer" > "$TEMP_DIR/output.md"',
      '  parse_verdict 0 "$TEMP_DIR/output.md" "$TEMP_DIR/result.verdict"',
      '  echo "$reviewer=$(cat "$TEMP_DIR/result.verdict")"',
      "done",
    ]);
    expect(output.split("\n")).toEqual([
      "code-reviewer=ERROR",
      "silent-failure-hunter=ERROR",
      "type-design-analyzer=ERROR",
      "comment-analyzer=ERROR",
      "pr-test-analyzer=ERROR",
    ]);
  });
});

describe(".husky/pre-push の品質ゲート分岐（スタブ npm）", () => {
  const ZERO_SHA = "0".repeat(40);
  const REAL_SHA = "a1b2c3d4e5f6a1b2c3d4e5f6a1b2c3d4e5f6a1b2";

  function runPrePush(npmExitCode: number | null, env: Record<string, string> = {}, input?: string) {
    const dir = mkdtempSync(join(tmpdir(), "prepush-stub-"));
    try {
      if (npmExitCode !== null) {
        const npmStub = join(dir, "npm");
        writeFileSync(npmStub, `#!/bin/sh\necho "stub npm $*"\nexit ${npmExitCode}\n`);
        chmodSync(npmStub, 0o755);
      }
      // husky は hook を sh で実行するので、ここも bash ではなく sh で起動する
      const r = spawnSync(TOOLS.sh, [shellPath(join(REPO_ROOT, ".husky", "pre-push"))], {
        cwd: REPO_ROOT,
        encoding: "utf8",
        timeout: 30_000,
        env: withChildPath({ ...env }, dir),
        ...(input === undefined ? {} : { input }),
      });
      return { ...r, output: `${r.stdout}\n${r.stderr}` };
    } finally {
      rmSync(dir, { recursive: true, force: true });
    }
  }

  it("SKIP_QUALITY_GATE=1 は警告を表示して exit 0（quality:local を実行しない）", () => {
    const r = runPrePush(null, { SKIP_QUALITY_GATE: "1" });
    expect(r.status).toBe(0);
    expect(r.output).toContain("スキップ");
  });

  it("quality:local 成功で exit 0（push 続行）", () => {
    const r = runPrePush(0);
    expect(r.status).toBe(0);
  });

  it("quality:local 失敗で exit 1（push ブロック）", () => {
    const r = runPrePush(1);
    expect(r.status).toBe(1);
    expect(r.output).toContain("品質ゲート失敗");
  });

  it("ブランチ削除のみの push はゲートをスキップ（npm-fail スタブでも exit 0）— Issue #461", () => {
    // npm スタブは exit 1（ゲートが走れば失敗）。削除 push なら npm 到達前に skip → exit 0
    const r = runPrePush(1, {}, `refs/heads/x ${ZERO_SHA} refs/heads/x ${ZERO_SHA}\n`);
    expect(r.status).toBe(0);
    expect(r.output).toContain("ブランチ削除");
  });

  it("削除と通常 push が混在する場合はゲートを実行（npm-fail で exit 1）— Issue #461", () => {
    const stdin = `refs/heads/a ${ZERO_SHA} refs/heads/a ${ZERO_SHA}\nrefs/heads/b ${REAL_SHA} refs/heads/b ${ZERO_SHA}\n`;
    const r = runPrePush(1, {}, stdin);
    expect(r.status).toBe(1);
    expect(r.output).toContain("品質ゲート失敗");
  });

  it("通常 push（非ゼロ sha）はゲートを実行する — Issue #461", () => {
    const r = runPrePush(1, {}, `refs/heads/x ${REAL_SHA} refs/heads/x ${ZERO_SHA}\n`);
    expect(r.status).toBe(1);
    expect(r.output).toContain("品質ゲート失敗");
  });

  it("フィールド欠落（空 local_sha）は削除扱いにせずゲートを実行（fail-closed）— Issue #461", () => {
    // sha フィールドが欠けた想定外の stdin。削除誤判定でゲートを回避しないこと
    const r = runPrePush(1, {}, `refs/heads/x\n`);
    expect(r.status).toBe(1);
    expect(r.output).toContain("品質ゲート失敗");
  });
});
