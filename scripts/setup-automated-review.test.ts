import { spawnSync } from "node:child_process";
import {
  chmodSync,
  copyFileSync,
  existsSync,
  mkdirSync,
  mkdtempSync,
  readFileSync,
  rmSync,
  utimesSync,
  writeFileSync,
} from "node:fs";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { gitFixtureEnv } from "./git-fixture-env";
import { shellPath, TOOLS, withChildPath } from "./shell-tools";

// Issue #657: setup-automated-review.sh が作る pre-commit hook と /code-review の手順書の回帰テスト。
// 使い捨てリポジトリで setup と husky を実行し、git commit と手順書のコマンドを本番と同じ経路で動かす。
//
// codex-review.sh は代役に置き換える（本物は ff-dev-toolkit が要り、CI には無い）。固定するのは hook 側の判定だけで、
// toolkit が Critical のときに印を付けることは、ここでは確かめていない。

const REPO_ROOT = resolve(__dirname, "..");
const HUSKY_BIN = join(REPO_ROOT, "node_modules", "husky", "bin.js");
const COPIED_SCRIPTS = [
  "setup-automated-review.sh",
  "review-common.sh",
  "review-prompts.sh",
  "claude-review.sh",
  "copilot-review.sh",
  "gemini-review.sh",
  "cursor-review.sh",
];
/** レビュワー 5 種のプロンプトの、役割を書いた部分（並びは名前順） */
const REVIEWER_ROLES = [
  "code comment quality analyst",
  "code quality reviewer",
  "silent failure detection specialist",
  "test coverage analyst",
  "type/interface design analyst",
];
/** 子プロセス 1 回あたりの上限（ミリ秒） */
const CHILD_TIMEOUT_MS = 60_000;
/** setUp の上限（ミリ秒）。hook の既定の 10 秒では、負荷が高いときに落ちうる（理由は vitest.config.ts を参照） */
const SETUP_TIMEOUT_MS = 120_000;

/** yq の場所。output_dir の設定を読むテストだけが使う（toolkit も設定を yq で読む） */
const YQ = spawnSync(TOOLS.bash, ["-c", "command -v yq"], { encoding: "utf8" }).stdout.trim();

const REPORT = ".review-results/integrated-report.md";
const BLOCK_MARKER = "<!-- CRITICAL_BLOCK -->";

/**
 * $REPORT_BODY があれば統合レポートを書き、$CODEX_EXIT で終わる。無ければ、省略されたときと同じく何も書かずに 0 で終わる。
 * 本物のレポートには生成時刻が入り、書くたびに内容が変わる。代役はプロセス番号で同じことをする
 */
const STUB_CODEX_REVIEW = `#!/bin/bash
echo "codex-review $*" >> "$CALL_LOG"
if [ -n "\${REPORT_BODY:-}" ]; then
  report="\${REPORT_PATH:-${REPORT}}"
  mkdir -p "\${report%/*}"
  printf '%s\\n' "Generated: $$" "$REPORT_BODY" > "$report"
  if [ -n "\${REPORT_TIME:-}" ]; then touch -t "$REPORT_TIME" "$report"; fi
fi
exit "\${CODEX_EXIT:-0}"
`;

const STUB_CLAUDE = `#!/bin/bash
cat > /dev/null
role="\${2#*You are a }"
echo "\${role%%.*}" >> "$CALL_LOG"
echo "### Verdict: $VERDICT"
`;

let dir = "";
let stubDir = "";

function writeExecutable(path: string, body: string): void {
  writeFileSync(path, body);
  chmodSync(path, 0o755);
}

function run(command: string, args: string[], env: Record<string, string> = {}) {
  const r = spawnSync(command, args, {
    cwd: dir,
    encoding: "utf8",
    timeout: CHILD_TIMEOUT_MS,
    env: withChildPath(
      gitFixtureEnv({
        // husky が利用者の ~/.config/husky/init.sh を読まないようにする
        HOME: shellPath(stubDir),
        XDG_CONFIG_HOME: undefined,
        HUSKY: undefined,
        CLAUDECODE: undefined,
        SKIP_CLAUDE_REVIEW: undefined,
        SKIP_AI_REVIEW: undefined,
        MULTI_AGENT_CONFIG: undefined,
        REVIEW_BASE_BRANCH: "develop",
        CALL_LOG: shellPath(join(stubDir, "calls.log")),
        ...env,
      }),
      stubDir,
    ),
  });
  if (r.error) throw r.error;
  return { status: r.status, output: `${r.stdout}\n${r.stderr}` };
}

