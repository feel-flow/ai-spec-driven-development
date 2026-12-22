# 自動コードレビュー（Multi-CLI Agent Orchestrator）

> **Parent**: [DEPLOYMENT.md](../DEPLOYMENT.md) | **Related**: [self-review.md](./self-review.md), [git-workflow.md](./git-workflow.md)

## 概要

複数のAI CLI（Claude Code、Codex、Gemini、Cursor）を統一的にオーケストレーションする Multi-CLI レビューフレームワークです。
方法1 は `git commit` 時に AI が自動でコードをレビューし、問題があればコミットをブロックします。方法2 は PR 作成後などに手動で実行し、コミット済みの変更を複数のCLIでレビューします。各CLIの得意分野とコスト特性を活かした包括的レビューを実行できます。

> **標準レビュー体制**: 一次レビューは Claude Code（pr-review-toolkit）、クロスモデルレビューは Codex CLI の2本柱を標準とします。GitHub Copilot（Copilot CLI / Copilot code review）は従量課金への移行に伴い**既定のレビューラインナップから除外**しました。アダプタ（`scripts/copilot-review.sh`）は残置しており、課金を許容する場合のみオプトインで利用できます。

### システム構成

**方法1: 個別CLIアダプタ（setup-automated-review.sh）**

```
┌─────────────────┐     ┌──────────────────┐     ┌──────────────────────┐
│   git commit    │────▶│  Husky Hook      │────▶│  最初に見つかった      │
│                 │     │  (pre-commit)    │     │  CLI アダプタを実行    │
└─────────────────┘     └──────────────────┘     └──────────┬───────────┘
                                                            │
                           CLI バイナリの存在を確認し          │
                           優先順位で選択:                    │
                           Claude > Codex                    │
                           > Gemini > Cursor                 │
                                                            ▼
                                              ┌──────────────────────┐
                                              │  5種並列レビュワー      │
                                              │  (review-common.sh)  │
                                              └──────────┬───────────┘
                                                         ▼
                                              ┌─────────────────────┐
                                              │ APPROVED: コミット続行 │
                                              │ REJECTED: コミット停止 │
                                              └─────────────────────┘
```

**方法2: Multi-CLI オーケストレーター（setup-multi-review.sh）**

```
┌────────────────────┐     ┌──────────────────┐     ┌──────────────────────┐
│ コミット済みの変更 │────▶│  手動で実行      │────▶│  multi-agent.sh      │
│ (<base>...HEAD)    │     │  (PR 作成後など) │     │  (Orchestrator)      │
└────────────────────┘     └──────────────────┘     └──────────┬───────────┘
                                                               │
                                                 ┌─────────────┼─────────────┐
                                                 ▼             ▼             ▼
                                            ┌──────────┐ ┌──────────┐ ┌──────────┐
                                            │ Claude   │ │ Codex    │ │ Gemini   │
                                            │ Code     │ │ CLI      │ │ CLI      │ ...
                                            └────┬─────┘ └─────┬────┘ └──────┬───┘
                                                 └─────────────┼─────────────┘
                                                               ▼
                                              ┌─────────────────────────────────┐
                                              │ .review-results/                │
                                              │   integrated-report.md          │
                                              │ (人や AI が読み、修正を判断)    │
                                              └─────────────────────────────────┘
```

### 主な機能

| 機能               | 説明                                                                     |
| ------------------ | ------------------------------------------------------------------------ |
| 自動レビュー       | `git commit` 時に自動でコードレビューを実行（方法1）                     |
| Multi-CLI対応      | Claude Code、Codex、Gemini、Cursor の4 CLIを統合（Copilot はオプトイン） |
| コスト最適化       | 固定料金/無料CLIを優先するコスト戦略を選択可能                           |
| 優先度分類         | Critical / Important / Quality の3段階で問題を分類                       |
| ブロック機能       | Critical か Important の問題があればコミットをブロック（方法1）          |
| スラッシュコマンド | `/code-review` で手動レビューも可能（方法1）                             |
| スキップ機能       | 緊急時は `--no-verify` でスキップ可能（方法1）                           |

---

## クイックセットアップ

### 前提条件

- **Git**: 任意のバージョン
- **Node.js**: >= 18.0.0（npm使用時）
- **AI CLI**: Claude Code、Codex、Gemini、Cursor のうち1つ以上がインストール済み

