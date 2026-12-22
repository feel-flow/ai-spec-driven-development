import { afterAll, describe, expect, it } from "vitest";
import { spawnSync } from "node:child_process";
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { gitFixtureEnv } from "./git-fixture-env";
import { shellPath, TOOLS, withChildPath } from "./shell-tools";

// .claude/hooks/check-branch-status.sh（SessionStart hook）の回帰テスト（Issue #647）。
// 警告は `git branch -d` を勧めるので、出してよいのは「一度 push したブランチがリモートから消えた」ときだけ。
// 警告しないケースは文言の不在ではなく「何も出力しない」で判定する（文言を変えても空振りしない）。

const REPO_ROOT = resolve(__dirname, "..");
const HOOK = join(REPO_ROOT, ".claude", "hooks", "check-branch-status.sh");
const BRANCH = "feature/#1-x";

const roots: string[] = [];

afterAll(() => {
  for (const dir of roots) rmSync(dir, { recursive: true, force: true });
});

interface Fixture {
  readonly work: string;
  readonly remote: string;
  readonly git: (...args: string[]) => string;
  readonly runHook: (env?: Record<string, string>) => { status: number | null; stdout: string };
}

/** develop だけを持つ bare リモートと、その clone 相当の作業リポジトリを作る */
function makeFixture(): Fixture {
  const root = mkdtempSync(join(tmpdir(), "check-branch-status-"));
  roots.push(root);
  const remote = join(root, "remote.git");
  const work = join(root, "work");
  const run = (cwd: string, args: readonly string[]): string => {
    const r = spawnSync(TOOLS.git, args, { cwd, encoding: "utf8", env: gitFixtureEnv() });
    if (r.status !== 0) throw new Error(`git ${args.join(" ")} failed: ${r.stderr}`);
    return r.stdout;
  };
  run(root, ["init", "-q", "--bare", "-b", "develop", remote]);
  run(root, ["init", "-q", "-b", "develop", work]);
  const git = (...args: string[]): string => run(work, args);
  git("commit", "-q", "--allow-empty", "-m", "init");
  git("remote", "add", "origin", remote);
  git("push", "-q", "-u", "origin", "develop");
  git("remote", "set-head", "origin", "develop"); // clone と同じく origin/HEAD を持たせる
  const runHook: Fixture["runHook"] = (env = {}) => {
    const r = spawnSync(TOOLS.bash, [shellPath(HOOK)], {
      cwd: work,
      encoding: "utf8",
      // hook の設定用の環境変数を開発者のシェルから受け継がない
      env: withChildPath(
        gitFixtureEnv({ MAIN_BRANCH: undefined, BEHIND_THRESHOLD: undefined, ...env }),
      ),
    });
    return { status: r.status, stdout: r.stdout };
  };
  return { work, remote, git, runHook };
}

/** リモート側で直接消す（GitHub がマージ時に head を消すのと同じく、手元の追跡 ref は残る） */
function deleteOnRemote(f: Fixture, branch: string, remote = f.remote): void {
  f.git("--git-dir", remote, "update-ref", "-d", `refs/heads/${branch}`);
}

/** develop を 2 コミット進めて元の位置へ戻る。BEHIND_BY_ONE を渡した hook は遅れを案内する */
function advanceDevelop(f: Fixture, returnTo: readonly string[]): void {
  f.git("switch", "-q", "develop");
  f.git("commit", "-q", "--allow-empty", "-m", "ahead 1");
  f.git("commit", "-q", "--allow-empty", "-m", "ahead 2");
  f.git("push", "-q", "origin", "develop");
  f.git("switch", "-q", ...returnTo);
}

const BEHIND_BY_ONE = { BEHIND_THRESHOLD: "1" };

function expectBehindNoticeOnly(result: ReturnType<Fixture["runHook"]>): void {
  expect(result.stdout).toContain("2 コミット遅れています");
  expect(result.stdout).not.toContain("git branch -d");
  expect(result.status).toBe(0);
}

function expectSilent(result: ReturnType<Fixture["runHook"]>): void {
  expect(result.stdout).toBe("");
  expect(result.status).toBe(0);
}

function expectDeletedWarning(result: ReturnType<Fixture["runHook"]>, branch = BRANCH): void {
  expect(result.stdout).toContain("WARNING");
  expect(result.stdout).toContain(`git branch -d ${branch}`);
  expect(result.status).toBe(0);
}