function mustRun(command: string, args: string[]): string {
  const r = run(command, args);
  if (r.status !== 0) throw new Error(`${command} ${args.join(" ")} に失敗（exit ${r.status}）: ${r.output}`);
  return r.output.trim();
}

/** レビューのスクリプトが呼ばれた記録。読むたびに空へ戻す */
function takeCalls(): string[] {
  const log = join(stubDir, "calls.log");
  if (!existsSync(log)) return [];
  const calls = readFileSync(log, "utf8").trim().split("\n");
  rmSync(log);
  return calls;
}

let commitCount = 0;

/** 変更を 1 行足して git commit する。committed は、HEAD が進んだかどうか */
function commit(env: Record<string, string>) {
  commitCount += 1;
  writeFileSync(join(dir, "change.ts"), `export const x = ${commitCount};\n`);
  mustRun(TOOLS.git, ["add", "change.ts"]);
  const before = mustRun(TOOLS.git, ["rev-parse", "HEAD"]);
  const r = run(TOOLS.git, ["commit", "-m", `change ${commitCount}`], env);
  return { ...r, committed: mustRun(TOOLS.git, ["rev-parse", "HEAD"]) !== before };
}

/** 指定した CLI だけがある環境で setup と husky を実行したリポジトリを作る */
function setUp(cli: "claude" | "codex"): void {
  writeExecutable(join(stubDir, cli), cli === "claude" ? STUB_CLAUDE : "#!/bin/sh\nexit 0\n");
  mkdirSync(join(dir, "scripts"));
  for (const file of COPIED_SCRIPTS) copyFileSync(join(REPO_ROOT, "scripts", file), join(dir, "scripts", file));
  writeExecutable(join(dir, "scripts", "codex-review.sh"), STUB_CODEX_REVIEW);
  writeFileSync(join(dir, ".gitignore"), ".review-results/\n");
  mustRun(TOOLS.git, ["init", "-q", "-b", "develop"]);
  mustRun(TOOLS.bash, [shellPath(join(dir, "scripts", "setup-automated-review.sh")), "--no-npm"]);
  mustRun(TOOLS.git, ["add", "."]);
  mustRun(TOOLS.git, ["commit", "-q", "-m", "setup"]);
  mustRun(TOOLS.git, ["switch", "-q", "-c", "feature/test"]);
  mustRun(process.execPath, [HUSKY_BIN]);
}

beforeEach(() => {
  dir = mkdtempSync(join(tmpdir(), "setup-review-"));
  stubDir = mkdtempSync(join(tmpdir(), "setup-review-stub-"));
  commitCount = 0;
});

afterEach(() => {
  for (const path of [dir, stubDir]) rmSync(path, { recursive: true, force: true });
});

