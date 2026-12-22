import { spawnSync } from "node:child_process";
import {
  chmodSync,
  copyFileSync,
  mkdirSync,
  mkdtempSync,
  readFileSync,
  rmSync,
  writeFileSync,
} from "node:fs";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { gitFixtureEnv } from "./git-fixture-env";
import { shellPath, TOOLS, withChildPath } from "./shell-tools";

// Issue #653: automated-code-review.md の「レビュー厳格度の調整」と「レビュー出力例」が実装とずれていた回帰テスト。
// 例は文書から取り出し、書いてあるとおりに使い捨てリポジトリのスクリプトへ当てる。
// 代役のレビュワーは、渡されたプロンプトの判定基準の文に従って判定を返す（実際の AI が基準に従うかは確かめない）。

const REPO_ROOT = resolve(__dirname, "..");
const DOC = readFileSync(
  join(REPO_ROOT, "docs-template/05-operations/deployment/automated-code-review.md"),
  "utf8",
).replaceAll("\r\n", "\n");
const REVIEW_FILES = ["claude-review.sh", "review-common.sh", "review-prompts.sh"];
const REVIEWER_COUNT = 5;
/** 子プロセス 1 回あたりの上限（ミリ秒） */
const CHILD_TIMEOUT_MS = 60_000;
/** 代役のレビュワーが返す Important の指摘。「レビュー出力例」と同じ文にする */
const IMPORTANT_FINDING = "src/api/user.ts:45 - Missing error handling for database query";

/** 代役のレビュワーが解釈できる判定基準の文。これ以外の文なら代役は異常終了する */
const STRICT_RULE = "The verdict is FAIL if any Critical or Important issue exists.";
const RELAXED_RULE =
  "The verdict is FAIL if any Critical issue exists. If there are only Important issues, the verdict is PASS.";

type Finding = "critical" | "important";

const STUB_CLAUDE = `#!/bin/bash
cat > /dev/null
case "$2" in
  *"${STRICT_RULE}"*) blocks_important=1 ;;
  *"${RELAXED_RULE}"*) blocks_important=0 ;;
  *) echo "stub: 知らない判定基準です" >&2; exit 1 ;;
esac
name="$(sed -n 's/^## //p' <<< "$2" | head -n 1)"
critical=None important=None verdict=PASS
if [ "$name" = "code-reviewer" ]; then
  case "$FINDING" in
    critical) critical="src/api/user.ts:12 - SQL injection"; verdict=FAIL ;;
    important)
      important="${IMPORTANT_FINDING}"
      if [ "$blocks_important" = 1 ]; then verdict=FAIL; fi ;;
  esac
fi
printf '## %s\\n\\n### Critical Issues\\n- %s\\n\\n### Important Issues\\n- %s\\n\\n### Verdict: %s\\n' \\
  "$name" "$critical" "$important" "$verdict"
`;

