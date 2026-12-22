/*
 * AI 仕様駆動開発の文書を公開する MCP サーバー（stdio）
 * --------------------------------------------------------------
 * 公開するもの:
 *   - ツール（tools/list, tools/call）: addTool() で登録した一覧を SDK の McpServer.registerTool() に渡す
 *   - リソース（resources/list, resources/read）: 各 Markdown と 2 つの仮想索引（search-index, spec-index）
 *   - プロンプトは公開していない
 * ツールの追加: addTool(name, description, schemaDef, impl) を呼ぶ。引数には .describe() で説明を付ける
 * エラー: 不正な引数と impl の例外は、SDK が isError: true の結果に変換する
 * セキュリティ: 文書は必ず readRepoMarkdown で読む。リンクをたどった先が REPO_ROOT 配下にある Markdown だけを許す
 * 一覧、検索索引、用語集、spec は起動時に 1 回だけ作る。文書の変更を反映するには再起動が必要
 * （extract_section と Markdown の resources/read は、呼ばれるたびにファイルを読む）
 */
import { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';
import { StdioServerTransport } from '@modelcontextprotocol/sdk/server/stdio.js';
import { z } from 'zod';
import fs from 'fs';
import path from 'path';
import url from 'url';
import { EXCERPT_PADDING_CHARS, SPEC_STATUS, SpecStatus } from './constants.js';
import { SectionIndexEntry, SpecIndexResult, SpecRecordMeta, Glossary } from './types.js';
import { splitSections, parseFrontMatter, buildGlossary } from './utils.js';
import { resolveRepoMarkdown, toRepoPath } from './repo-path.js';

// ---------- Paths ----------
const __filename = url.fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const REPO_ROOT = path.resolve(__dirname, '..', '..');
const DOCS_ROOT = path.join(REPO_ROOT, 'docs');
const DOCS_TEMPLATE_ROOT = path.join(REPO_ROOT, 'docs-template');
const SPECS_DIR = path.join(DOCS_ROOT, 'specs');
const GLOSSARY_PATH = path.join(DOCS_TEMPLATE_ROOT, '06-reference', 'GLOSSARY.md');

// ---------- FS helpers ----------
/** 文書の読み取りはすべてここを通す。リポジトリの外と Markdown 以外は読まない。 */
const readRepoMarkdown = (file: string): string => {
  const abs = resolveRepoMarkdown(REPO_ROOT, file);
  if (!abs) throw new Error('File not found');
  return fs.readFileSync(abs, 'utf-8');
};
/** 起動時の索引作り用。読めない文書は空として扱い、サーバーの起動を止めない。 */
const readFileSafe = (p: string): string => { try { return readRepoMarkdown(toRepoPath(REPO_ROOT, p)); } catch { return ''; } };
const listMarkdown = (dir: string): string[] => {
  if (!fs.existsSync(dir)) return [];
  const out: string[] = [];
  for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, e.name);
    if (e.isDirectory()) out.push(...listMarkdown(full));
    else if (e.isFile() && e.name.toLowerCase().endsWith('.md')) out.push(full);
  }
  return out;
};

// ---------- Markdown section splitting ----------
// splitSections is imported from ./utils.js

// ---------- Build indexes ----------
const MD_FILES = [path.join(REPO_ROOT, 'README.md'), path.join(REPO_ROOT, 'ai_spec_driven_development.md'), ...listMarkdown(DOCS_ROOT), ...listMarkdown(DOCS_TEMPLATE_ROOT)].filter(f => fs.existsSync(f));
const buildSearchIndex = (files: string[]): SectionIndexEntry[] => files.flatMap(f => {
  const rel = toRepoPath(REPO_ROOT, f);
  const text = readFileSafe(f);
  const sections = splitSections(text);
  if (!sections.length) return [{ file: rel, title: path.basename(f), content: text }];
  return sections.map(s => ({ file: rel, title: s.title || path.basename(f), content: s.content }));
});
const SEARCH_INDEX = buildSearchIndex(MD_FILES);

// ---------- Front matter parsing ----------
// parseScalar and parseFrontMatter are imported from ./utils.js