### 自動セットアップ（推奨）

プロジェクトルートで以下を実行:

```bash
# 方法1: Husky pre-commit フック + 個別 CLI レビュー（シンプル）
bash scripts/setup-automated-review.sh

# 方法2: Multi-CLI オーケストレーター（高度な分散レビュー）
bash scripts/setup-multi-review.sh
```

**方法1（setup-automated-review.sh）** は `git commit` 時に利用可能なAI CLIで自動レビューする基本構成です。Husky pre-commit フックと Claude Code `/code-review` コマンドを作成し、5つのCLIアダプタの存在を検証・有効化します。

**方法2（setup-multi-review.sh）** は複数AI CLIを並列・分散実行するオーケストレーターです。コスト戦略やクロスモデル比較など高度な機能が利用できます。セットアップは依存ツールの確認・導入と動作確認を行い、Git hook は作りません。レビューは、変更をコミットした後（PR 作成後など）に手動で実行します:

```bash
# コミット済みの差分をレビュー（--base は比較元。既定は develop）
bash scripts/multi-agent.sh --task review --base develop
```

Claude Code では `/multi-review` でも実行できます。結果は `.review-results/integrated-report.md` に出力され、問題が見つかってもコミットは止まりません。

### 手動セットアップ

npm/Node.jsを使用しない場合や、カスタマイズが必要な場合:

```bash
# 1. ディレクトリ作成
mkdir -p .husky scripts .claude/commands

# 2. スクリプトを手動で配置（後述のファイル内容を参照）

# 3. 実行権限を付与
chmod +x .husky/pre-commit scripts/review-common.sh scripts/review-prompts.sh scripts/claude-review.sh scripts/codex-review.sh scripts/copilot-review.sh scripts/cursor-review.sh scripts/gemini-review.sh
```

---

## ファイル構成

セットアップ後、以下のファイルが作成されます:

```
project-root/
├── .husky/
│   └── pre-commit                # Git pre-commit hook
├── scripts/
│   ├── review-common.sh          # 共通基盤（並列実行・結果表示・差分取得）
│   ├── review-prompts.sh         # 5種レビュワーのプロンプト定義
│   ├── claude-review.sh          # Claude Code アダプタ
│   ├── codex-review.sh           # ff-dev-toolkit の Codex レビューシム
│   ├── copilot-review.sh         # Copilot CLI アダプタ（従量課金・オプトイン）
│   ├── gemini-review.sh          # Gemini CLI アダプタ
│   ├── cursor-review.sh          # Cursor Agent アダプタ
│   ├── setup-automated-review.sh # セットアップスクリプト（Husky + CLI アダプタ）
│   ├── multi-agent.sh            # Multi-CLI オーケストレーター（高度）
│   ├── setup-multi-agent.sh      # オーケストレーター用セットアップ
│   ├── setup-multi-review.sh     # レビュー用ラッパー（→ setup-multi-agent.sh）
│   ├── agent-config.yaml         # CLI・タスク設定
│   ├── adapters/                 # オーケストレーター用CLIアダプター
│   └── perspectives/             # オーケストレーター用観点定義
├── .claude/
│   └── commands/
│       └── code-review.md        # /code-review スラッシュコマンド
└── package.json                  # npm scripts（オプション）
```

---

## 使い方

### 自動レビュー（通常のコミット）

```bash
git add .
git commit -m "feat: 新機能を追加"
# → 利用可能なAI CLIが自動でレビューを実行
# → 問題がなければコミット完了
# → 問題があればコミットをブロック
```

### 手動レビュー

```bash
# Claude Code内でスラッシュコマンドを使用
/code-review

# または npm script（セットアップ済みの場合）
npm run code-review
```

### レビューのスキップ

緊急時やレビュー不要な変更の場合:

```bash
# --no-verify オプションでスキップ
git commit --no-verify -m "chore: 設定ファイルの更新"

# または環境変数でスキップ
SKIP_CLAUDE_REVIEW=1 git commit -m "chore: 設定ファイルの更新"
```

---

## レビュー基準

方法1 では、5種のレビュワーがそれぞれ `PASS` か `FAIL` を返します。Critical か Important の指摘が1件でもあれば `FAIL` です。1種でも `PASS` 以外なら全体が `REJECTED` になり、コミットはブロックされます。