describe("check-branch-status.sh: 警告しない", () => {
  it("push していない新しいブランチ", () => {
    const f = makeFixture();
    f.git("switch", "-q", "-c", BRANCH, "--no-track");
    expectSilent(f.runHook());
  });

  it("origin/develop から切った未 push のブランチ（upstream が origin/develop になる）", () => {
    const f = makeFixture();
    f.git("switch", "-q", "-c", BRANCH, "--track", "origin/develop");
    expectSilent(f.runHook());
  });

  it("別の作業ブランチから切った未 push のブランチ（切り出し元だけがリモートから消えた）", () => {
    const f = makeFixture();
    f.git("switch", "-q", "-c", "feature/#0-base");
    f.git("push", "-q", "-u", "origin", "feature/#0-base");
    f.git("switch", "-q", "-c", BRANCH, "--track", "origin/feature/#0-base");
    deleteOnRemote(f, "feature/#0-base");
    expectSilent(f.runHook());
  });

  it("push 済みで、リモートに残っているブランチ", () => {
    const f = makeFixture();
    f.git("switch", "-q", "-c", BRANCH);
    f.git("push", "-q", "-u", "origin", BRANCH);
    expectSilent(f.runHook());
  });

  // develop を進めておかないと、detached HEAD を抜ける処理が無くても偶然何も出力しない
  it("detached HEAD（develop から遅れていても何もしない）", () => {
    const f = makeFixture();
    advanceDevelop(f, ["--detach", "develop~2"]);
    expectSilent(f.runHook(BEHIND_BY_ONE));
  });

  it("push 済みのブランチで、リモートに接続できない", () => {
    const f = makeFixture();
    f.git("switch", "-q", "-c", BRANCH);
    f.git("push", "-q", "-u", "origin", BRANCH);
    f.git("remote", "set-url", "origin", join(f.work, "no-such-remote.git"));
    expectSilent(f.runHook());
  });
});

describe("check-branch-status.sh: 警告する", () => {
  it("push 済みのブランチがリモートで削除された（fetch 前）", () => {
    const f = makeFixture();
    f.git("switch", "-q", "-c", BRANCH);
    f.git("push", "-q", "-u", "origin", BRANCH);
    deleteOnRemote(f, BRANCH);
    expectDeletedWarning(f.runHook());
  });

  it("push 済みのブランチがリモートで削除された（fetch --prune 後）", () => {
    const f = makeFixture();
    f.git("switch", "-q", "-c", BRANCH);
    f.git("push", "-q", "-u", "origin", BRANCH);
    deleteOnRemote(f, BRANCH);
    f.git("fetch", "-q", "--prune");
    expectDeletedWarning(f.runHook());
  });

  it("-u なしで push したブランチがリモートで削除された", () => {
    const f = makeFixture();
    f.git("switch", "-q", "-c", BRANCH, "--no-track");
    f.git("push", "-q", "origin", BRANCH);
    deleteOnRemote(f, BRANCH);
    expectDeletedWarning(f.runHook());
  });

  it("-u なしで origin 以外（remote.pushDefault）へ push したブランチが、そのリモートで削除された", () => {
    const f = makeFixture();
    const fork = join(f.work, "..", "fork.git");
    f.git("init", "-q", "--bare", fork);
    f.git("remote", "add", "fork", fork);
    f.git("config", "remote.pushDefault", "fork");
    f.git("switch", "-q", "-c", BRANCH, "--track", "origin/develop");
    f.git("push", "-q", "fork", BRANCH);
    expectSilent(f.runHook());
    deleteOnRemote(f, BRANCH, fork);
    expectDeletedWarning(f.runHook());
  });

  it("ローカルブランチを upstream にし、-u なしで push したブランチがリモートで削除された", () => {
    const f = makeFixture();
    f.git("switch", "-q", "-c", BRANCH, "--track", "develop");
    f.git("push", "-q", "origin", BRANCH);
    deleteOnRemote(f, BRANCH);
    expectDeletedWarning(f.runHook());
  });

  it("同じ名前のタグがあっても、削除を見落とさない", () => {
    const f = makeFixture();
    f.git("switch", "-q", "-c", BRANCH);
    f.git("push", "-q", "-u", "origin", BRANCH);
    f.git("tag", BRANCH);
    deleteOnRemote(f, BRANCH);
    expectDeletedWarning(f.runHook());
  });

  it("名前の末尾が同じ別ブランチがリモートに残っていても、削除を見落とさない", () => {
    const f = makeFixture();
    f.git("switch", "-q", "-c", BRANCH);
    f.git("push", "-q", "-u", "origin", BRANCH);
    f.git("push", "-q", "origin", `${BRANCH}:refs/heads/copy/${BRANCH}`);
    deleteOnRemote(f, BRANCH);
    expectDeletedWarning(f.runHook());
  });

  it("未 push のブランチでも、develop から閾値を超えて遅れたら案内する", () => {
    const f = makeFixture();
    f.git("switch", "-q", "-c", BRANCH, "--no-track");
    advanceDevelop(f, [BRANCH]);
    expectBehindNoticeOnly(f.runHook(BEHIND_BY_ONE));
  });

  it("リモートに接続できなくても、手元の情報で遅れだけを案内する（マージ済みとは言わない）", () => {
    const f = makeFixture();
    f.git("switch", "-q", "-c", BRANCH);
    f.git("push", "-q", "-u", "origin", BRANCH);
    advanceDevelop(f, [BRANCH]);
    f.git("remote", "set-url", "origin", join(f.work, "no-such-remote.git"));
    expectBehindNoticeOnly(f.runHook(BEHIND_BY_ONE));
  });
});
