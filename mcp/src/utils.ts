/**
 * Pure utility functions for the MCP server.
 * Extracted for testability — no side effects, no file I/O.
 */
import { MAX_FENCE_INDENT, MIN_FENCE_LENGTH } from './constants.js';
import { SectionIndexEntry, Glossary } from './types.js';

/** コードブロックの開始・終了の行。1: 行頭の空白とリスト記号、2: ブロックの記号、3: 残り */
const FENCE_LINE = new RegExp(
  `^( {0,${MAX_FENCE_INDENT}}(?:(?:[-*+]|\\d{1,9}[.)]) +)*)(\`{${MIN_FENCE_LENGTH},}|~{${MIN_FENCE_LENGTH},})(.*)$`
);

/** 開いているコードブロック。itemIndent は、リスト記号と同じ行で始まったときの項目の字下げ（文字）。それ以外は 0 */
interface OpenFence { marker: string; itemIndent: number }

/**
 * 1 行読んだ後に開いているコードブロックを返す。ブロックの外なら null。
 * 引用は追わない。リストは、記号と同じ行で始まるブロックだけを追い、項目が終わればブロックも閉じる。
 * それ以外の閉じ忘れは、文書の末尾までブロックの中とみなす。
 */
const nextFence = (open: OpenFence | null, line: string): OpenFence | null => {
  const m = line.match(FENCE_LINE);
  const itemEnded = open !== null && line.trim() !== '' && line.search(/\S/) < open.itemIndent;
  if (open && !itemEnded) {
    const closes = m && !m[1].trim() && m[2][0] === open.marker[0] && m[2].length >= open.marker.length && !m[3].trim();
    return closes ? null : open;
  }
  // ` の開始行には、後ろに ` を書けない（```x``` は文中のコード）
  if (!m || (m[2][0] === '`' && m[3].includes('`'))) return null;
  return { marker: m[2], itemIndent: m[1].trim() ? m[1].length : 0 };
};

/** Markdown をレベル 2 の見出しで分ける。コードブロックの中の行は見出しとみなさない。 */
export const splitSections = (markdown: string): SectionIndexEntry[] => {
  const lines = markdown.split(/\r?\n/);
  const sections: SectionIndexEntry[] = [];
  let current: { title: string; buf: string[] } = { title: '', buf: [] };
  let fence: OpenFence | null = null;
  for (const line of lines) {
    fence = nextFence(fence, line);
    if (!fence && line.startsWith('## ')) {
      if (current.title || current.buf.length) sections.push({ file: '', title: current.title, content: current.buf.join('\n') });
      current = { title: line.slice(3).trim(), buf: [] };
    } else current.buf.push(line);
  }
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
  const FRONT = '---';
  if (!raw.startsWith(FRONT)) return { meta: {}, body: raw };
  const lines = raw.split(/\r?\n/);
  let i = 1; const metaLines: string[] = [];
  while (i < lines.length && lines[i] !== FRONT) { metaLines.push(lines[i]); i++; }
  if (i === lines.length) return { meta: {}, body: raw };
  const body = lines.slice(i + 1).join('\n');
  const meta: Record<string, unknown> = {};
  let current: string | null = null;
  for (let n = 0; n < metaLines.length; n++) {
    const l = metaLines[n];
    if (!l.trim()) continue;
    const m = l.match(/^([A-Za-z0-9_]+):\s*(.*)$/);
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