時間切れ（`TIMEOUT`）、CLI のエラーや判定を読み取れない出力（`ERROR`）も `PASS` ではないため、コミットはブロックされます。

次の場合は、判定のしかたが変わります:

- **`claude` コマンドが無く、`codex` がある環境**: 5種のレビュワーではなく ff-dev-toolkit のレビューが動きます。コミットをブロックするのは、Critical の指摘があるとき、レビューの結果を判定しきれなかったとき、レビューが完走しなかったときです。Important に当たる Warning ではブロックしません。テスト観点（`test-analysis`）など、ff-dev-toolkit がブロックの対象から外している観点だけの Critical でもブロックしません。指摘は `.review-results/integrated-report.md` に出力されます（ff-dev-toolkit の設定で出力先を変えたときは、その場所）
- **Claude Code のセッション内での `git commit`**: `scripts/claude-review.sh` がレビューを省略し、コミットを通します。`npm run code-review` も省略されます。セッション内でレビューするには `/code-review` を使います
- **`claude`・`codex`・`gemini`・`cursor-agent` のどれも無い環境**: 警告を表示し、コミットを通します

以下は `code-reviewer` の分類です。ほかの4種も、それぞれの観点で見つけた問題を Critical と Important に分け、同じ基準で判定します。観点の全文は `scripts/review-prompts.sh` にあります。

### Critical（コミットをブロック）

- **セキュリティ脆弱性**: SQLインジェクション、XSS、ハードコードされた認証情報
- **構文/型エラー**: コンパイル不可能なコード
- **ロジックバグ**: null参照、無限ループ、off-by-oneエラー
- **リソースリーク**: クローズされないコネクションやファイルハンドル

### Important（コミットをブロック）

- 不適切なエラーハンドリング
- 未使用のインポート/変数
- 入力値検証の不足
- 破壊的なAPI変更

### Quality（改善提案。判定には使わない）

- 500行を超えるファイル
- 命名規則の違反
- マジックナンバー（定数化を推奨）

出力の書式に Quality の欄は無いため、見つかっても報告に出ないことがあります。

---

## レビュー出力例

Important の指摘が1件ある場合の出力です。`code-reviewer` が `FAIL` を返したので、全体は `REJECTED` になります。詳細が表示されるのは、`PASS` 以外のレビュワーだけです。

```text
┌────────────────────────────────────────────────────────────┐
│                               Claude Code Review Results │
├────────────────────────────────────────────────────────────┤
│ code-reviewer             ✗ FAIL                     │
│ silent-failure-hunter     ✓ PASS                     │
│ type-design-analyzer      ✓ PASS                     │
│ comment-analyzer          ✓ PASS                     │
│ pr-test-analyzer          ✓ PASS                     │
├────────────────────────────────────────────────────────────┤
│                  Overall: REJECTED                       │
└────────────────────────────────────────────────────────────┘

━━━ code-reviewer Details ━━━
## code-reviewer

### Critical Issues
- None

### Important Issues
- src/api/user.ts:45 - Missing error handling for database query

### Verdict: FAIL

Code review REJECTED. Please fix the issues before proceeding.
```

---

## カスタマイズ

### プロジェクト固有のルール追加

`git commit` 時のレビューで使うルールは、`scripts/review-prompts.sh` にあるレビュワーのプロンプトに書きます。`code-reviewer` なら、`Output format:` の行の前に追加します:

```markdown
## Project-Specific Rules

Report violations of these rules as Important Issues.

### Frontend (React)

- TypeScript strict mode必須
- styled-componentsの命名規則に従う
- アクセシビリティ属性を確認

### Backend (Node.js)

- 全てのDB操作はトランザクション内で実行
- ログ出力は構造化ログ形式
- 環境変数の直接参照禁止（設定クラス経由）
```

`.claude/commands/code-review.md` は `/code-review` の手順書です。ここに書いたルールは、`git commit` 時のレビューには使われません。

### レビュー厳格度の調整

既定では、Critical と Important のどちらでもコミットをブロックします。Critical だけでブロックするには、`scripts/review-prompts.sh` にある5種のレビュワーの判定基準を書き換えます:

