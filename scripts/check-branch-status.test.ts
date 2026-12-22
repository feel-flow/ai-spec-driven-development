import { afterAll, describe, expect, it } from "vitest";
import { spawnSync } from "node:child_process";
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { gitFixtureEnv } from "./git-fixture-env";
import { TOOLS } from "./shell-tools";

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
  const runHook: Fixture["runHook"] = (env = {}) => {
    const r = spawnSync(TOOLS.bash, [HOOK], {
      cwd: work,
      encoding: "utf8",
      env: gitFixtureEnv(env),
    });
    return { status: r.status, stdout: r.stdout };
  };
  return { work, remote, git, runHook };
}

/** リモート側で直接消す（GitHub がマージ時に head を消すのと同じく、手元の追跡 ref は残る） */
function deleteOnRemote(f: Fixture, branch: string): void {
  f.git("--git-dir", f.remote, "update-ref", "-d", `refs/heads/${branch}`);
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

  it("detached HEAD", () => {
    const f = makeFixture();
    f.git("switch", "-q", "--detach");
    expectSilent(f.runHook());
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
    f.git("switch", "-q", "develop");
    f.git("commit", "-q", "--allow-empty", "-m", "ahead 1");
    f.git("commit", "-q", "--allow-empty", "-m", "ahead 2");
    f.git("push", "-q", "origin", "develop");
    f.git("switch", "-q", BRANCH);
    const r = f.runHook({ BEHIND_THRESHOLD: "1" });
    expect(r.stdout).toContain("2 コミット遅れています");
    expect(r.stdout).not.toContain("git branch -d");
    expect(r.status).toBe(0);
  });
});
