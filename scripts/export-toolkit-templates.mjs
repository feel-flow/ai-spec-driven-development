#!/usr/bin/env node
// ff-dev-toolkit正本の固定Gitオブジェクトから、レビューした対象だけを一方向に出力する。
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { createRequire } from 'node:module';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

export const FILES = Object.freeze([
  'MASTER.md', '01-context/PROJECT.md', '02-design/DOMAIN.md',
  '02-design/ARCHITECTURE.md', '03-implementation/PATTERNS.md',
  '04-quality/TESTING.md', '05-operations/DEPLOYMENT.md',
]);
const PREFIX = 'plugins/ff-dev-toolkit';
const METADATA = '.template-source.json';
const LICENSE = 'SOURCE_LICENSE.txt';
const hash = value => crypto.createHash('sha256').update(value).digest('hex');
const json = value => `${JSON.stringify(value, null, 2)}\n`;
const assert = (condition, message) => { if (!condition) throw new Error(message); };
// Issue #573: Git が文書化する「この階層の設定を読まない」値。Git for Windows は /dev/null を内部で nul に読み替える。
// Windows の Git は NUL を `unable to access 'NUL': Invalid argument` で拒否するので OS で切り替えない。
const NULL_GIT_CONFIG = '/dev/null';
// Hookから渡るGit設定で別リポジトリやURL書換えを参照しない。ネットワーク操作は行わない。
// system の遮断（GIT_CONFIG_NOSYSTEM=1 ＋ GIT_CONFIG_SYSTEM=/dev/null）は scripts/git-fixture-env.ts と共通。
// global は本スクリプトでは読まない（/dev/null）が、fixture 側は identity 用の専用ファイルを渡す。
// .mjs から .ts は import できないため、system の遮断を変えるときは両方を揃える。
export const gitEnvironment = () => ({ ...Object.fromEntries(Object.entries(process.env).filter(([key]) => !key.startsWith('GIT_'))),
  GIT_CONFIG_GLOBAL: NULL_GIT_CONFIG, GIT_CONFIG_SYSTEM: NULL_GIT_CONFIG, GIT_CONFIG_NOSYSTEM: '1' });
