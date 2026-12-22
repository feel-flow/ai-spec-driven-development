/**
 * Pure utility functions for the MCP server.
 * Extracted for testability — no side effects, no file I/O.
 */
import MarkdownIt from 'markdown-it';
import { SectionIndexEntry, Glossary } from './types.js';

// 見出しの行番号だけが要るので、ブロックの解析だけを使う。
// 改行をそろえる normalize も外す。単独の CR まで改行に数えるので、splitSections の行番号とずれる。
// html: true は HTML の出力ではなく、コメントなどの HTML ブロックの中を見出しやコードブロックと読まないための指定。
const blockParser = new MarkdownIt({ html: true });
blockParser.core.ruler.enableOnly(['block']);

const FRONT_MATTER_MARK = '---';

/** front matter のキーの行。1: キー、2: 値 */
const META_LINE = /^([A-Za-z0-9_]+):\s*(.*)$/;

const isHeadingLine = (line: string): boolean => line.startsWith('## ');

/** front matter を閉じる行の番号を返す。front matter が無ければ -1 */
const findFrontMatterEnd = (lines: string[]): number => (
  lines[0].startsWith(FRONT_MATTER_MARK) ? lines.indexOf(FRONT_MATTER_MARK, 1) : -1
);

/**
 * レベル 2 の見出しのうち、行頭の「## 」で始まるものの行番号を返す。
 * コードブロックやリスト項目の範囲は CommonMark の規則で決まり、正規表現では追いきれないので markdown-it に任せる。
 *
 * front matter は Markdown ではなく、値の中の ``` や <!-- が本文まで続くと読まれるので、行数を変えずに空行にして渡す。
 * --- は区切り線にも使うので、本文を front matter と取り違えても見出しを落とさないようにする:
 * キーが 1 つも無ければ front matter とみなさず、範囲の中でも「## 」の行は残す（YAML のコメントも見出しになる）。
 */
const findHeadingLines = (lines: string[]): Set<number> => {
  const frontMatterEnd = findFrontMatterEnd(lines);
  const hasFrontMatter = lines.some((line, i) => i < frontMatterEnd && META_LINE.test(line));
  const body = hasFrontMatter ? lines.map((line, i) => (i <= frontMatterEnd && !isHeadingLine(line) ? '' : line)) : lines;
  return new Set(
    blockParser.parse(body.join('\n'), {})
      .filter(token => token.type === 'heading_open' && token.tag === 'h2' && token.level === 0)
      .flatMap(token => token.map?.slice(0, 1) ?? [])
      .filter(line => isHeadingLine(lines[line])),
  );
};

/** Markdown をレベル 2 の見出しで分ける。コードブロックの中の行は見出しとみなさない。 */
export const splitSections = (markdown: string): SectionIndexEntry[] => {
  const lines = markdown.split(/\r?\n/);
  const headings = findHeadingLines(lines);
  const sections: SectionIndexEntry[] = [];
  let current: { title: string; buf: string[] } = { title: '', buf: [] };
  lines.forEach((line, i) => {
    if (headings.has(i)) {
      if (current.title || current.buf.length) sections.push({ file: '', title: current.title, content: current.buf.join('\n') });
      current = { title: line.slice(3).trim(), buf: [] };
    } else current.buf.push(line);
  });
  if (current.title || current.buf.length) sections.push({ file: '', title: current.title, content: current.buf.join('\n') });
  return sections;
};

/** Parse a YAML-like scalar value. */
export const parseScalar = (val: string): unknown => {
  const t = val.trim();
  if (t === '[]') return [];
  if (/^\[.*\]$/.test(t)) return t.slice(1, -1).split(',').map(s => s.trim()).filter(Boolean);
  if (/^(true|false)$/.test(t)) return t === 'true';
  if (/^[0-9]+$/.test(t)) return Number(t);
  return t;
};

/** 複数行の値の開始記号。値がこの記号だけのときに限る（`> text` は 1 行の値） */
const BLOCK_SCALAR = /^([>|])[+-]?$/;

/**
 * 複数行の値を start 行目から読む。行頭に空白のない行（次のキー）の手前で終わる。
 * `>` は行を空白でつなぎ、空行を改行にする。`|` は改行と字下げを残す。
 * 前後の空行は、`+` / `-` の指定によらず落とす。
 */
const readBlockScalar = (lines: string[], start: number, folded: boolean): { value: string; next: number } => {
  let next = start;
  while (next < lines.length && !/^\S/.test(lines[next])) next++;
  const block = lines.slice(start, next);
  const indent = Math.min(...block.filter(l => l.trim()).map(l => l.search(/\S/)));
  const text = block.map(l => (folded ? l.trim() : l.slice(indent).trimEnd())).join('\n').replace(/^\n+|\n+$/g, '');
  return { value: folded ? text.replace(/\n+/g, nl => nl.slice(1) || ' ') : text, next };
};

/** Parse YAML-ish front matter from a markdown string. */
export const parseFrontMatter = (raw: string): { meta: Record<string, unknown>; body: string } => {
  const lines = raw.split(/\r?\n/);
  const end = findFrontMatterEnd(lines);
  if (end === -1) return { meta: {}, body: raw };
  const metaLines = lines.slice(1, end);
  const body = lines.slice(end + 1).join('\n');
  const meta: Record<string, unknown> = {};
  let current: string | null = null;
  for (let n = 0; n < metaLines.length; n++) {
    const l = metaLines[n];
    if (!l.trim()) continue;
    const m = l.match(META_LINE);
    if (m) {
      current = m[1];
      const v = m[2];
      const block = v.trim().match(BLOCK_SCALAR);
      if (block) {
        const { value, next } = readBlockScalar(metaLines, n + 1, block[1] === '>');
        meta[current] = value;
        n = next - 1;
      } else meta[current] = v === '' ? '' : parseScalar(v);
    } else if (/^\s+-\s+/.test(l) && current) {
      const arr = Array.isArray(meta[current]) ? [...(meta[current] as unknown[])] : [];
      arr.push(l.replace(/^\s+-\s+/, '').trim());
      meta[current] = arr;
    }
  }
  return { meta, body };
};

/** Build a glossary map from GLOSSARY.md content. */
export const buildGlossary = (md: string): Glossary => {
  const res: Glossary = {};
  const lines = md.split(/\r?\n/);
  for (const line of lines) {
    const m = line.match(/^[-*]\s+([^:]+):\s*(.+)$/); if (m) res[m[1].trim()] = m[2].trim();
  }
  for (let i = 0; i < lines.length; i++) {
    const h = lines[i]; const hm = h.match(/^###\s+(.+?)\s*$/); if (!hm) continue;
    const raw = hm[1].trim(); const term = raw.replace(/\s*\(.+\)\s*$/, '').trim();
    let j = i + 1; const buf: string[] = [];
    while (j < lines.length && lines[j].trim() === '') j++;
    while (j < lines.length) { const l = lines[j]; if (/^#{1,6}\s/.test(l) || /^---+$/.test(l) || /^\|/.test(l) || !l.trim()) break; buf.push(l.trim()); j++; }
    if (term && buf.length && !res[term]) res[term] = buf.join(' ');
  }
  return res;
};