const buildSpecIndex = (): SpecIndexResult => {
  if (!fs.existsSync(SPECS_DIR)) return { specs: [], errors: [] };
  const files = listMarkdown(SPECS_DIR);
  const seen = new Set<string>();
  const specs: SpecRecordMeta[] = []; const errors: SpecIndexResult['errors'] = [];
  for (const f of files) {
    const { meta, body } = parseFrontMatter(readFileSafe(f));
    const rel = toRepoPath(REPO_ROOT, f);
    const spec: SpecRecordMeta = { ...(meta as Record<string, unknown>), file: rel, body };
    const errs: string[] = [];
    const status = typeof spec.status === 'string' ? spec.status : undefined;
    if (!spec.specId) errs.push('MISSING_specId');
    if (spec.specId && seen.has(spec.specId)) errs.push('DUPLICATE_specId');
    if (spec.specId) seen.add(spec.specId);
    if (!spec.title) errs.push('MISSING_title');
    if (!status) errs.push('MISSING_status');
    if (status && !SPEC_STATUS.includes(status as SpecStatus)) errs.push('INVALID_status');
    if (!spec.version) errs.push('MISSING_version');
    if (errs.length) errors.push({ file: rel, specId: (spec.specId as string) || null, errors: errs });
    specs.push(spec);
  }
  return { specs, errors };
};
const SPEC_INDEX = buildSpecIndex();

// ---------- Glossary ----------
// buildGlossary is imported from ./utils.js
let GLOSSARY: Glossary = fs.existsSync(GLOSSARY_PATH) ? buildGlossary(readFileSafe(GLOSSARY_PATH)) : {};

// ---------- Resource + Tool registries ----------
interface ResourceEntry { id: string; uri: string; mimeType: string; description: string; }
const RESOURCES: ResourceEntry[] = [
  ...MD_FILES.map(f => ({ id: toRepoPath(REPO_ROOT, f), uri: url.pathToFileURL(f).href, mimeType: 'text/markdown', description: 'Project documentation markdown' })),
  { id: 'virtual/search-index', uri: 'mcp://ai-spec-driven-development/search-index', mimeType: 'application/json', description: 'In-memory search index' },
  { id: 'virtual/spec-index', uri: 'mcp://ai-spec-driven-development/spec-index', mimeType: 'application/json', description: 'Specification metadata index' }
];

type ToolImpl = (args: Record<string, unknown>) => Promise<unknown>;
interface ToolMeta { name: string; description: string; schema: z.ZodObject<any>; impl: ToolImpl; }

const tools: ToolMeta[] = [];
const addTool = (name: string, description: string, schemaDef: Record<string, z.ZodTypeAny>, impl: ToolImpl) => {
  tools.push({ name, description, schema: z.object(schemaDef), impl });
};

addTool('search', 'Search the documentation (README.md, ai_spec_driven_development.md, docs/ and docs-template/) section by section, split at level-2 headings. The query is matched as one substring and is not split into words, so pass a short term rather than a sentence. Returns { file, title, score, excerpt } per section, title matches first, or an empty list. The excerpt is only the text around the first match in the body, and is empty when only the title matches: pass the file and title to extract_section to read more. A title equal to the file name stands for the text before the first level-2 heading, and the file name alone can match: read that text with an empty heading.', {
  query: z.string().min(1).describe('Search keyword (case-insensitive substring)'),
  limit: z.number().int().min(1).max(20).default(5).describe('Max results')
}, async ({ query, limit }) => {
  const q = String(query).toLowerCase();
  const lim = Number(limit);
  return SEARCH_INDEX.map(i => {
    const titleLc = i.title.toLowerCase(); const contentLc = i.content.toLowerCase();
    const score = (titleLc.includes(q) ? 3 : 0) + (contentLc.includes(q) ? 1 : 0);
    if (!score) return null;
    const pos = contentLc.indexOf(q);
    const excerpt = pos >= 0 ? i.content.slice(Math.max(0, pos - EXCERPT_PADDING_CHARS), pos + q.length + EXCERPT_PADDING_CHARS) : '';
    return { file: i.file, title: i.title, score, excerpt };
  }).filter(Boolean).sort((a, b) => (b!.score - a!.score)).slice(0, lim);
});

addTool('extract_section', 'Return one level-2 section of a markdown file, including its deeper headings. Take the file path from search or list_docs. The heading must match in full and is case-sensitive; an empty heading returns the text before the first level-2 heading, or null when the file starts with that heading. When several sections share a heading, only the first is returned. Returns { title, content }, or null when no heading matches. Fails when the file does not exist in this repository or is not markdown. A line starting with "## " inside a code block also ends the section, so the content can stop early. Level-3 and deeper headings cannot be requested on their own.', {
  file: z.string().describe('Repository-relative markdown path, e.g. docs-template/MASTER.md'),
  heading: z.string().describe("Exact heading text after '## '")
}, async ({ file, heading }) => {
  const sections = splitSections(readRepoMarkdown(String(file)));
  const found = sections.find(s => s.title.trim() === String(heading).trim());
  return found ? { title: found.title, content: found.content } : null;
});

