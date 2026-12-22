import { spawnSync } from "node:child_process";
import {
  chmodSync,
  existsSync,
  mkdtempSync,
  readFileSync,
  rmSync,
  writeFileSync,
} from "node:fs";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { shellPath, TOOLS, withChildPath } from "./shell-tools";

// Issue #651: setup-github-labels.sh が macOS 標準の bash 3.2 で構文エラーになっていた回帰テスト。
// gh は代役に差し替え、子の PATH は代役と OS 標準のディレクトリだけにする（本物のリポジトリのラベルには触れない）。

const SCRIPT = resolve(__dirname, "setup-github-labels.sh");

// PATH 上の bash は macOS では 3.2、Linux の CI では 5 系になる。Homebrew 版があれば macOS でも 5 系を確かめる
const HOMEBREW_BASHES = ["/opt/homebrew/bin/bash", "/usr/local/bin/bash"];
const BASHES = [TOOLS.bash, ...HOMEBREW_BASHES.filter((path) => existsSync(path))];

const RECOMMENDED_LABELS = ["major", "minor", "patch", "hotfix", "urgent"];
/** `gh label list` が --limit なしで返す件数（件） */
const GH_DEFAULT_LIMIT = 30;

const STUB_GH = `#!/bin/sh
case "$1 $2" in
  "auth status") exit 0 ;;
  "label list")
    shift 2
    limit=${GH_DEFAULT_LIMIT}
    json=""
    jq=""
    while [ $# -gt 0 ]; do
      case "$1" in
        --limit) limit="$2"; shift ;;
        --json) json="$2"; shift ;;
        --jq) jq="$2"; shift ;;
      esac
      shift
    done
    if [ -z "$json" ]; then exit 0; fi
    # 名前を 1 行ずつ返すのは、この指定のときだけ（本物の gh は --jq が無いと JSON を返す）
    if [ "$json $jq" != "name .[].name" ]; then echo "stub: unexpected: $json $jq" >&2; exit 99; fi
    if [ "$GH_STUB_LIST_FAILS" = 1 ]; then echo "stub: HTTP 403" >&2; exit 1; fi
    head -n "$limit" "$GH_STUB_DIR/labels.txt"
    ;;
  "label create")
    if grep -Fxq -- "$3" "$GH_STUB_DIR/labels.txt"; then
      echo "stub: label already exists: $3" >&2
      exit 1
    fi
    printf '%s\\n' "$3" >> "$GH_STUB_DIR/created.txt"
    ;;
  *) echo "stub: unexpected: $*" >&2; exit 99 ;;
esac
`;

let stubDir: string;

beforeEach(() => {
  stubDir = mkdtempSync(join(tmpdir(), "setup-labels-stub-"));
  const gh = join(stubDir, "gh");
  writeFileSync(gh, STUB_GH);
  chmodSync(gh, 0o755);
});

afterEach(() => {
  rmSync(stubDir, { recursive: true, force: true });
});

function runSetup(
  bash: string,
  existing: string[],
  opts: { answer?: string; listFails?: boolean } = {},
) {
  writeFileSync(join(stubDir, "labels.txt"), existing.map((name) => `${name}\n`).join(""));
  writeFileSync(join(stubDir, "created.txt"), "");
  const result = spawnSync(bash, [shellPath(SCRIPT)], {
    encoding: "utf8",
    input: opts.answer ?? "y",
    env: withChildPath(
      {
        ...process.env,
        GH_STUB_DIR: shellPath(stubDir),
        GH_STUB_LIST_FAILS: opts.listFails ? "1" : "0",
      },
      stubDir,
    ),
  });
  const created = readFileSync(join(stubDir, "created.txt"), "utf8").split("\n").filter(Boolean);
  return { status: result.status, output: `${result.stdout}${result.stderr}`, created };
}

describe.each(BASHES)("setup-github-labels.sh（%s）", (bash) => {
  it("既にあるラベルを飛ばし、無いラベルだけを作る", () => {
    const r = runSetup(bash, ["bug", "good first issue", "priority:high", "major", "patch"]);
    expect(r.output).toContain("既存ラベル取得完了（5個）");
    expect(r.output).toContain("ラベル 'major' は既に存在します");
    expect(r.created).toEqual(["minor", "hotfix", "urgent"]);
    expect(r.status).toBe(0);
  });

  it("ラベルが 1 つも無ければ、推奨ラベルをすべて作る", () => {
    const r = runSetup(bash, []);
    expect(r.output).toContain("既存ラベル取得完了（0個）");
    expect(r.created).toEqual(RECOMMENDED_LABELS);
    expect(r.status).toBe(0);
  });

  it("gh の既定の件数より後ろにあるラベルも、既存と分かる", () => {
    const others = Array.from({ length: GH_DEFAULT_LIMIT }, (_, i) => `custom-${i + 1}`);
    const r = runSetup(bash, [...others, ...RECOMMENDED_LABELS]);
    expect(r.created).toEqual([]);
    expect(r.status).toBe(0);
  });

  it("名前の一部だけが一致するラベルは、同じラベルと扱わない", () => {
    const r = runSetup(bash, ["patch-release", "not urgent"]);
    expect(r.created).toEqual(RECOMMENDED_LABELS);
    expect(r.status).toBe(0);
  });

  it("既存ラベルを取得できなければ、何も作らずに止まる", () => {
    // 既存ラベルを渡すと、作成に進んでも重複エラーで止まり区別できない。0 件にして、進めば作成されるようにする
    const r = runSetup(bash, [], { listFails: true });
    expect(r.output).toContain("既存のラベルを取得できませんでした");
    expect(r.created).toEqual([]);
    expect(r.status).toBe(1);
  });

  it("確認に N と答えたら、何も作らない", () => {
    const r = runSetup(bash, [], { answer: "N" });
    expect(r.created).toEqual([]);
    expect(r.status).toBe(0);
  });
});