const git = (cwd, ...args) => execFileSync('git', args, { cwd, env: gitEnvironment(), stdio: ['ignore', 'pipe', 'pipe'], maxBuffer: 16 * 1024 * 1024 });
const gitText = (cwd, ...args) => git(cwd, ...args).toString('utf8').trim();
function repository(root, name) {
  root = fs.realpathSync(root);
  assert(fs.realpathSync(gitText(root, 'rev-parse', '--show-toplevel')) === root, 'Use a repository root');
  const origin = gitText(root, 'remote', 'get-url', 'origin');
  const escaped = name.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  assert(new RegExp(`^(?:https://|git@|ssh://git@)github\\.com[/:]feel-flow/${escaped}(?:\\.git)?/?$`).test(origin), `Unexpected ${name} origin`);
  return root;
}
function targetFile(root, relative) {
  let current = root;
  for (const part of ['docs-template', ...relative.split('/')]) {
    current = path.join(current, part);
    const stat = fs.lstatSync(current, { throwIfNoEntry: false });
    assert(!stat?.isSymbolicLink(), `Output symlink is not allowed: ${relative}`);
  }
  return current;
}
function currentHash(root, relative) {
  const filename = targetFile(root, relative);
  const stat = fs.lstatSync(filename, { throwIfNoEntry: false });
  assert(!stat || stat.isFile(), `Output is not a regular file: ${relative}`);
  return stat ? hash(fs.readFileSync(filename)) : null;
}
function blob(source, commit, relative) {
  const entry = gitText(source, 'ls-tree', commit, '--', relative);
  assert(/^100(?:644|755) blob [0-9a-f]+\t/.test(entry), `Missing or non-file source: ${relative}`);
  return git(source, 'show', `${commit}:${relative}`);
}
// #625: 直接配布版 1.5.0 へゲート評価の節だけを取り込む。通常の一括出力は変更しない。
function addGateEvaluation(files, source, revision) {
  assert(/^(?:[0-9a-f]{40}|[0-9a-f]{64})$/.test(revision), 'Provide the full testing supplement commit');
  assert(gitText(source, 'rev-parse', '--verify', revision + '^{commit}') === revision, 'Expected a supplement commit');
  const name = '04-quality/TESTING.md';
  const path = PREFIX + '/docs-template/' + name;
  const base = files.get(name).toString('utf8');
  const updated = blob(source, revision, path).toString('utf8');
  const section = '検査を絞った効果と検出力を確かめる';
  // 通常の一括出力は Node.js 単体で動くよう、節を追加するときだけ読み込む。
  const MarkdownIt = createRequire(import.meta.url)('markdown-it');
  const parser = new MarkdownIt('commonmark');
  function headings(text) {
    const tokens = parser.parse(text, {});
    return tokens.flatMap((token, i) => token.type === 'heading_open' && token.level === 0
      ? [{ tag: token.tag, text: tokens[i + 1].content, line: token.map[0] }] : []);
  }
  const original = headings(base), titles = headings(updated);
  const matches = title => title.text === section;
  assert(!original.some(matches) && titles.filter(matches).length === 1, 'Missing or duplicate testing section');
  const index = titles.findIndex(matches);
  const start = titles[index], end = titles[index + 1];
  assert(start.tag === 'h3' && end?.tag === 'h2' && end.text === 'ゲート起動の終了コードを保持する',
    'Unexpected testing section boundaries');
  const lines = updated.split('\n').slice(start.line, end.line);
  assert(lines[0] === '### ' + section && lines.slice(1).join('').trim(), 'Incomplete testing section');
  const excerpt = lines.join('\n').trimEnd() + '\n';
  const previous = 'version: "1.5.0"';
  const changelogs = original.filter(title => title.tag === 'h2' && title.text === 'Changelog');
  const output = base.split('\n');
  assert(base.startsWith('---\ntitle: "TESTING"\n' + previous + '\n') &&
    base.includes('\nupdated: "2026-10-17"\nchangeImpact: "medium"\n---\n') &&
    changelogs.length === 1 && output[changelogs[0].line] === '## Changelog', 'Expected the original TESTING 1.5.0 structure');
  const note = '### [1.6.0] - 2026-12-14\n\n- 直接配布版では、検査範囲を絞った効果と検出力を確かめる節を ff-dev-toolkit の更新から取り込んだ。\n';
  output.splice(changelogs[0].line, 1, excerpt, '## Changelog', '', note.trimEnd());
  const result = output.join('\n').replace(previous, 'version: "1.6.0"')
    .replace('updated: "2026-10-17"', 'updated: "2026-12-14"');
  files.set(name, Buffer.from(result));
  return { [name]: { commit: revision, section, baseSha256: hash(base), sectionSha256: hash(excerpt) } };
}
export function prepare({ source, target, ref, commit, testingSupplement }) {
  assert(typeof ref === 'string' && ref && !ref.startsWith('-') && !/[\x00-\x20]/.test(ref), 'A source ref or tag is required');
  assert(typeof commit === 'string' && /^(?:[0-9a-f]{40}|[0-9a-f]{64})$/.test(commit), 'Provide the full expected source commit');
  source = repository(source, 'feelflow-plugins');
  target = repository(target, 'ai-spec-driven-development');
  assert(source !== target, 'Source and target must differ');
  const resolved = gitText(source, 'rev-parse', '--verify', `${ref}^{commit}`);
  assert(resolved === commit, 'Source ref no longer resolves to the expected commit');
  const plugin = JSON.parse(blob(source, commit, `${PREFIX}/.claude-plugin/plugin.json`).toString('utf8'));
  assert(plugin.name === 'ff-dev-toolkit' && typeof plugin.version === 'string' && typeof plugin.license === 'string', 'Invalid source plugin metadata');
  const files = new Map(FILES.map(name => [name, blob(source, commit, `${PREFIX}/docs-template/${name}`)]));
  files.set(LICENSE, blob(source, commit, `${PREFIX}/LICENSE`));
  const supplements = testingSupplement === undefined ? null : addGateEvaluation(files, source, testingSupplement);
  const provenance = {
    schemaVersion: 1,
    source: { repository: 'feel-flow/feelflow-plugins', ref, commit, plugin: 'ff-dev-toolkit', version: plugin.version, license: plugin.license },
    // これはGit由来の証拠であり、Releaseの公開や配布完了を証明するフィールドではない。
    files: Object.fromEntries([...files].map(([name, value]) => [name, hash(value)])),
    ...(supplements && { supplements }),
  };
  files.set(METADATA, Buffer.from(json(provenance)));
  const entries = [...files].map(([name, value]) => ({ path: `docs-template/${name}`, before: currentHash(target, name), after: hash(value) }));
  return { target, files, provenance, review: { schemaVersion: 1, source: provenance.source, ...(supplements && { supplements }), entries } };
}
export function verify(prepared) {
  const mismatches = prepared.review.entries.filter(entry => currentHash(prepared.target, entry.path.slice('docs-template/'.length)) !== entry.after).map(entry => entry.path);
  const { source, supplements } = prepared.provenance;
  return { matches: mismatches.length === 0, mismatches, source, ...(supplements && { supplements }) };
}
export function applyExport(prepared, reviewed) {
  assert(JSON.stringify(reviewed) === JSON.stringify(prepared.review), 'Reviewed plan differs from source or target; inspect a fresh plan before applying');
  // 全対象の現在値を再照合してから書く。計画後の利用者編集は上書きしない。
  for (const entry of prepared.review.entries) {
    assert(currentHash(prepared.target, entry.path.slice('docs-template/'.length)) === entry.before, `Target changed after review: ${entry.path}`);
  }
  const changed = [];
  for (const [name, bytes] of prepared.files) {
    const entry = prepared.review.entries.find(candidate => candidate.path === `docs-template/${name}`);
    const beforeWrite = currentHash(prepared.target, name);
    if (beforeWrite === entry.after) continue;
    assert(beforeWrite === entry.before, `Target changed during export: ${entry.path}`);
    const destination = targetFile(prepared.target, name);
    fs.mkdirSync(path.dirname(destination), { recursive: true });
    const temporary = `${destination}.${process.pid}.export-tmp`;
    let written = false;
    try {
      fs.writeFileSync(temporary, bytes, { flag: 'wx' });
      written = true;
      assert(currentHash(prepared.target, name) === entry.before, `Target changed during export: ${entry.path}`);
      fs.renameSync(temporary, destination);
    } finally {
      if (written) fs.rmSync(temporary, { force: true });
    }
    changed.push(`docs-template/${name}`);
  }
  const result = verify(prepared);
  assert(result.matches, `Export incomplete; current output differs: ${result.mismatches.join(', ')}`);
  return { changed, source: prepared.provenance.source };
}
export function main(args) {
  const options = { target: process.cwd() };
  let mode = 'plan', reviewPath;
  for (let i = 0; i < args.length; i++) {
    const flag = args[i];
    if (['--source', '--target', '--ref', '--commit', '--review-plan', '--testing-supplement'].includes(flag)) {
      const value = args[++i];
      assert(value && !value.startsWith('--'), `${flag} requires a value`);
      if (flag === '--review-plan') reviewPath = value;
      else if (flag === '--testing-supplement') options.testingSupplement = value;
      else options[flag.slice(2)] = value;
    } else if (['--apply', '--check'].includes(flag)) {
      assert(mode === 'plan', 'Choose --apply or --check');
      mode = flag.slice(2);
    } else throw new Error(`Unknown flag: ${flag}`);
  }
  assert(options.source, '--source is required');
  assert(mode === 'apply' ? reviewPath : !reviewPath, '--review-plan is required only with --apply');
  const prepared = prepare(options);
  const result = mode === 'check' ? verify(prepared) : mode === 'apply' ? applyExport(prepared, JSON.parse(fs.readFileSync(reviewPath, 'utf8'))) : prepared.review;
  process.stdout.write(json(result));
  return mode === 'check' && !result.matches ? 1 : 0;
}
// Node.jsはimport先を実パスへ解決する。/tmp別名やsymlink入口でもCLIを実行する。
if (process.argv[1] && fs.realpathSync(process.argv[1]) === fileURLToPath(import.meta.url)) {
  try { process.exitCode = main(process.argv.slice(2)); }
  catch (error) {
    // Gitのstderrには認証やローカル情報が含まれうるため転記しない。
    process.stderr.write(`Template export: ${error.status !== undefined ? 'Git operation failed; no source was verified' : error.message}\n`);
    process.exitCode = 1;
  }
}
