import { afterEach, describe, expect, it, vi } from 'vitest';
import fs from 'node:fs';
import { createHash } from 'node:crypto';
import path from 'node:path';
import os from 'node:os';
import { execFileSync, spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { gitFixtureEnv } from './git-fixture-env';
// Issue #575: 出力先は path.join 由来で Windows では `\` 区切りになる。`/` 区切りの期待値と比べる前に揃える。
import { toPosixPath } from './path-utils';
// @ts-expect-error 検証対象はNode.jsで直接実行するESMスクリプト
import { FILES, prepare, applyExport, verify, gitEnvironment } from './export-toolkit-templates.mjs';

const roots: string[] = [];
afterEach(() => { vi.restoreAllMocks(); vi.unstubAllEnvs(); for (const root of roots.splice(0)) fs.rmSync(root, { recursive: true, force: true }); });
function temp() { const root = fs.mkdtempSync(path.join(os.tmpdir(), 'template-export-')); roots.push(root); return root; }
const env = gitFixtureEnv();
const git = (root: string, ...args: string[]) => execFileSync('git', args, { cwd: root, encoding: 'utf8', env, stdio: ['ignore', 'pipe', 'pipe'] }).trim();
function put(root: string, name: string, data: string) { const p = path.join(root, name); fs.mkdirSync(path.dirname(p), { recursive: true }); fs.writeFileSync(p, data); }
// Issue #574: symlink の作成可否は OS ではなく実際に試して判定する（Windows は開発者モード無効や
// SeCreateSymbolicLinkPrivilege 無しで EPERM になる。ジャンクションはディレクトリ限定なのでファイルの代替にならない）。
// skip に変えるのは Windows の EPERM だけ。それ以外の例外は環境の壊れ方を隠さずそのまま投げる。
function probeFileSymlink(): { supported: boolean; reason: string } {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'symlink-probe-'));
  try {
    const target = path.join(root, 'target');
    fs.writeFileSync(target, 'probe');
    fs.symlinkSync(target, path.join(root, 'link'), 'file');
    return { supported: true, reason: '' };
  } catch (error: unknown) {
    const code = (error as NodeJS.ErrnoException).code;
    if (process.platform === 'win32' && code === 'EPERM') {
      return { supported: false, reason: `この環境ではファイルの symlink を作成できない（${code}）ため skip（Issue #574）` };
    }
    throw error;
  } finally {
    fs.rmSync(root, { recursive: true, force: true });
  }
}
const FILE_SYMLINK = probeFileSymlink();
function fixture() {
  const source = temp(), target = temp();
  for (const [root, repo] of [[source, 'feelflow-plugins'], [target, 'ai-spec-driven-development']]) {
    git(root, 'init', '-b', 'test');
    git(root, 'remote', 'add', 'origin', `https://github.com/feel-flow/${repo}.git`);
  }
  const prefix = 'plugins/ff-dev-toolkit';
  for (const file of FILES) put(source, `${prefix}/docs-template/${file}`, `source ${file}\n`);
  put(source, `${prefix}/docs-template/.github/skills/example/SKILL.md`, 'never export skills');
  put(source, `${prefix}/.claude-plugin/plugin.json`, JSON.stringify({ name: 'ff-dev-toolkit', version: '0.90.0', license: 'Apache-2.0' }));
  put(source, `${prefix}/LICENSE`, 'Apache-2.0 license fixture\n');
  git(source, 'add', '.'); git(source, 'commit', '-m', 'source'); git(source, 'tag', 'release-fixture');
  const commit = git(source, 'rev-parse', 'HEAD');
  put(target, 'docs-template/MASTER.md', 'legacy MASTER\n');
  put(target, 'docs-template/SETUP_CURSOR.md', 'preserve legacy URL\n');
  return { source, target, ref: 'release-fixture', commit, prefix };
}
describe('固定コミットからのテンプレート直接配布', () => {
  const testing = '04-quality/TESTING.md';
  const excerpt = '### 検査を絞った効果と検出力を確かめる\n\n比較例 $&\n';
  function supplementFixture(content = excerpt, intro = '元の説明') {
    const f = fixture();
    const name = f.prefix + '/docs-template/' + testing;
    const base = '---\ntitle: "TESTING"\nversion: "1.5.0"\nupdated: "2026-10-17"\nchangeImpact: "medium"\n---\n\n' + intro + '\n\n## Changelog\n\n履歴\n';
    put(f.source, name, base);
    git(f.source, 'add', '.'); git(f.source, 'commit', '-m', 'base');
    const commit = git(f.source, 'rev-parse', 'HEAD');
    put(f.source, name, '別の説明\n\n' + content + '\n## ゲート起動の終了コードを保持する\n\n別の節\n');
    put(f.source, f.prefix + '/docs-template/MASTER.md', '別の変更');
    git(f.source, 'add', '.'); git(f.source, 'commit', '-m', 'supplement');
    return { ...f, base, ref: commit, commit, testingSupplement: git(f.source, 'rev-parse', 'HEAD') };
  }
  it('追加節だけを固定して計画・出力・再検証し、他の文書は基準版を保つ', () => {
    const f = supplementFixture();
    const args = [fileURLToPath(new URL('./export-toolkit-templates.mjs', import.meta.url)),
      '--source', f.source, '--target', f.target, '--ref', f.ref, '--commit', f.commit, '--testing-supplement', f.testingSupplement];
    const run = (...flags: string[]) => JSON.parse(execFileSync(process.execPath, [...args, ...flags], { env, encoding: 'utf8' }));
    const plan = run();
    const digest = (text: string) => createHash('sha256').update(text).digest('hex');
    expect(plan.supplements[testing]).toMatchObject({ commit: f.testingSupplement, baseSha256: digest(f.base), sectionSha256: digest(excerpt) });
    const reviewed = path.join(temp(), 'review.json');
    fs.writeFileSync(reviewed, JSON.stringify(plan));
    run('--apply', '--review-plan', reviewed);
    expect(run('--check')).toMatchObject({ matches: true, supplements: plan.supplements });
    const read = (file: string) => fs.readFileSync(path.join(f.target, 'docs-template', file), 'utf8');
    expect(read('MASTER.md')).toBe('source MASTER.md\n');
    expect(read(testing)).toContain('元の説明\n\n' + excerpt + '\n## Changelog\n\n### [1.6.0]');
    expect(read(testing)).toContain('version: "1.6.0"');
    expect(JSON.parse(read('.template-source.json')).files[testing]).toBe(digest(read(testing)));
    expect(verify(prepare({ ...f, testingSupplement: undefined })).matches).toBe(false);
    put(f.target, 'docs-template/' + testing, '手編集');
    expect(verify(prepare(f)).mismatches).toEqual(['docs-template/' + testing]);
  });
  it('追加元が可変の参照、節の欠落・重複を拒む', () => {
    const f = supplementFixture();
    expect(() => prepare({ ...f, testingSupplement: 'HEAD' })).toThrow(/full testing supplement/);
    expect(() => prepare({ ...f, testingSupplement: f.commit })).toThrow(/Missing or duplicate/);
    expect(() => prepare(supplementFixture(excerpt + excerpt))).toThrow(/Missing or duplicate/);
  });
  it.each(['### 別の節', '  ### 別の節', '##\t別の節', '別の節\n===', '別の節\n  ---  '])('別の見出しの混入を拒む %j', (other) => {
    expect(() => prepare(supplementFixture(excerpt + '\n' + other + '\n別の本文\n'))).toThrow(/boundaries/);
  });
  it('コード例の中の見出しを節の開始・重複・終了と取り違えない', () => {
    const example = '~~~md\n' + excerpt + '\n## ゲート起動の終了コードを保持する\n~~~\n';
    expect(() => prepare(supplementFixture(example))).toThrow(/Missing or duplicate/);
    const content = excerpt + '\n' + example + '\n実際の末尾\n';
    const prepared = prepare(supplementFixture(content));
    expect(prepared.files.get(testing).toString()).toContain(content + '\n## Changelog');
  });
  it('基準版のコード例の Changelog を無視し、閉じ忘れや変更履歴の重複を拒む', () => {
    const example = '~~~md\n## Changelog\n~~~';
    const prepared = prepare(supplementFixture(excerpt, example));
    expect(prepared.files.get(testing).toString()).toContain(example + '\n\n' + excerpt + '\n## Changelog');
    for (const intro of ['~~~md', '## Changelog']) {
      expect(() => prepare(supplementFixture(excerpt, intro))).toThrow(/original TESTING/);
    }
  });
  it('symlink経由のCLIでも計画・出力・実ファイル不一致を判定する', (ctx) => {
    ctx.skip(!FILE_SYMLINK.supported, FILE_SYMLINK.reason);
    const f = fixture(), cli = path.join(temp(), 'export-alias.mjs');
    fs.symlinkSync(fileURLToPath(new URL('./export-toolkit-templates.mjs', import.meta.url)), cli);
    const args = [cli, '--source', f.source, '--target', f.target, '--ref', f.ref, '--commit', f.commit];
    const plan = JSON.parse(execFileSync(process.execPath, args, { env, encoding: 'utf8' }));
    expect(plan.entries).toHaveLength(9);
    const reviewed = path.join(temp(), 'review.json');
    fs.writeFileSync(reviewed, JSON.stringify(plan));
    const applied = JSON.parse(execFileSync(process.execPath, [...args, '--apply', '--review-plan', reviewed], { env, encoding: 'utf8' }));
    expect(applied.changed).toHaveLength(9);
    put(f.target, 'docs-template/MASTER.md', 'later edit');
    const checked = spawnSync(process.execPath, [...args, '--check'], { env, encoding: 'utf8' });
    expect(checked.status).toBe(1);
    expect(JSON.parse(checked.stdout).mismatches).toContain('docs-template/MASTER.md');
  });

  it('呼び出し元HookのGit設定が別リポジトリを指していても対象rootだけを読む', () => {
    const f = fixture();
    vi.stubEnv('GIT_DIR', path.join(f.target, '.git'));
    vi.stubEnv('GIT_WORK_TREE', f.target);
    vi.stubEnv('GIT_CONFIG_COUNT', '1');
    vi.stubEnv('GIT_CONFIG_KEY_0', 'remote.origin.url');
    vi.stubEnv('GIT_CONFIG_VALUE_0', 'https://example.invalid/wrong');
    expect(prepare(f).provenance.source.commit).toBe(f.commit);
  });
  it('利用者の global / system Git 設定をどの OS でも読まない（Issue #573）', () => {
    // 検知器の実在確認: HOME / XDG を一時ディレクトリへ向け、そこに目印付きの global 設定を置く
    const home = temp(), marker = 'asddprobe.leaked';
    fs.writeFileSync(path.join(home, '.gitconfig'), `[asddprobe]\n\tleaked = global\n`);
    fs.mkdirSync(path.join(home, 'git'), { recursive: true });
    fs.writeFileSync(path.join(home, 'git', 'config'), `[asddprobe]\n\tleaked = xdg\n`);
    for (const key of ['HOME', 'USERPROFILE', 'XDG_CONFIG_HOME']) vi.stubEnv(key, home);
    const f = fixture();
    const list = (environment: NodeJS.ProcessEnv) =>
      execFileSync('git', ['config', '--list', '--show-origin'], { cwd: f.target, encoding: 'utf8', env: environment });
    // 陽性対照: 隔離しなければ目印が見える（見えなければこの検査は何も確かめていない）
    const plain = Object.fromEntries(Object.entries(process.env).filter(([key, value]) => !key.startsWith('GIT_') && value !== undefined));
    expect(list(plain)).toContain(marker);
    const isolated = list(gitEnvironment());
    expect(isolated).not.toContain(marker);
    // 残る由来は対象リポジトリの .git/config だけ。Git は cwd 相対の `file:.git/config` で出すので
    // 対象 root 基準で解決し、Windows の短縮名や区切りの差は実パスで吸収する
    const origins = isolated.split('\n').filter(Boolean).map(line => line.split('\t')[0]);
    expect(origins.length).toBeGreaterThan(0);
    const localConfig = fs.realpathSync(path.join(f.target, '.git', 'config'));
    for (const origin of origins) {
      expect(origin.startsWith('file:')).toBe(true);
      expect(fs.realpathSync(path.resolve(f.target, origin.slice('file:'.length)))).toBe(localConfig);
    }
  });
  it('既定の計画は書き込まず、承認した対象7文書と由来・ライセンスのみ出力する', () => {
    const f = fixture(), p = prepare(f);
    expect(fs.readFileSync(path.join(f.target, 'docs-template/MASTER.md'), 'utf8')).toBe('legacy MASTER\n');
    expect(verify(p).matches).toBe(false);
    expect(applyExport(p, p.review).changed).toHaveLength(9);
    expect(verify(p).matches).toBe(true);
    expect(fs.readFileSync(path.join(f.target, 'docs-template/SETUP_CURSOR.md'), 'utf8')).toBe('preserve legacy URL\n');
    expect(fs.existsSync(path.join(f.target, 'docs-template/.github'))).toBe(false);
    const provenance = JSON.parse(fs.readFileSync(path.join(f.target, 'docs-template/.template-source.json'), 'utf8'));
    expect(provenance.source).toMatchObject({ commit: f.commit, version: '0.90.0', license: 'Apache-2.0' });
    expect(fs.readFileSync(path.join(f.target, 'docs-template/SOURCE_LICENSE.txt'), 'utf8')).toBe('Apache-2.0 license fixture\n');
    const before = fs.statSync(path.join(f.target, 'docs-template/MASTER.md')).mtimeMs;
    const repeat = prepare(f); expect(applyExport(repeat, repeat.review).changed).toEqual([]);
    expect(fs.statSync(path.join(f.target, 'docs-template/MASTER.md')).mtimeMs).toBe(before);
  });
  it('未コミットのsource変更を混入させず、移動したrefと不一致SHAを拒否する', () => {
    const f = fixture(); put(f.source, `${f.prefix}/docs-template/MASTER.md`, 'uncommitted');
    const p = prepare(f); applyExport(p, p.review);
    expect(fs.readFileSync(path.join(f.target, 'docs-template/MASTER.md'), 'utf8')).toBe('source MASTER.md\n');
    git(f.source, 'add', '.'); git(f.source, 'commit', '-m', 'change'); git(f.source, 'tag', '-f', 'release-fixture');
    expect(() => prepare(f)).toThrow(/expected commit/);
  });
  it('計画後のtarget編集を拒否し、他の対象にも書き込まない', () => {
    const f = fixture(), p = prepare(f);
    put(f.target, 'docs-template/MASTER.md', 'hand edited');
    expect(() => applyExport(p, p.review)).toThrow(/changed after review/);
    expect(fs.existsSync(path.join(f.target, 'docs-template/01-context/PROJECT.md'))).toBe(false);
    expect(() => applyExport(prepare(f), p.review)).toThrow(/Reviewed plan differs/);
  });
  it('checkはsource由来ファイル・ライセンス・provenanceの改変を検出する', () => {
    const f = fixture(), p = prepare(f); applyExport(p, p.review);
    const checked = prepare(f);
    for (const file of ['MASTER.md', 'SOURCE_LICENSE.txt', '.template-source.json']) {
      const full = path.join(f.target, 'docs-template', file), bytes = fs.readFileSync(full);
      fs.writeFileSync(full, 'tampered');
      expect(verify(checked).mismatches).toContain(`docs-template/${file}`);
      fs.writeFileSync(full, bytes);
    }
    expect(verify(prepare(f)).matches).toBe(true);
  });
  it('出力開始後に後続ファイルが編集されても上書きしない', () => {
    const f = fixture(), p = prepare(f), rename = fs.renameSync.bind(fs);
    vi.spyOn(fs, 'renameSync').mockImplementation((from, to) => {
      rename(from, to);
      if (toPosixPath(String(to)).endsWith('/MASTER.md')) put(f.target, 'docs-template/01-context/PROJECT.md', 'concurrent edit');
    });
    expect(() => applyExport(p, p.review)).toThrow(/changed during export/);
    expect(fs.readFileSync(path.join(f.target, 'docs-template/01-context/PROJECT.md'), 'utf8')).toBe('concurrent edit');
    expect(fs.existsSync(path.join(f.target, 'docs-template/.template-source.json'))).toBe(false);
  });
  it('最後の出力後に先行ファイルが変わった場合も完了扱いにしない', () => {
    const f = fixture(), p = prepare(f), rename = fs.renameSync.bind(fs);
    vi.spyOn(fs, 'renameSync').mockImplementation((from, to) => {
      rename(from, to);
      if (toPosixPath(String(to)).endsWith('/.template-source.json')) put(f.target, 'docs-template/MASTER.md', 'concurrent edit');
    });
    expect(() => applyExport(p, p.review)).toThrow(/Export incomplete/);
    expect(verify(p).matches).toBe(false);
    expect(fs.readFileSync(path.join(f.target, 'docs-template/MASTER.md'), 'utf8')).toBe('concurrent edit');
  });
  it('sourceのsymlinkとtargetのsymlinkを出力前に拒否する', (ctx) => {
    ctx.skip(!FILE_SYMLINK.supported, FILE_SYMLINK.reason);
    const f = fixture();
    fs.unlinkSync(path.join(f.source, f.prefix, 'docs-template/MASTER.md'));
    fs.symlinkSync('/etc/hosts', path.join(f.source, f.prefix, 'docs-template/MASTER.md'));
    git(f.source, 'add', '.'); git(f.source, 'commit', '-m', 'symlink');
    // Node が symlink を作れても git が symlink（mode 120000）として保存するかは別（Windows は core.symlinks）
    expect(git(f.source, 'ls-files', '-s')).toMatch(/^120000 /m);
    expect(() => prepare({ ...f, ref: 'HEAD', commit: git(f.source, 'rev-parse', 'HEAD') })).toThrow(/non-file source/);
    fs.unlinkSync(path.join(f.target, 'docs-template/MASTER.md'));
    fs.symlinkSync('/etc/hosts', path.join(f.target, 'docs-template/MASTER.md'));
    expect(() => prepare(f)).toThrow(/symlink/);
  });
  it('無関係なoriginとレビュー内容の改変を拒否する', () => {
    const f = fixture(), p = prepare(f);
    expect(() => applyExport(p, { ...p.review, source: { ...p.review.source, commit: '0'.repeat(40) } })).toThrow(/Reviewed plan differs/);
    git(f.target, 'remote', 'set-url', 'origin', 'https://evil.example/feel-flow/ai-spec-driven-development.git');
    expect(() => prepare(f)).toThrow(/origin/);
  });
});
