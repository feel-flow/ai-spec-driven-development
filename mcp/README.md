# AI Spec-Driven Development MCP Server

This MCP server exposes the repository's AI spec-driven development documentation as:

- Resources: each Markdown file, a combined search index, and a spec metadata index
- Tools: search, section extraction, glossary lookup, docs listing, and spec lookup/search

Both are served through the standard MCP methods (`tools/list`, `tools/call`, `resources/list`, `resources/read`), so any MCP-capable client can use them.

## Install

From this folder:

```bash
# macOS / zsh
npm install
npm run build
```

`npm run build` creates `dist/index.js`, which MCP clients launch. It is not committed, so build it before registering the server. After updating the repository, run both commands again: a new dependency makes the server fail to start until it is installed.

## MCPサーバーの起動方法（日本語）

前提:
- macOS + zsh／Node.js がインストール済み
- この `mcp/` ディレクトリで操作します

1) 依存関係のインストール

```bash
npm install
```

2) ビルドと動作確認（`npm run check` は `dist/` をビルドしてから、インデックス構築だけを確かめます）

```bash
npm run check
# ビルド済みなら、次でも確かめられます
node dist/index.js --check
```

3) MCPクライアントから起動（推奨）
- このサーバーは標準入出力（stdio）で動作し、MCP対応クライアントから起動されます。
- 設定例（外部MCPサーバーの登録）:
  - Command: `node`
  - Args: `/absolute/path/to/ai-spec-driven-development/mcp/dist/index.js`
  - Working Directory: `/absolute/path/to/ai-spec-driven-development/mcp`
- 例: Claude Code (VS Code) / Claude Desktop / MCP対応クライアントで上記を登録してください。

4) 直接起動（デバッグ用途）

```bash
npm start
# ビルド済みなら
node dist/index.js
```

- 標準入出力で待機します（HTTPサーバーではありません）。停止は Ctrl+C。
- 提供されるリソース/ツールの詳細は本README内の英語セクションを参照してください。

## Run (standalone check)

This server is intended to run as an MCP over stdio, launched by an MCP-capable client (e.g., Claude Desktop, VS Code MCP clients). To validate locally:

```bash
npm run check
```

This builds `dist/`, then parses the docs and builds the in-memory index without opening stdio.

If `dist/` is already built:

```bash
node dist/index.js --check
```

## Configure in an MCP client

- Command: `node /absolute/path/to/ai-spec-driven-development/mcp/dist/index.js`
- Working directory: repository root or `mcp/`

The server will expose:

- Resources: `file://...` markdown files, `mcp://ai-spec-driven-development/search-index`, and `mcp://ai-spec-driven-development/spec-index`
- Tools:
  - `search({ query, limit? })`
  - `extract_section({ file, heading })`
  - `glossary_lookup({ term })`
  - `list_docs({ prefix? })`
  - `spec_lookup({ specId })`
  - `spec_search({ query, limit? })`

Each tool returns its full result as JSON text. Invalid arguments and failures come back as a result with `isError: true`.

### Claude Code (VS Code)

- Add an external MCP server in the extension settings:
  - Command: `node`
  - Args: `/absolute/path/to/ai-spec-driven-development/mcp/dist/index.js`
  - Working Directory: `/absolute/path/to/ai-spec-driven-development/mcp`
- Open this repository and verify Tools/Resources are listed.

### GitHub Copilot

- If your Copilot environment supports MCP directly or via a bridge, register the same command.
- Example interactions:
  - Use `search` tool to find relevant design docs.
  - Use `extract_section` to pull a specific `##` section from a markdown file.

### OpenAI Codex

- Codex VS Code拡張でもMCPサーバーを利用できます
- 設定方法の詳細は [Codex MCP連携ガイド](../docs/CODEX_MCP_GUIDE.md) を参照してください
- Codexの設定は `~/.codex/config.toml` で管理されます

## Notes

- Glossary is parsed from `docs-template/06-reference/GLOSSARY.md` if present.
- Only Markdown files inside this repository are read (symbolic links are resolved first).
- Section extraction matches exact level-2 headings (`## Heading`).
- Specs are read from `docs/specs/`.
- Search is a basic keyword match with simple scoring.
