# GitHub Copilot 高度なカスタマイズ

> **Parent**: [SETUP_GITHUB_COPILOT.md](../../SETUP_GITHUB_COPILOT.md) | **Level**: Advanced

**所要時間**: 10-20分

---

## AI駆動によるcopilot-instructions.md生成

### 基本コンセプト

全 AI ツール共通のルールの正本は `AGENTS.md` です。GitHub Copilot には `AGENTS.md` を読まない機能があるため、例外としてコーディングルールの要点を `copilot-instructions.md` にも書きます（理由と書く範囲は [STEP 2](./copilot-instructions.md#agentsmd-との関係) を参照）。

> **パスの読み替え**: このガイドの `docs-template/` は、プロジェクトで文書を置いた場所に読み替えてください。README の方法A でコピーした場合は `docs/` です。`copilot-instructions.md` やプロンプトにも、実際のパスを書きます。

AIプロンプトを活用して、`AGENTS.md` と `MASTER.md` の内容から要点を自動生成・更新：

- ✅ ルールの要点を漏れなく反映
- ✅ `AGENTS.md` との食い違いを防止
- ✅ 一貫性のある記述
- ✅ 更新作業も自動化可能

---

## 必須プロンプトテンプレート

### 1. 新規生成プロンプト（基本）

```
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

詳細は docs-template/MASTER.md の「情報不足時の必須確認プロトコル」を参照。
```

### 2. 既存ファイル更新プロンプト

先に `AGENTS.md` のルールを更新し、要点に影響する場合だけ使います。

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

---

## プロジェクト別カスタマイズ例

次の例のようなプロジェクト固有のルールは、先に `AGENTS.md` へ書きます。`copilot-instructions.md` には、コード生成に必要なものだけを要点として書きます。

### React プロジェクト

```markdown
# プロジェクト固有のルール

- React 18使用
- 関数コンポーネントのみ（クラスコンポーネント禁止）
- Hooks優先（useState, useEffect, useContext等）
- PropTypesではなくTypeScriptの型を使用
- styled-componentsでスタイリング
- 状態管理: Zustand
```

### Node.js/Express バックエンド

```markdown
# プロジェクト固有のルール

- Node.js 24 LTS使用
- Express.js使用
- RESTful API設計
- OpenAPI 3.0仕様必須
- JWT認証
- Prisma ORM使用
- エラーハンドリング: Result pattern必須
```

---

## 高度なプロンプトテクニック

### テクニック1: 既存コードから学習

```
以下の既存コードベースを分析して、
AGENTS.md に追加すべきルールを提案してください。
あわせて、そのうち .github/copilot-instructions.md にも書くべき要点を挙げてください。

# 分析対象
[主要ファイルのコードを貼り付け]

# 分析観点
- ライブラリとバージョン
- コーディングスタイル
- エラーハンドリングパターン
- テストの書き方

# 出力形式
Markdown形式。禁止事項は❌、推奨事項は✅で明示。
```

### テクニック2: チーム規約から要点を抜き出す

```
以下のチームコーディング規約は AGENTS.md に書いてあります。
GitHub Copilot用の .github/copilot-instructions.md に書く要点を抜き出してください。

# チーム規約
[既存の規約を貼り付け]

# 要件
- コード生成とコードレビューに必要なルールだけを選ぶ
- 作業スタイルと Git Workflow は含めない
- 1 ルール 1 行で書き、詳細は AGENTS.md を参照させる
- 禁止事項は❌、推奨事項は✅で明示
```

---

## 実行手順

### 使用するAIツール

以下のいずれかを使用：

1. **GitHub Copilot Chat** - VS Code内: `Cmd+I` (macOS) / `Ctrl+I` (Windows/Linux)
2. **Claude Code** - <https://claude.ai/code>
3. **Cursor** - `Cmd+L` (macOS) / `Ctrl+L` (Windows/Linux)

### ステップバイステップ

1. AIツールを開く
2. プロンプトテンプレートをコピーして、プロジェクト情報を記入
3. `AGENTS.md` と `MASTER.md` を読み込ませる（読めないAIツールでは、コーディングルールの部分を貼り付け）
4. AIに生成依頼
5. 生成結果を `.github/copilot-instructions.md` に保存
6. 内容を確認・微調整

```bash
# 生成結果の保存
cat > .github/copilot-instructions.md << 'EOF'
[AIが生成した内容を貼り付け]
EOF
```

---

## よくある質問

### Q1: AIが生成した内容をそのまま使っても大丈夫？

**A:** 必ず以下を確認：

- ✅ プロジェクト名が正しいか
- ✅ 技術スタックのバージョンが最新か
- ✅ `AGENTS.md` と `MASTER.md` の内容と矛盾がないか
- ✅ `AGENTS.md` への案内が含まれているか

### Q2: 複数のAIツールで試せますか？

**A:** はい。各ツールで生成して比較することを推奨します。

### Q3: 定期的な更新はどうすれば？

**A:** 先に `AGENTS.md` を更新し、要点に影響する場合は「既存ファイル更新プロンプト」を使用してください。

---

## ベストプラクティス

1. **プロンプトの再利用** - `.ai-prompts/` に保存
2. **定期的な更新** - 月1回、技術スタック更新時
3. **チーム共有** - 効果的なプロンプトをチーム内で共有

---

## トラブルシューティング

### 生成されたルールが反映されない

1. `.github/copilot-instructions.md` のパスを確認
2. VS Codeを再起動
3. Copilot Chatで明示的に指示

### 情報不足でAIが生成できない

1. `AGENTS.md` と `MASTER.md` の必須セクションを確認
2. プロジェクト情報をより詳しく記入
3. AIに段階的に質問

---

## 完了チェックリスト

- [ ] AIプロンプトで基本的な生成ができた
- [ ] プロジェクト固有のルールは `AGENTS.md` に書き、要点だけを反映した
- [ ] 生成結果を保存して内容を確認した
- [ ] VS Codeを再起動して反映確認した

---

## 次のステップ

- [configuration.md](./configuration.md) - VS Code設定
- [03-usage-and-troubleshooting.md](./03-usage-and-troubleshooting.md) - 効果的な使い方
- [../../MASTER.md](../../MASTER.md) - プロジェクトルール参照