addTool('glossary_lookup', 'Look up one term in docs-template/06-reference/GLOSSARY.md. The term must match in full, ignoring case, and without the note in parentheses that some glossary headings end with: pass API, not API (Application Programming Interface). Returns { term, definition }, or null when nothing matches. Use search for a partial term.', { term: z.string().describe('Term to look up') }, async ({ term }) => {
  const key = Object.keys(GLOSSARY).find(k => k.toLowerCase() === String(term).toLowerCase());
  return key ? { term: key, definition: GLOSSARY[key] } : null;
});

addTool('list_docs', 'List the indexed markdown files: README.md, ai_spec_driven_development.md, docs/ and docs-template/. The optional prefix is case-sensitive and matches the start of the path. Returns paths relative to the repository root, with no titles or content, or an empty list when nothing matches.', { prefix: z.string().optional().describe('Path prefix filter, e.g. docs-template/02-design/') }, async ({ prefix }) => {
  const rels = MD_FILES.map(f => toRepoPath(REPO_ROOT, f));
  return prefix ? rels.filter(r => r.startsWith(String(prefix))) : rels;
});

addTool('spec_lookup', 'Return one specification from docs/specs by its front matter specId. The ID must match in full, ignoring case. Returns { meta, body }, or null when there is no such spec. Use spec_search first when the specId is unknown.', { specId: z.string().min(1).describe('Spec ID, e.g. ASDD-AUTH-001') }, async ({ specId }) => {
  const s = SPEC_INDEX.specs.find(sp => (sp.specId || '').toLowerCase() === String(specId).toLowerCase());
  if (!s) return null; const { body, ...meta } = s; return { meta, body };
});

addTool('spec_search', 'Find specifications in docs/specs by title, tags or a one-line summary. The query is matched as one substring. The body and summaries written over several lines are not searched: when nothing matches, try search as well. Returns { specId, title, status, score } per match, or an empty list. Use spec_lookup to read the body.', {
  query: z.string().min(1).describe('Search keyword (case-insensitive substring)'),
  limit: z.number().int().min(1).max(20).default(5).describe('Max results')
}, async ({ query, limit }) => {
  const q = String(query).toLowerCase(); const lim = Number(limit);
  return SPEC_INDEX.specs.map(s => {
    const title = (s.title || '').toLowerCase();
    const summary = (s.summary || '').toLowerCase();
    const tags = Array.isArray(s.tags) ? s.tags.join(' ').toLowerCase() : '';
    const score = [title, summary, tags].reduce((acc, part) => acc + (part.includes(q) ? 1 : 0), 0);
    if (!score) return null; return { specId: s.specId, title: s.title, status: s.status, score };
  }).filter(Boolean).sort((a, b) => (b!.score - a!.score)).slice(0, lim);
});

// ---------- Server init ----------
const mcp = new McpServer({ name: 'ai-spec-driven-development-mcp', version: '0.3.0' }, { capabilities: { logging: {} } });

// ---------- Standard handlers (tools/*, resources/*) ----------
const readResource = (res: ResourceEntry): string => {
  if (res.id === 'virtual/search-index') return JSON.stringify(SEARCH_INDEX, null, 2);
  if (res.id === 'virtual/spec-index') return JSON.stringify({ generatedAt: new Date().toISOString(), ...SPEC_INDEX }, null, 2);
  return readRepoMarkdown(res.id);
};

for (const t of tools) {
  // 引数の検証と、例外から isError への変換は SDK が行う。
  // 結果は全件を JSON で本文に入れる（structuredContent を読まないクライアントでも使えるように）。
  mcp.registerTool(t.name, { description: t.description, inputSchema: t.schema.shape }, async (args: Record<string, unknown>) => ({
    content: [{ type: 'text' as const, text: JSON.stringify(await t.impl(args), null, 2) }]
  }));
}

for (const r of RESOURCES) {
  mcp.registerResource(r.id, r.uri, { mimeType: r.mimeType, description: r.description }, async () => ({
    contents: [{ uri: r.uri, mimeType: r.mimeType, text: readResource(r) }]
  }));
}

// ---------- Check mode ----------
if (process.argv.includes('--check')) {
  console.error(`Indexed files=${MD_FILES.length} sections=${SEARCH_INDEX.length} specs=${SPEC_INDEX.specs.length} errors=${SPEC_INDEX.errors.length} glossaryTerms=${Object.keys(GLOSSARY).length}`);
  process.exit(0);
}

// ---------- Start server ----------
const transport = new StdioServerTransport();
await mcp.connect(transport);
console.error('[mcp] server started (stdio)');