```bash
# 緩和モード: Critical だけでブロック
perl -pi -e 's/^The verdict is FAIL if any Critical or Important issue exists\.$/The verdict is FAIL if any Critical issue exists. If there are only Important issues, the verdict is PASS./' scripts/review-prompts.sh

# 5 と表示されれば、5種すべての書き換えが完了
grep -c '^The verdict is FAIL if any Critical issue exists\.' scripts/review-prompts.sh
```

`PASS` のレビュワーの詳細は表示されないため、このままでは通したコミットの Important の指摘を読めません。指摘も表示するには、`scripts/review-common.sh` の `display_results` にある条件に `PASS` を追加します:

```bash
# 変更前
if [ "$v" = "FAIL" ] || [ "$v" = "ERROR" ] || [ "$v" = "TIMEOUT" ]; then

# 変更後
if [ "$v" = "PASS" ] || [ "$v" = "FAIL" ] || [ "$v" = "ERROR" ] || [ "$v" = "TIMEOUT" ]; then
```

判定に使われるのは、レビュワーの出力の `Verdict:` だけです。`Important Issues` などの見出しは指摘が無くても出力されるため、見出しの有無では判定できません。

### 特定ファイルの除外

`.husky/pre-commit` に追加:

```bash
# 自動生成ファイルはスキップ
STAGED_FILES=$(git diff --cached --name-only)
# 除外対象でないファイルリストを取得
NON_GENERATED_FILES=$(echo "$STAGED_FILES" | grep -vE '^(package-lock\.json|yarn\.lock|pnpm-lock.yaml|.*\.generated\..*)$')

# 除外対象でないファイルがなければスキップ
if [ -z "$NON_GENERATED_FILES" ]; then
    echo "Only auto-generated files staged - skipping review"
    exit 0
fi
```

---

## トラブルシューティング

### "claude: command not found"

```bash
# Claude CLIの確認
which claude

# パスの確認
echo $PATH

# シェル設定の再読み込み
source ~/.zshrc  # または ~/.bashrc
```

### Hookが実行されない

```bash
# Huskyの再インストール
rm -rf .husky
npm install
npx husky init

# 手動でhookを再作成
# （上記のセットアップスクリプトを再実行）
```

### レビューが遅い

- 大きな差分は複数のコミットに分割
- 不要なファイルを `.gitignore` に追加
- `--no-verify` で一時的にスキップ

### 誤検出が多い

1. `scripts/review-prompts.sh` にあるレビュワーの観点を調整
2. プロジェクト固有の許可パターンを追加
3. Issue で報告してルールを改善

---

## コマンドリファレンス

| コマンド                          | 説明                                          |
| --------------------------------- | --------------------------------------------- |
| `git commit`                      | 自動レビュー実行（pre-commit hook）           |
| `/code-review`                    | Claude Code内で手動レビュー                   |
| `npm run code-review`             | ステージ済み変更をClaude Codeでレビュー       |
| `npm run code-review:branch`      | ブランチ全体をClaude Codeでレビュー           |
| `npm run code-review:codex`       | Codex CLIでレビュー                           |
| `npm run code-review:copilot`     | Copilot CLIでレビュー（従量課金・オプトイン） |
| `npm run code-review:gemini`      | Gemini CLIでレビュー                          |
| `npm run code-review:cursor`      | Cursor Agentでレビュー                        |
| `git commit --no-verify`          | レビューをスキップ                            |
| `SKIP_CLAUDE_REVIEW=1 git commit` | 環境変数でスキップ                            |

---

## セルフレビューとの関係

この自動レビューは [セルフレビュー](./self-review.md) を補完するものです:

| 観点           | セルフレビュー             | 自動レビュー           |
| -------------- | -------------------------- | ---------------------- |
| 実行タイミング | PR作成後・マージ前         | コミット時（自動）     |
| 範囲           | 包括的（設計、テスト含む） | コード変更のみ         |
| 深さ           | 詳細（15-30分）            | 高速（数十秒）         |
| 目的           | 品質保証の証跡作成         | 明らかな問題の早期検出 |

**推奨フロー**:

1. 開発中 → 自動レビューで継続的にチェック
2. PR作成後 → セルフレビューで包括的に確認（PR の head SHA を対象に 1 回）
3. fix commit 後 → チームレビューで最終確認

---

## 参考リンク

- [Claude Code 公式](https://claude.ai/code)
- [Husky 公式](https://typicode.github.io/husky/)
- [Claude Code Best Practices](https://www.anthropic.com/engineering/claude-code-best-practices)
