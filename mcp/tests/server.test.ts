/**
 * README が案内する起動先（dist/index.js）を SDK の標準クライアントで stdio 起動して確かめる。
 * `npm test` では `pretest` が先に dist をビルドする。`npm run test:watch` や `npx vitest` では走らないので、先にビルドする。
 */
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { cpSync, existsSync, mkdirSync, mkdtempSync, rmSync, symlinkSync, writeFileSync } from 'fs';
import { tmpdir } from 'os';
import path from 'path';
import { Client } from '@modelcontextprotocol/sdk/client/index.js';
import { StdioClientTransport } from '@modelcontextprotocol/sdk/client/stdio.js';

const MCP_ROOT = path.resolve(__dirname, '..');
const SERVER_ENTRY = path.join(MCP_ROOT, 'dist', 'index.js');
/** 子プロセスの起動待ち（ms）。既定の 5 秒では負荷時に落ちるため長めに取る（OBS-022）。 */
const STARTUP_TIMEOUT_MS = 30_000;
/** 全リソースを順に読むテストの上限（ms） */
const READ_ALL_TIMEOUT_MS = 30_000;

const EXPECTED_TOOL_ARGS: Record<string, { properties: string[]; required: string[] }> = {
  search: { properties: ['query', 'limit'], required: ['query'] },
  extract_section: { properties: ['file', 'heading'], required: ['file', 'heading'] },
  glossary_lookup: { properties: ['term'], required: ['term'] },
  list_docs: { properties: ['prefix'], required: [] },
  spec_lookup: { properties: ['specId'], required: ['specId'] },
  spec_search: { properties: ['query', 'limit'], required: ['query'] },
};
const VIRTUAL_RESOURCE_URIS = [
  'mcp://ai-spec-driven-development/search-index',
  'mcp://ai-spec-driven-development/spec-index',
];

interface ToolResult { isError: boolean; text: string }

const client = new Client({ name: 'mcp-server-test', version: '0.0.0' });
const connect = (c: Client, entry: string): Promise<void> =>
  c.connect(new StdioClientTransport({ command: process.execPath, args: [entry], stderr: 'inherit' }));

const callTool = async (name: string, args: Record<string, unknown>): Promise<ToolResult> => {
  const result = await client.callTool({ name, arguments: args });
  const [first] = result.content as Array<{ type: string; text: string }>;
  expect(first.type).toBe('text');
  return { isError: result.isError === true, text: first.text };
};

/** 成功した呼び出しの本文（JSON）を返す */
const callToolJson = async (name: string, args: Record<string, unknown>): Promise<unknown> => {
  const { isError, text } = await callTool(name, args);
  expect(isError, text).toBe(false);
  return JSON.parse(text);
};

beforeAll(async () => {
  if (!existsSync(SERVER_ENTRY)) {
    throw new Error(`${SERVER_ENTRY} がありません。先に npm --prefix mcp run build を実行してください`);
  }
  await connect(client, SERVER_ENTRY);
}, STARTUP_TIMEOUT_MS);

afterAll(async () => {
  await client.close();
});

describe('tools/list', () => {
  it('6 つのツールを説明と引数のスキーマ付きで返す', async () => {
    const { tools } = await client.listTools();
    expect(tools.map(t => t.name).sort()).toEqual(Object.keys(EXPECTED_TOOL_ARGS).sort());

    for (const tool of tools) {
      const expected = EXPECTED_TOOL_ARGS[tool.name];
      const properties = (tool.inputSchema.properties ?? {}) as Record<string, { description?: string }>;
      expect(tool.description, tool.name).toBeTruthy();
      expect(tool.inputSchema.type).toBe('object');
      expect(Object.keys(properties).sort(), tool.name).toEqual([...expected.properties].sort());
      expect([...(tool.inputSchema.required ?? [])].sort(), tool.name).toEqual([...expected.required].sort());
      for (const [arg, schema] of Object.entries(properties)) {
        expect(schema.description, `${tool.name}.${arg}`).toBeTruthy();
      }
    }
  });
});