describe("pre-commit hook: codex だけがある環境（Issue #657）", () => {
  const CRITICAL = `# Report\n\n${BLOCK_MARKER}\nCritical issues detected (code-review).`;
  const NO_CRITICAL = "# Report\n\n- verdict: severity=warning failure_scenario=yes confidence=95";

  beforeEach(() => setUp("codex"), SETUP_TIMEOUT_MS);

  it("Critical の印があればコミットを止め、直すと通る", () => {
    const blocked = commit({ REPORT_BODY: CRITICAL });
    expect(blocked.committed).toBe(false);
    expect(blocked.output).toContain(`Critical issues found, or the result could not be judged. See ${REPORT}`);
    expect(blocked.output).toContain("Commit blocked by AI code review.");
    expect(takeCalls()).toEqual(["codex-review --staged"]);

    // 直さずにやり直しても、同じ内容のレポートで止まる
    expect(commit({ REPORT_BODY: CRITICAL }).committed).toBe(false);
    expect(commit({ REPORT_BODY: NO_CRITICAL }).committed).toBe(true);
  });

  it.each([
    ["Warning だけ", NO_CRITICAL],
    ["ブロック対象ではない観点だけの Critical", "# Report\n\n<!-- CRITICAL_NONBLOCK -->\nCritical findings in test-analysis."],
    ["指摘の本文が印を引用", `# Report\n\n- hook は \`${BLOCK_MARKER}\` を探す`],
  ])("%s なら通す", (_name, body) => {
    const r = commit({ REPORT_BODY: body });
    expect(r.committed, r.output).toBe(true);
    expect(r.output).not.toContain("not checked for critical issues");
  });

  it("レビューが省略されたときは、残っている前回のレポートで止めない", () => {
    expect(commit({ REPORT_BODY: CRITICAL }).committed).toBe(false);
    const skipped = commit({});
    expect(readFileSync(join(dir, REPORT), "utf8")).toContain(BLOCK_MARKER);
    expect(skipped.committed, skipped.output).toBe(true);
    expect(skipped.output).toContain("not checked for critical issues");
  });

  it("今回のレポートかどうかの判定は、更新時刻に左右されない", () => {
    // 時刻の精度が粗い環境では、前回のレポートと今回の開始が同時刻になりうる。前後どちらへずれても結果は変わらない
    expect(commit({ REPORT_BODY: CRITICAL, REPORT_TIME: "200001010000" }).committed).toBe(false);
    const future = new Date("2100-01-01T00:00:00Z");
    utimesSync(join(dir, REPORT), future, future);
    const skipped = commit({});
    expect(skipped.committed, skipped.output).toBe(true);
  });

  it.skipIf(!YQ).each([
    ["version 2.0", 'version: "2.0"\noutput_dir: "unused"\ntasks:\n  review:\n    output_dir: "out/review"\n'],
    ["version の無い旧形式", 'output_dir: "out/review"\n'],
  ])("toolkit の設定で出力先を変えていても判定する（%s）", (_name, config) => {
    writeExecutable(join(stubDir, "yq"), `#!/bin/sh\nexec "${YQ}" "$@"\n`);
    writeFileSync(join(dir, ".claude", "agent-config.yaml"), config);
    const REPORT_PATH = "out/review/integrated-report.md";
    const blocked = commit({ REPORT_BODY: CRITICAL, REPORT_PATH });
    expect(blocked.committed).toBe(false);
    expect(blocked.output).toContain(`See ${REPORT_PATH}`);
    expect(commit({ REPORT_BODY: NO_CRITICAL, REPORT_PATH }).committed).toBe(true);
  });

  it("レビューが失敗したときは、レポートに印が無くても止める", () => {
    const r = commit({ REPORT_BODY: NO_CRITICAL, CODEX_EXIT: "1" });
    expect(r.committed).toBe(false);
    expect(r.output).toContain("Commit blocked by AI code review.");
  });

  it("レポートを読めないときは止める", () => {
    // 代役がファイルを書く場所にディレクトリを置き、grep を失敗させる
    writeExecutable(join(dir, "scripts", "codex-review.sh"), `#!/bin/sh\nmkdir -p ${REPORT}\n`);
    const r = commit({});
    expect(r.committed).toBe(false);
    expect(r.output).toContain(`Could not read ${REPORT}`);
  });
});

describe("Claude Code のセッション内（Issue #657）", () => {
  const IN_SESSION = { CLAUDECODE: "1" };

  /** /code-review の手順書の「Step 1: Run Review」にあるコマンド */
  function reviewCommand(): string {
    const command = readFileSync(join(dir, ".claude", "commands", "code-review.md"), "utf8");
    const block = /### Step 1: Run Review[\s\S]*?```bash\n([\s\S]*?)\n```/.exec(command);
    if (!block) throw new Error("手順書の Step 1 にコマンドがありません");
    return block[1];
  }

  beforeEach(() => setUp("claude"), SETUP_TIMEOUT_MS);

  it("/code-review の手順書のコマンドは、5 種のレビュワーを実行して判定を返す", () => {
    const pass = commit({ ...IN_SESSION, VERDICT: "PASS" });
    expect(pass.committed, pass.output).toBe(true);
    takeCalls();

    const rejected = run(TOOLS.bash, ["-c", reviewCommand()], { ...IN_SESSION, VERDICT: "FAIL" });
    expect(rejected.status).toBe(1);
    expect(rejected.output).toContain("Overall: REJECTED");
    expect(takeCalls().sort()).toEqual(REVIEWER_ROLES);

    const approved = run(TOOLS.bash, ["-c", reviewCommand()], { ...IN_SESSION, VERDICT: "PASS" });
    expect(approved.status).toBe(0);
    expect(approved.output).toContain("Overall: APPROVED");
  });

  it("git commit ではレビューを省略して通す。セッションの外では判定で止める", () => {
    const inSession = commit({ ...IN_SESSION, VERDICT: "FAIL" });
    expect(inSession.committed, inSession.output).toBe(true);
    expect(takeCalls()).toEqual([]);

    const outside = commit({ VERDICT: "FAIL" });
    expect(outside.committed).toBe(false);
    expect(outside.output).toContain("Commit blocked by AI code review.");
    expect(takeCalls().sort()).toEqual(REVIEWER_ROLES);
  });
});