/** heading の行から、次の見出しか区切り線までにあるコードブロックの中身 */
function codeBlocks(heading: string, lang: string): string[] {
  const start = DOC.indexOf(`\n${heading}\n`);
  if (start < 0) throw new Error(`文書に「${heading}」がありません`);
  const blocks: string[] = [];
  let current: { lang: string; lines: string[] } | null = null;
  for (const line of DOC.slice(start + heading.length + 2).split("\n")) {
    if (current) {
      if (line === "```") {
        if (current.lang === lang) blocks.push(current.lines.join("\n"));
        current = null;
      } else {
        current.lines.push(line);
      }
    } else if (line.startsWith("```")) {
      current = { lang: line.slice(3), lines: [] };
    } else if (/^(#{1,3} |---$)/.test(line)) {
      break;
    }
  }
  return blocks;
}

let dir = "";
let stubDir = "";

function run(command: string, args: string[], env: Record<string, string> = {}) {
  const r = spawnSync(command, args, {
    cwd: dir,
    encoding: "utf8",
    timeout: CHILD_TIMEOUT_MS,
    env: withChildPath(gitFixtureEnv({ CLAUDECODE: undefined, SKIP_CLAUDE_REVIEW: undefined, ...env }), stubDir),
  });
  if (r.error) throw r.error;
  return r;
}

/** ステージ済みの変更をレビューする（pre-commit hook と同じ呼び出し）。色の指定は落とす */
function review(finding: Finding) {
  const r = run(TOOLS.bash, [shellPath(join(dir, "scripts", "claude-review.sh")), "--staged"], { FINDING: finding });
  return { status: r.status, output: `${r.stdout}\n${r.stderr}`.replace(/\u001b\[[0-9;]*m/g, "") };
}

/**
 * 連続する空白を 1 つにそろえる。判定の行の右の余白は、review-common.sh が ✗ / ✓ を
 * 1 文字と数えるか 3 バイトと数えるか（ロケール）で変わるため
 */
const squeezeSpaces = (text: string) => text.replace(/ +/g, " ");

/** 「緩和モード」の例を、書いてあるとおりに実行する */
function relax(): string {
  const [script] = codeBlocks("### レビュー厳格度の調整", "bash");
  const r = run(TOOLS.bash, ["-e", "-c", script]);
  if (r.status !== 0) throw new Error(`緩和の例が失敗しました（exit ${r.status}）: ${r.stdout}${r.stderr}`);
  return r.stdout.trim();
}

beforeEach(() => {
  dir = mkdtempSync(join(tmpdir(), "review-strictness-"));
  stubDir = mkdtempSync(join(tmpdir(), "review-strictness-stub-"));
  writeFileSync(join(stubDir, "claude"), STUB_CLAUDE);
  chmodSync(join(stubDir, "claude"), 0o755);
  mkdirSync(join(dir, "scripts"));
  for (const file of REVIEW_FILES) {
    copyFileSync(join(REPO_ROOT, "scripts", file), join(dir, "scripts", file));
  }
  writeFileSync(join(dir, "change.ts"), "export const x = 1;\n");
  for (const args of [["init", "-q"], ["add", "change.ts"]]) {
    const r = run(TOOLS.git, args);
    if (r.status !== 0) throw new Error(`git ${args.join(" ")} に失敗: ${r.stderr}`);
  }
});

afterEach(() => {
  for (const path of [dir, stubDir]) rmSync(path, { recursive: true, force: true });
});

describe("automated-code-review.md の判定の説明（Issue #653）", () => {
  it("既定では Important だけでも止まり、「レビュー出力例」のとおりに表示される", () => {
    const [example] = codeBlocks("## レビュー出力例", "text");
    const r = review("important");
    expect(r.status).toBe(1);
    expect(example).toContain(IMPORTANT_FINDING);
    expect(squeezeSpaces(r.output)).toContain(squeezeSpaces(example));
  });

  it("緩和の例を実行すると 5 種すべてが書き換わり、Important だけなら通って Critical では止まる", () => {
    expect(relax()).toBe(String(REVIEWER_COUNT));

    const important = review("important");
    expect(important.status).toBe(0);
    expect(important.output).toContain("Overall: APPROVED");
    // 文書の「このままでは Important の指摘を読めません」
    expect(important.output).not.toContain(IMPORTANT_FINDING);

    const critical = review("critical");
    expect(critical.status).toBe(1);
    expect(critical.output).toContain("Overall: REJECTED");
  });

  it("詳細表示の条件に PASS を足すと、通したコミットの Important の指摘も表示される", () => {
    const [before, after] = (codeBlocks("### レビュー厳格度の調整", "bash")[1] ?? "")
      .split("\n")
      .filter((line) => line.startsWith("if "));
    const common = join(dir, "scripts", "review-common.sh");
    const parts = readFileSync(common, "utf8").split(before);
    // 「変更前」の行が review-common.sh に 1 か所だけあること
    expect(parts).toHaveLength(2);
    writeFileSync(common, parts.join(after));

    relax();
    const r = review("important");
    expect(r.status).toBe(0);
    expect(r.output).toContain(IMPORTANT_FINDING);
  });
});