describe('tools/call', () => {
  it('search は limit 件以内の結果を本文に返す', async () => {
    const limit = 2;
    const hits = (await callToolJson('search', { query: 'MASTER', limit })) as Array<{ file: string }>;
    expect(hits).toHaveLength(limit);
    expect(hits[0].file).toMatch(/\.md$/);
  });

  it('extract_section は見出しの本文を返す', async () => {
    const section = await callToolJson('extract_section', { file: 'docs-template/MASTER.md', heading: '技術スタック' });
    expect(section).toMatchObject({ title: '技術スタック', content: expect.stringContaining('バージョン') });
  });

  it('extract_section はコード例の中の「## 」で切らず、次の見出しの手前まで返す', async () => {
    const section = await callToolJson('extract_section', { file: 'docs/AI_GIT_WORKFLOW.md', heading: '詳細ステップ' });
    const { content } = section as { content: string };
    expect(content).toContain('\n## 受け入れ条件（AC）\n'); // 最初の bash 例の中の行
    expect(content).toContain('\n### ステップ10'); // 節の最後の手順
    expect(content).not.toContain('\n## ベストプラクティス'); // 次の節
  });

  it('glossary_lookup は大文字小文字を区別せず、未登録の用語には null を返す', async () => {
    expect(await callToolJson('glossary_lookup', { term: 'api gateway' })).toMatchObject({ term: 'API Gateway' });
    expect(await callToolJson('glossary_lookup', { term: '存在しない用語' })).toBeNull();
  });

  it('list_docs は公開中の Markdown を全件返し、prefix で絞り込む', async () => {
    const { resources } = await client.listResources();
    expect(await callToolJson('list_docs', {})).toHaveLength(resources.length - VIRTUAL_RESOURCE_URIS.length);

    const files = (await callToolJson('list_docs', { prefix: 'docs-template/' })) as string[];
    expect(files).toContain('docs-template/MASTER.md');
    expect(files.every(f => f.startsWith('docs-template/'))).toBe(true);
  });

  it('spec_lookup と spec_search は同じ spec を返す', async () => {
    const spec = await callToolJson('spec_lookup', { specId: 'ASDD-AUTH-001' });
    expect(spec).toMatchObject({ meta: { specId: 'ASDD-AUTH-001' }, body: expect.any(String) });
    const { title } = (spec as { meta: { title: string } }).meta;
    expect(await callToolJson('spec_search', { query: title })).toContainEqual(expect.objectContaining({ specId: 'ASDD-AUTH-001' }));
  });

  it('spec_search は複数行で書いた要約の語でも見つける', async () => {
    expect(await callToolJson('spec_search', { query: 'ロール管理' })).toContainEqual(expect.objectContaining({ specId: 'ASDD-AUTH-001' }));
  });

  it('引数が不正なら isError を返す', async () => {
    expect((await callTool('search', {})).isError).toBe(true);
    expect((await callTool('search', { query: 'MASTER', limit: 0 })).isError).toBe(true);
  });

  // 読んでよい範囲の細かい判定（外のファイル、リンク）は repo-path.test.ts で確かめる
  it.each([
    ['存在しないファイル', 'docs-template/NOT_FOUND.md'],
    ['Markdown 以外', 'mcp/package.json'],
  ])('extract_section は%sを読まない', async (_label, file) => {
    expect(await callTool('extract_section', { file, heading: '' })).toEqual({ isError: true, text: 'File not found' });
  });
});

describe('resources', () => {
  it('Markdown と 2 つの仮想索引を公開し、一覧の URI はすべて読める', async () => {
    const { resources } = await client.listResources();
    const uris = resources.map(r => r.uri);
    expect(uris).toEqual(expect.arrayContaining(VIRTUAL_RESOURCE_URIS));
    expect(resources.map(r => r.name)).toContain('docs-template/MASTER.md');

    for (const uri of uris) {
      const { contents } = await client.readResource({ uri });
      expect(contents, uri).toHaveLength(1);
      expect(contents[0], uri).toMatchObject({ uri, text: expect.stringMatching(/\S/) });
    }
  }, READ_ALL_TIMEOUT_MS);

  it('起動後にリポジトリの外を指すリンクへ差し替わった文書は読まない', async () => {
    // サーバーは dist の位置からリポジトリを決めるので、一時フォルダに小さなリポジトリを作って起動する
    const base = mkdtempSync(path.join(tmpdir(), 'mcp-server-'));
    const tempClient = new Client({ name: 'mcp-server-test', version: '0.0.0' });
    try {
      const guideDir = path.join(base, 'repo', 'docs', 'guide');
      const outsideDir = path.join(base, 'outside');
      const tempMcp = path.join(base, 'repo', 'mcp');
      for (const dir of [guideDir, outsideDir, tempMcp]) mkdirSync(dir, { recursive: true });
      writeFileSync(path.join(guideDir, 'a.md'), 'inside');
      writeFileSync(path.join(outsideDir, 'a.md'), 'outside');
      cpSync(path.join(MCP_ROOT, 'dist'), path.join(tempMcp, 'dist'), { recursive: true });
      cpSync(path.join(MCP_ROOT, 'package.json'), path.join(tempMcp, 'package.json'));
      symlinkSync(path.join(MCP_ROOT, 'node_modules'), path.join(tempMcp, 'node_modules'), 'junction');
      await connect(tempClient, path.join(tempMcp, 'dist', 'index.js'));

      const { resources } = await tempClient.listResources();
      const uri = resources.find(r => r.name === 'docs/guide/a.md')?.uri ?? '';
      expect(uri).toMatch(/^file:/);
      expect((await tempClient.readResource({ uri })).contents[0]).toMatchObject({ text: 'inside' });

      rmSync(guideDir, { recursive: true });
      symlinkSync(outsideDir, guideDir, 'junction');
      await expect(tempClient.readResource({ uri })).rejects.toThrow('File not found');
    } finally {
      await tempClient.close();
      rmSync(base, { recursive: true, force: true });
    }
  }, STARTUP_TIMEOUT_MS);
});
