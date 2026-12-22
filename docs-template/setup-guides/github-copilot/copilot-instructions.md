# STEP 2: copilot-instructions.md の設定

**所要時間**: 5-30分（方法による）

このドキュメントでは、`.github/copilot-instructions.md`の作成方法を説明します。

## AGENTS.md との関係

全 AI ツール共通のルールは、唯一の入口である `AGENTS.md` に書きます（作り方は [Claude Code セットアップガイド](../../SETUP_CLAUDE_CODE.md#agentsmdの設定) を参照）。ルールの正本は `AGENTS.md` です。

ただし、GitHub Copilot には `AGENTS.md` を読まない機能（GitHub.com の Chat や VS Code のコードレビューなど）があります（[GitHub 公式の対応表](https://docs.github.com/en/copilot/reference/custom-instructions-support)）。そのため例外として、コーディングルールの要点を `.github/copilot-instructions.md` にも書きます。作業スタイルや Git Workflow は複製しません。

> **パスの読み替え**: このガイドの `docs-template/` は、プロジェクトで文書を置いた場所に読み替えてください。README の方法A でコピーした場合は `docs/` です。`copilot-instructions.md` やプロンプトにも、実際のパスを書きます。

---

## 2-1: .githubフォルダの作成

プロジェクトのルートディレクトリで以下を実行：

```bash
# プロジェクトルートで実行
mkdir -p .github
```

---

## 2-2: copilot-instructions.mdの作成方法を選択

あなたのプロジェクトに合わせて、以下から選択してください：

### 方法の比較

| 方法                | 所要時間   | 適している場合                |
| ------------------- | ---------- | ----------------------------- |
| **A: AIプロンプト** | **5-10分** | AGENTS.md作成済み、AI利用可能 |
| B: テンプレート     | 15分       | 既存プロジェクトから流用      |
| C: 手動作成         | 30分       | フルカスタマイズしたい        |

---

## 方法A: AIプロンプトで自動生成（推奨・最速）

**所要時間**: 5-10分

### この方法が最適な場合

- プロジェクトの `AGENTS.md` と `docs-template/MASTER.md` がすでに作成済み
- AIツール（Claude Code、GitHub Copilot Chat、Cursor）が使える
- コーディングルールの要点を漏れなく反映したい

### 手順

#### 1. AIツールを開く

- **GitHub Copilot Chat**: VS Codeで `Cmd+I` (macOS) または `Ctrl+I` (Windows/Linux)
- **Claude Code**: <https://claude.ai/code>
- **Cursor**: `Cmd+L` (macOS) または `Ctrl+L` (Windows/Linux)

#### 2. プロンプトを使用

以下のプロンプトをコピーして貼り付け：

````
以下のプロジェクト情報に基づいて、GitHub Copilot用の .github/copilot-instructions.md を生成してください。

# プロジェクト情報
- プロジェクト名: [あなたのプロジェクト名]
- 技術スタック: [例: TypeScript, React, Node.js, PostgreSQL]
- アーキテクチャ: [例: Clean Architecture, Microservices]

# ルールの正本
- 全AIツール共通のルール: プロジェクトルートの AGENTS.md
- プロジェクト全体のルールと技術スタック: docs-template/MASTER.md
[2 つのファイルを読めないAIツールでは、コーディングルールの部分をここに貼り付け]

# 要点に含めるプロジェクト固有のルール
[AGENTS.md に書いたルールのうち、コード生成に必要なものを記入]
例:
- React: 関数コンポーネントのみ使用
- 状態管理: Zustand使用
- スタイリング: Tailwind CSS使用

# 出力形式
- Markdown形式で出力
- セクション構成:
  1. 必須参照（AGENTS.md と docs-template/MASTER.md）
  2. プロジェクト概要と技術スタック
  3. コーディングルールの要点
  4. 命名規則
  5. コード生成ルール（生成前・生成中・生成後）
  6. PRレビューのポリシー
  7. ドキュメント参照

# 制約
- ルールの正本は AGENTS.md であると冒頭に書くこと
- ルールは要点だけを書き、詳細は AGENTS.md と MASTER.md を参照させること
- 作業スタイルと Git Workflow は書かないこと
- AGENTS.md と MASTER.md で採用しているルールだけを書くこと
  （例: マジックナンバー禁止、any型禁止、エラーハンドリングの方式、テストカバレッジの目標値）

# 🚨 重要: 情報不足時の確認ルール
情報が不足している場合、推論で埋めずに必ず確認を求めること。

必須確認事項:
- プロジェクト名、ターゲットユーザー、主要機能
- 技術スタック（データベース種別、認証方式、API形式等）
- パフォーマンス・セキュリティ要件

確認の出力形式:
```

⚠️ 情報不足により確認が必要です

【必須確認事項】

1. [項目名]: [何が不明か]
   - 理由: [なぜ確認が必要か]
   - 推奨: [推奨される選択肢]

【次のステップ】
上記を確認後、「[確認された情報]で進めてください」と指示してください。

```

詳細は docs-template/MASTER.md の「情報不足時の必須確認プロトコル」を参照。
````

#### 3. 生成された内容を保存

```bash
# AIが生成した内容をコピーして以下を実行
cat > .github/copilot-instructions.md << 'EOF'
[ここにAIが生成した内容を貼り付け]
EOF
```

#### 4. 内容を確認・微調整

- プロジェクト名が正しいか確認
- 技術スタックが最新か確認
- `AGENTS.md` への案内があり、ルールの内容が `AGENTS.md` と食い違っていないか確認

### プロンプトのカスタマイズ例

次の例のようなプロジェクト固有のルールは、先に `AGENTS.md` へ書きます。そのうち、コード生成に必要なものだけをプロンプトの「要点に含めるプロジェクト固有のルール」に記入してください。

#### Reactプロジェクトの場合

```
# 要点に含めるプロジェクト固有のルール
- React 18使用
- 関数コンポーネントのみ（クラスコンポーネント禁止）
- Hooks優先（useState, useEffect, useContext等）
- PropTypesではなくTypeScriptの型を使用
- styled-componentsでスタイリング
- 状態管理: Zustand
- ルーティング: React Router v6
```

#### Node.js APIプロジェクトの場合

```
# 要点に含めるプロジェクト固有のルール
- Node.js 24 LTS使用
- Express.js使用
- RESTful API設計
- OpenAPI 3.0仕様必須
- JWT認証
- Prisma ORM使用
- バージョニング: /api/v1/...
- エラーハンドリング: Result pattern必須
```

#### Next.jsプロジェクトの場合

```
# 要点に含めるプロジェクト固有のルール
- Next.js 14 App Router使用
- Server Components優先
- Client Componentsは'use client'明記
- データフェッチ: fetch with cache
- 認証: NextAuth.js
- スタイリング: Tailwind CSS
- 状態管理: Zustand（クライアント側）
```

### 利点

- 最速（5-10分）
- `AGENTS.md` と `MASTER.md` のルールから要点を漏れなく抜き出せる
- 一貫性のある記述

---

## 方法B: このリポジトリからコピー

**所要時間**: 15分

```bash
# このリポジトリをクローン済みの場合
cp path/to/ai-spec-driven-development/.github/copilot-instructions.md \
   .github/copilot-instructions.md
```

コピーしたファイルは、このリポジトリ自身の開発に使っているものです。次のように直してください。

1. 冒頭に、ルールの正本は `AGENTS.md` であることと、`AGENTS.md` と `docs-template/MASTER.md` を読む指示を書く
2. プロジェクトの概要とコーディングルールの要点は、自分のプロジェクトの `AGENTS.md` に合わせて書く。該当する節が無ければ、[方法C](#方法c-手動で作成) のひな形から足す
3. ASDD 2.0の適用境界、ワークフロー、ACE など、このリポジトリ固有の節があれば削除する

---

## 方法C: 手動で作成

**所要時間**: 30分

以下の内容で `.github/copilot-instructions.md` を新規作成します。コーディングルールの部分は記載例なので、自分のプロジェクトの `AGENTS.md` と `MASTER.md` で採用しているルールに書き換えてください。`docs-template/` で始まるパスも、文書を置いた場所に合わせて直します。

```markdown
# GitHub Copilot Instructions

## 🚨 MANDATORY: Read AGENTS.md and MASTER.md First

Before generating any code suggestions, you MUST read and understand `AGENTS.md` and `docs-template/MASTER.md`.

`AGENTS.md` is the source of truth for the rules shared by all AI tools. This file only summarizes the coding rules, because some Copilot features do not read `AGENTS.md`.

## Project Context

[ここにプロジェクトの概要と技術スタックを記入]

## Key Constraints (Summary)

### Type Safety

- Use TypeScript with strict type safety
- No `any` types (use `unknown` or proper types)
- Explicit type definitions for all variables, functions, and API responses

### Code Quality

- No magic numbers/hardcoded values (use named constants)
- No `console.log` in production code
- No unused imports or variables
- No error swallowing (always handle errors properly)
- Functions should be under 30 lines

### Naming Conventions

#### Code

- Variables: camelCase (e.g., `userName`, `isActive`)
- Constants: UPPER_SNAKE_CASE (e.g., `MAX_RETRY_COUNT`)
- Types/Interfaces: PascalCase (e.g., `UserProfile`, `ApiResponse`)
- Files: kebab-case (e.g., `user-service.ts`)

#### Documentation Files

- Directories: `number-lowercase-hyphen` (e.g., `01-context`, `02-design`)
- Files: `UPPERCASE.md` (e.g., `MASTER.md`, `ARCHITECTURE.md`)

### Error Handling

- Use Result pattern for error handling
- Implement try-catch blocks with proper error messages
- Log errors with structured logging

### Testing

- Generate unit tests for all functions (80%+ coverage target)
- Use AAA pattern (Arrange-Act-Assert)
- Mock dependencies appropriately

## Architecture Patterns

[プロジェクトで使用するアーキテクチャパターンを記入]

- Clean Architecture
- Repository Pattern
- etc.

## Code Generation Rules

- Before: Read `AGENTS.md` and `docs-template/MASTER.md`. Ask for confirmation when information is missing
- During: Follow the constraints above and the patterns in `docs-template/03-implementation/PATTERNS.md`
- After: Check the result against the pull request review policy below

## Document References

- `AGENTS.md` - Rules shared by all AI tools (source of truth)
- `docs-template/MASTER.md` - Project overview and rules
- `docs-template/01-context/PROJECT.md` - Business requirements
- `docs-template/02-design/ARCHITECTURE.md` - Technical architecture
- `docs-template/03-implementation/PATTERNS.md` - Implementation patterns
- `docs-template/04-quality/TESTING.md` - Testing strategies

## Pull Request Review Policy

- [ ] AGENTS.md and MASTER.md rules followed
- [ ] No magic numbers/hardcoded values
- [ ] Type safety ensured
- [ ] Error handling implemented
- [ ] Tests generated
- [ ] Security requirements met
- [ ] Naming conventions followed
```

---

## 2-3: 書く内容の選び方（重要）

### 要点として書く内容

1. **必須参照**
   - `AGENTS.md` と `docs-template/MASTER.md` を読む指示

2. **プロジェクトの概要**
   - 目的、技術スタック、アーキテクチャパターンの名前

3. **コーディングルールの要点**
   - 型安全性のルール
   - マジックナンバー禁止
   - 命名規則
   - エラーハンドリングパターン
   - テストカバレッジ目標

4. **コード生成ルール**
   - 生成前・生成中・生成後に確認すること

5. **PRレビューのポリシー**
   - レビューで確認する項目

6. **ドキュメント参照**
   - `AGENTS.md` と、`docs-template/` の主な文書の一覧

### `AGENTS.md` だけに書く内容

- 作業スタイル、Git Workflow、スコープ外の問題の扱い
- ルールの詳しい説明とコード例

ルールを変えるときは、先に `AGENTS.md` を直します。要点に影響する場合だけ、`copilot-instructions.md` も同じ変更で直してください。

### 要点の記載例

```markdown
## Key Constraints (Summary)

ルールの正本は AGENTS.md。ここにはコーディングルールの要点だけを書く。

### Type Safety

- TypeScript strict mode必須
- any型禁止（unknownまたは適切な型を使用）
- 全ての変数・関数・APIレスポンスに明示的な型定義

### Magic Number Prohibition

- マジックナンバー・ハードコード値禁止
- 全ての意味のある値は名前付き定数に抽出
- 単位（ms, KB等）と有効範囲を文書化
- 定数はアーキテクチャ層ごとに整理
```

---

## AIプロンプトを使った高度なカスタマイズ

ルールを増やすときは、先に `AGENTS.md` へ書き、コード生成に必要な要点だけを `copilot-instructions.md` にも書きます。

### 1. 既存コードベースから学習させる

```
以下の既存コードベースの特徴を分析して、
AGENTS.md に追加すべきプロジェクト固有のルールを提案してください。
あわせて、そのうち .github/copilot-instructions.md にも書くべき要点を挙げてください。

# 分析対象
[ここに主要なファイルのコードを貼り付け]

# 分析観点
- 使用しているライブラリとそのバージョン
- コーディングスタイル（関数の長さ、命名規則等）
- エラーハンドリングのパターン
- テストの書き方
- ファイル構造の規則

# 出力形式
Markdown形式で、「AGENTS.md に追加するルール」と「copilot-instructions.md に書く要点」に分けて出力してください。
```

### 2. チーム規約から要点を抜き出す

```
以下のチームコーディング規約は AGENTS.md に書いてあります。
GitHub Copilot用の .github/copilot-instructions.md に書く要点を抜き出してください。

# チームコーディング規約
[ここにチームの既存のコーディング規約を貼り付け]

# 要件
- コード生成とコードレビューに必要なルールだけを選ぶ
- 作業スタイルと Git Workflow は含めない
- 1 ルール 1 行で書き、詳細は AGENTS.md を参照させる
- 禁止事項は明確に❌マークで示す
- 推奨事項は✅マークで示す
```

### 3. 特定の技術スタック向けに最適化

```
以下の技術スタックに最適化された、
AGENTS.md の「プロジェクト固有のルール」セクションを生成してください。
あわせて、.github/copilot-instructions.md にも書くべき要点を挙げてください。

# 技術スタック
- フロントエンド: [例: React 18, TypeScript, Tailwind CSS]
- バックエンド: [例: Node.js, Express, Prisma]
- データベース: [例: PostgreSQL]
- 認証: [例: NextAuth.js]
- デプロイ: [例: Vercel]

# 含めるべき内容
- フレームワーク固有のベストプラクティス
- パフォーマンス最適化のルール
- セキュリティ要件
- 禁止パターン
- コード例
```

---

## よくある質問

### Q: AIが生成した内容をそのまま使っても大丈夫？

A: 必ず以下を確認してください：

- プロジェクト名が正しいか
- 技術スタックのバージョンが最新か
- `AGENTS.md` と `MASTER.md` の内容と矛盾がないか
- `AGENTS.md` への案内が含まれているか

### Q: 既存のcopilot-instructions.mdを更新したい場合は？

A: 先に `AGENTS.md` のルールを更新し、要点に影響する場合だけ以下のプロンプトを使用：

```
以下の既存の .github/copilot-instructions.md は、AGENTS.md の変更に追いついていません。
要点を AGENTS.md に合わせて更新してください。

# 既存の内容
[現在のcopilot-instructions.mdの内容]

# AGENTS.md の変更内容
[追加・変更したルール]

# 更新方針
- 変更に関係しない要点は維持
- 矛盾する部分は AGENTS.md を優先
- 要点だけを書き、詳細は AGENTS.md を参照させる
```

### Q: 複数のAIツールでプロンプトを試したい場合は？

A: 各ツールで試して、最も良い結果を選択：

1. GitHub Copilot Chat で生成
2. Claude Code で生成
3. Cursor で生成
4. 結果を比較して最適なものを選択

---

## STEP 2 完了チェック

以下をすべて確認してください：

- [ ] `.github/copilot-instructions.md` を作成完了
- [ ] プロジェクト固有の情報を記入完了
- [ ] `AGENTS.md`（正本）と `MASTER.md` への案内がある
- [ ] コーディングルールの要点が `AGENTS.md` と食い違っていない
- [ ] 作業スタイルと Git Workflow を複製していない

---

## 次のステップ

copilot-instructions.mdの設定が完了したら、次はVS Code設定のカスタマイズです：

[STEP 3: VS Code設定のカスタマイズ](./configuration.md)
