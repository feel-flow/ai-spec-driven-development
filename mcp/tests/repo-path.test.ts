import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { mkdirSync, mkdtempSync, realpathSync, rmSync, symlinkSync, writeFileSync } from 'fs';
import { tmpdir } from 'os';
import path from 'path';
import { resolveRepoMarkdown, toRepoPath } from '../src/repo-path.js';

describe('toRepoPath', () => {
  it('Windows のパスでも区切りを / にする', () => {
    expect(toRepoPath('C:\\repo', 'C:\\repo\\docs-template\\MASTER.md', path.win32)).toBe('docs-template/MASTER.md');
  });

  it('POSIX のパスはそのまま相対にする', () => {
    expect(toRepoPath('/repo', '/repo/docs-template/MASTER.md', path.posix)).toBe('docs-template/MASTER.md');
  });
});

describe('resolveRepoMarkdown', () => {
  let base: string;
  let root: string;
  /** ファイルへの symlink を作れない環境（Windows の開発者モード無効など）では、理由を付けて skip する */
  let fileLinkError = '';

  beforeAll(() => {
    base = realpathSync(mkdtempSync(path.join(tmpdir(), 'mcp-repo-path-')));
    root = path.join(base, 'repo');
    mkdirSync(path.join(root, 'docs'), { recursive: true });
    mkdirSync(path.join(base, 'repo-other'));
    writeFileSync(path.join(root, 'docs', 'a.md'), 'inside');
    writeFileSync(path.join(root, '..notes.md'), 'inside');
    writeFileSync(path.join(root, '.env'), 'secret');
    writeFileSync(path.join(base, 'repo-other', 'b.md'), 'outside');
    // junction は Windows でも権限なしで作れる（他の OS では通常の symlink になる）
    symlinkSync(path.join(base, 'repo-other'), path.join(root, 'linked-dir'), 'junction');
    try {
      symlinkSync(path.join(base, 'repo-other', 'b.md'), path.join(root, 'to-outside.md'), 'file');
      symlinkSync(path.join(root, '.env'), path.join(root, 'to-env.md'), 'file');
      symlinkSync(path.join(root, 'docs', 'a.md'), path.join(root, 'to-inside.md'), 'file');
    } catch (error) {
      fileLinkError = `ファイルの symlink を作成できない: ${String(error)}`;
    }
  });

  afterAll(() => {
    rmSync(base, { recursive: true, force: true });
  });

  it.each(['docs/a.md', '..notes.md'])('root 配下の Markdown は実体のパスを返す: %s', (file) => {
    expect(resolveRepoMarkdown(root, file)).toBe(path.join(root, file));
  });

  it.each([
    ['存在しないファイル', 'docs/none.md'],
    ['Markdown 以外', '.env'],
    ['名前が root で始まる隣のディレクトリ', '../repo-other/b.md'],
    ['外を指すディレクトリのリンク配下', 'linked-dir/b.md'],
  ])('%sは null を返す', (_label, file) => {
    expect(resolveRepoMarkdown(root, file)).toBeNull();
  });

  it.for([
    ['外の Markdown を指すリンク', 'to-outside.md'],
    ['Markdown 以外を指すリンク', 'to-env.md'],
  ])('%sは null を返す', ([, file], ctx) => {
    ctx.skip(Boolean(fileLinkError), fileLinkError);
    expect(resolveRepoMarkdown(root, file)).toBeNull();
  });

  it('root 配下の Markdown を指すリンクは実体のパスを返す', (ctx) => {
    ctx.skip(Boolean(fileLinkError), fileLinkError);
    expect(resolveRepoMarkdown(root, 'to-inside.md')).toBe(path.join(root, 'docs', 'a.md'));
  });
});
