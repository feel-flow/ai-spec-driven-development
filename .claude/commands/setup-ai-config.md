# /setup-ai-config — AI開発ツール設定ファイル生成

プロジェクトの `docs/` を基に、各AI開発ツール向けの設定ファイルを生成します。

## 対象ツール

| ツール         | 生成ファイル                      | 配置場所           |
| -------------- | --------------------------------- | ------------------ |
| 全ツール共通   | `AGENTS.md`                       | プロジェクトルート |
| Cursor         | `.cursorrules`                    | プロジェクトルート |
| GitHub Copilot | `.github/copilot-instructions.md` | `.github/`         |

## 手順

### 1. 既存ドキュメントの読み取り

以下のファイルを読み取り、プロジェクト情報を抽出します:

- `docs/MASTER.md` — プロジェクト識別、技術スタック、ルール
- `docs/01-context/PROJECT.md` または `docs/01-business/PROJECT.md` — 要件
- `docs/02-design/ARCHITECTURE.md` — アーキテクチャ
- `docs/03-implementation/PATTERNS.md` — コーディング規約

ファイルが見つからない場合は、ユーザーに情報を確認してください。

あわせて、Claude Code がルートの `AGENTS.md` を読む状態かを確かめます。プロジェクトルートかその上位に `CLAUDE.md`・`.claude/CLAUDE.md`・`CLAUDE.local.md` のどれかがあると、既定の設定では `AGENTS.md` は直接は読まれず、これらのファイルから取り込んだ場合だけ読まれます。

- 3 種類のファイルがどれも無い: そのままでよい
- どれか 1 つがルートの `AGENTS.md` を取り込んでいる: 内容は読まれるので、そのままでよい。ほかのファイルに取り込みが無くてもかまわない
- ファイルはあるが、どれも取り込んでいない: 次の 2 案をユーザーに示して選んでもらう。承認なしに編集・削除しない
  - 共通ルールを `AGENTS.md` へ統合し、3 種類のファイルをすべて退役する
  - どれか 1 つに、ルートの `AGENTS.md` を取り込む 1 行を足す

取り込みの相対パスは、それを書いたファイルのあるフォルダが基準です。ルートの `CLAUDE.md` と `CLAUDE.local.md` では `@AGENTS.md`、`.claude/CLAUDE.md` では `@../AGENTS.md` と書きます。取り込みの有無も、パスがルートの `AGENTS.md` を指しているかで判定してください。

### 2. 生成するツールの選択

AskUserQuestion を使用して、どのツール向けの設定を生成するか確認します:

- **全ツール共通 (AGENTS.md)** — 推奨
- **Cursor (.cursorrules)**
- **GitHub Copilot (.github/copilot-instructions.md)**
- **すべて**

`.cursorrules` と `copilot-instructions.md` は `AGENTS.md` を参照します。`AGENTS.md` がまだ無いのにツール別の設定だけが選ばれた場合は、手順 3 も実行することをユーザーに伝えて了承を得てください。

### 3. AGENTS.md の生成

以下のセクションを含む `AGENTS.md` を生成します:

```markdown
# AGENTS.md

## MANDATORY: Always Read MASTER.md First

[MASTER.md への参照指示]

## Project Overview

[docs/MASTER.md と docs/01-context/PROJECT.md から要約。技術スタックを含める]

## Architecture

[docs/02-design/ARCHITECTURE.md から要約]

## Coding Standards

[docs/03-implementation/PATTERNS.md から抽出]

- 命名規則
- エラーハンドリング方針
- マジックナンバー禁止ルール

## Build Commands

[プロジェクトの package.json / Makefile 等から検出]

## Development Workflow

[docs/05-operations/deployment/git-workflow.md から要約、なければデフォルト]

- Issue 起票から着手し、ブランチ → 実装 → セルフレビュー → PR → マージの順で進める
- ブランチ命名規約とコミットメッセージ形式を守る
- PR にはセルフレビュー結果・テスト結果・Issue リンク（例: `Closes #123`）を含める

## Self-Review Checklist

[docs/05-operations/deployment/self-review.md から要約]

## Out-of-Scope Issues

- スコープ外の問題は YAGNI → 同 PR でインライン修正 → 既存の open `bundle` へ追記 → `bundle` 単位で新規起票の順で判定し、現行タスクは継続する（一律に Issue 化しない）

## Information Verification Protocol

[MASTER.md の確認プロトコルをそのまま含める]
```

### 4. .cursorrules の生成

`AGENTS.md` への案内と、Cursor だけに必要な設定を書きます。共通ルールは複製しません:

```markdown
# Cursor 向けの設定

共通ルールは [AGENTS.md](AGENTS.md) にあります。作業を始める前に読み、従ってください。

[Cursor だけに必要な設定。無ければ書かない]
```

### 5. copilot-instructions.md の生成

`AGENTS.md` への案内と、GitHub Copilot だけに必要な設定を書きます。共通ルールは複製しません:

```markdown
# GitHub Copilot 向けの設定

共通ルールは [AGENTS.md](../AGENTS.md) にあります。作業を始める前に読み、従ってください。

[PR コメントの方針など、Copilot だけに必要な設定。無ければ書かない]
```

### 6. Multi-CLI Review Agent のセットアップ

セットアップスクリプトを実行して、Multi-CLI Review Orchestrator を構成します:

```bash
bash scripts/setup-multi-review.sh
```

このスクリプトが行うこと:

- yq（YAMLパーサー）の確認・インストール
- 5つのAI CLI（Claude Code / Codex / Copilot / Gemini / Cursor）の検出
- 未インストールCLIのインストールガイド表示
- `multi-review.sh --dry-run` による動作確認

セットアップ完了後、以下で利用できます:

- Claude Code: `/multi-review`
- ターミナル: `bash scripts/multi-review.sh`

設定のカスタマイズは `scripts/agent-config.yaml` で行えます。

### 7. 完了報告

生成したファイルの一覧と、各ファイルの要約を表示してください。
Multi-CLI Review Agent のセットアップ結果も含めて報告してください。
手順 1 の「ファイルはあるが、どれも取り込んでいない」状態のまま終わる場合は、Claude Code が `AGENTS.md` を読まないことも伝えてください。

### 8. （任意）ACE autonomous テンプレートの案内

ユーザーが **ACE ナレッジキャプチャの autonomous 化**（post-merge → subagent → worktree）に関心を示した場合、または Multi-CLI / Git 運用の文脈で自動化を聞かれた場合のみ、AskUserQuestion で希望を確認する。

- **オプション例**: 「案内する」/「スキップ」
- **案内する**を選んだ場合: `docs-template/05-operations/deployment/ace-autonomous.md`、`docs-template/scripts/ace/`、`docs-template/.claude/agents/ace-capture.md` テンプレのコピー先、環境変数（`ACE_SUBAGENT_ENABLED` / `ACE_SUBAGENT_AUTO_MERGE` / `ACE_GARDEN_WALL_PATHS`）の **明示 opt-in** を説明する。

## 重要ルール

- 既存ファイルがある場合は上書き前に必ず確認すること
- docs/ の内容を正確に反映すること（推測で情報を追加しない）
- AGENTS.md には必ず「情報不足時の確認プロトコル」を含めること
- `CLAUDE.md` は生成しない。既にある場合は手順 1 に従い、承認なしに編集・削除しないこと
- 共通ルールは `AGENTS.md` だけに書き、ツール別のファイルへ複製しないこと
- 各ツール固有のフォーマットや慣習に従うこと
- 生成後、ファイルの内容をユーザーに確認してもらうこと
