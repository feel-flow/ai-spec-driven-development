/**
 * Pure utility functions for the MCP server.
 * Extracted for testability — no side effects, no file I/O.
 */
import { MAX_FENCE_INDENT, MIN_FENCE_LENGTH } from './constants.js';
import { SectionIndexEntry, Glossary } from './types.js';

const FENCE_LINE = new RegExp(`^ {0,${MAX_FENCE_INDENT}}(\`{${MIN_FENCE_LENGTH},}|~{${MIN_FENCE_LENGTH},})(.*)$`);

/**
 * 1 行読んだ後に開いているコードブロックの開始記号を返す。ブロックの外なら null。
 * 引用とリストの入れ物は追わない。閉じ忘れや、リスト記号と同じ行で始まるブロックがあると、
 * 以後は次に対になる行（無ければ文書の末尾）までブロックの中とみなす。
 */
const nextFence = (open: string | null, line: string): string | null => {
  const m = line.match(FENCE_LINE);
  if (!m) return open;
  const [, marker, rest] = m;
  if (open) {
    const closes = marker[0] === open[0] && marker.length >= open.length && !rest.trim();
    return closes ? null : open;
  }
  // ` の開始行には、後ろに ` を書けない（```x``` は文中のコード）
  return marker[0] === '`' && rest.includes('`') ? null : marker;
};

/** Split markdown into level-2 heading sections. Lines inside fenced code blocks are not headings. */
export const splitSections = (markdown: string): SectionIndexEntry[] => {
  const lines = markdown.split(/\r?\n/);
  const sections: SectionIndexEntry[] = [];
  let current: { title: string; buf: string[] } = { title: '', buf: [] };
  let fence: string | null = null;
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
