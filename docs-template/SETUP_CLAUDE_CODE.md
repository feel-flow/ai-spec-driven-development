# Claude Code セットアップガイド

このガイドでは、Claude Code (claude.ai/code) を AI仕様駆動開発プロジェクトで使用するための初期設定を説明します。

## 目次

1. [Claude Codeとは](#claude-codeとは)
2. [初期セットアップ](#初期セットアップ)
3. [AGENTS.mdの設定](#agentsmdの設定)
4. [プロジェクトコンテキストの提供](#プロジェクトコンテキストの提供)
5. [効果的な使い方](#効果的な使い方)
6. [トラブルシューティング](#トラブルシューティング)

## Claude Codeとは

Claude Code は、Anthropic社が提供するAI開発アシスタントで、以下の特徴があります：

- **大規模コンテキスト**: 200K+ トークンの長大なコンテキストウィンドウ
- **高度な推論能力**: 複雑な設計判断やアーキテクチャ提案に強い
- **日本語対応**: 日本語での自然な対話が可能
- **マルチターン対話**: 継続的な対話で段階的に開発を進められる

## 初期セットアップ

### ステップ1: Claude Pro アカウントの取得（5分）

1. **Claude.ai にアクセス**

   ```
   https://claude.ai
   ```

2. **アカウント作成**
   - メールアドレスで登録
   - または Google/GitHub アカウントで認証

3. **Claude Pro へアップグレード（推奨）**
   - 無料版でも使用可能ですが、Pro版推奨の理由：
     - より多くのメッセージ送信が可能
     - 優先的なアクセス
     - より高速な応答
   - 月額 $20

### ステップ2: Claude Code へアクセス（1分）

1. **Claude Code にアクセス**

   ```
   https://claude.ai/code
   ```

2. **機能確認**
   - コード補完機能が有効か確認
   - ファイルアップロード機能の確認
   - プロジェクト作成機能の確認

## AGENTS.mdの設定

`AGENTS.md` は、Claude Code・Codex・Cursor など全 AI ツール共通の唯一の入口です。Claude Code はこのファイルを直接読むため、`CLAUDE.md` は標準では作りません。

### Claude Code が AGENTS.md を読む条件

[Claude Code 公式ドキュメント](https://code.claude.com/docs/en/memory#agents-md)に基づく条件は次のとおりです。

- **バージョン**: v2.1.277 以降（`claude --version` で確認）。v2.1.281 より前は、Amazon Bedrock 経由やテレメトリ無効など一部のセッションで読めないため、v2.1.281 以降を推奨
- **`CLAUDE.md` 系のファイルが無いこと**: 作業ディレクトリとその上位に、`CLAUDE.md`・`.claude/CLAUDE.md`・`CLAUDE.local.md` のどれも無い場合に読む。1 つでもあると、既定の設定では `AGENTS.md` を読まない
- **判定に影響しないもの**: ユーザー共通の `~/.claude/CLAUDE.md` と、プロジェクトの `.claude/rules/`。どちらも `AGENTS.md` と一緒に読み込まれる

> **注意**: Claude Code の `/init` は `CLAUDE.md` を生成します。生成すると `AGENTS.md` が読まれなくなるため、標準構成では使いません。個人用の `CLAUDE.local.md` を置いた場合も同じです。併用したいときは、`/config` の Project instructions を `claude-md-and-agents-md` にすると両方が読み込まれます。

**直接読めない環境の互換策**: 次のどれかに当たる場合は、`AGENTS.md` と同じ場所に下の 1 行だけを書いた `CLAUDE.md` を置きます。(1) v2.1.277 より前の Claude Code を使うメンバーがいる、(2) `/config` の Project instructions を `claude-md` にしている、(3) `AGENTS.md` を読む組み込みプラグインを `/plugin` で無効にしていて、`/config` に Project instructions が出ない。ルールの本文は `AGENTS.md` にだけ書き、`CLAUDE.md` へ複製しません。

```markdown
@AGENTS.md
```

**既に `CLAUDE.md` があるプロジェクト**: 内容を `AGENTS.md` へ移してから `CLAUDE.md` を削除します。直接読めない環境が残る間は、削除せずに上の 1 行へ置き換えます。

### ステップ1: AGENTS.md ファイルの作成（10分）

プロジェクトルートに `AGENTS.md` を作成します。既にある場合は次のコマンドで上書きせず、足りない項目だけを追記してください。[ff-dev-toolkit](https://github.com/feel-flow/ff-dev-toolkit) プラグインを使う場合は、`/init-agents-md` でも作成できます。

`````bash
# プロジェクトルートで実行
cat > AGENTS.md << 'EOF'
# AIエージェント向けガイド

## 🚨 必須: 作業開始前にMASTER.mdを必ず参照

**このプロジェクトで作業を開始する前に、必ず `docs-template/MASTER.md` を読み、内容を理解してください。**

## プロジェクトコンテキスト

このプロジェクトは、AI駆動開発のためのコア7文書を起点とする構造を採用しています（プロジェクトの成長に応じて拡張可能）：

1. **MASTER.md** - プロジェクト全体の概要とルール
2. **PROJECT.md** - ビジネス要件と目標
3. **ARCHITECTURE.md** - 技術アーキテクチャ
4. **DOMAIN.md** - ビジネスロジックとドメインモデル
5. **PATTERNS.md** - 実装パターンとコーディング規約
6. **TESTING.md** - テスト戦略と品質基準
7. **DEPLOYMENT.md** - デプロイメント手順

## 作業フロー

### 1. プロジェクト開始時
```

1. AGENTS.md を確認（このファイル）
2. docs-template/MASTER.md を読み込む
3. プロジェクトの技術スタックと要件を理解
4. 実装優先順位を確認（Phase 1: MVP → Phase 2: 拡張 → Phase 3: 最適化）
5. コーディング規約を理解

```

### 2. コード生成時
```

1. MASTER.mdのコード生成ルールを適用
2. 禁止事項を回避（any型、マジックナンバー、console.log等）
3. セキュリティ要件を満たす
4. パフォーマンス目標を考慮
5. テストコードも同時生成
6. 🚨 情報不足時は推論せず必ず確認を求める

```

### 3. コードレビュー時
```

1. MASTER.mdのチェックリストを確認
2. 型安全性が確保されているか確認
3. エラーハンドリングが適切か確認
4. セキュリティ要件を満たしているか確認

````

## 🚨 情報不足時の確認ルール（必読）

AIエージェントは、ドキュメント生成やコード生成時に**情報が不足している場合、推論で埋めずに必ず確認を求めること**。

### 必須確認が必要な情報
- プロジェクト名、ターゲットユーザー、主要機能
- 技術スタック（データベース種別、認証方式、API形式等）
- パフォーマンス・セキュリティ・スケーラビリティ要件
- ビジネス要件（予算、期間制約等）

### 確認の出力形式
```markdown
⚠️ 情報不足により確認が必要です

【必須確認事項】
1. データベース種別
   - 理由: PostgreSQLとMongoDBで設計が大きく異なるため
   - 推奨: PostgreSQL（リレーショナル）/ MongoDB（ドキュメント指向）
   - 確認してください: どちらを使用しますか？

2. [その他の不足情報]
   ...

【次のステップ】
上記を確認後、「[確認された情報]で進めてください」と指示してください。
````

### 推論が許容される範囲（明記が必須）

- TypeScript strict mode: 常に有効（明記）
- テストカバレッジ: 80%以上（明記）
- マジックナンバー禁止: 常に適用（明記）
- エラーハンドリング: Result pattern（明記）

詳細は `docs-template/MASTER.md` の「情報不足時の必須確認プロトコル」を参照。

---

## コーディング規約（重要）

| ルール                   | 適用方法                                                          |
| ------------------------ | ----------------------------------------------------------------- |
| **マジックナンバー禁止** | 名前付き定数を使用。単位・有効範囲をコメントに記載                |
| **型安全性**             | TypeScript strict: true, any型禁止（unknownまたは適切な型を使用） |
| **ファイルサイズ**       | ソフトリミット: 500行, ハードリミット: 800行                      |
| **関数サイズ**           | 30行以下を目標                                                    |
| **テストカバレッジ**     | 80%以上                                                           |
| **エラーハンドリング**   | Result pattern使用、console.logは本番環境で禁止                   |
| **未使用コード**         | 未使用のimport・変数は即座に削除                                  |

### 命名規則

| 対象                 | 規則             | 例                                 |
| -------------------- | ---------------- | ---------------------------------- |
| 変数・関数           | camelCase        | `userName`, `isActive`             |
| 定数                 | UPPER_SNAKE_CASE | `MAX_RETRY_COUNT`                  |
| 型・インターフェース | PascalCase       | `UserProfile`, `ApiResponse`       |
| ファイル（コード）   | kebab-case       | `user-service.ts`, `api-client.ts` |
| ディレクトリ（docs） | 数字-英語小文字  | `01-context`, `02-design`          |
| ファイル（docs）     | 英語大文字.md    | `MASTER.md`, `ARCHITECTURE.md`     |

詳細は `docs-template/03-implementation/CONVENTIONS.md` を参照

## アーキテクチャパターン

- Clean Architecture
- Repository Pattern
- CQRS (Command Query Responsibility Segregation)
- Event-Driven Architecture
- Dependency Injection

## セキュリティ要件

- Input sanitization（入力サニタイゼーション）
- SQL injection prevention（SQLインジェクション対策）
- XSS protection（XSS対策）
- CSRF protection（CSRF対策）
- Proper authentication/authorization（認証・認可）
- HTTPS usage（HTTPS使用）
- Environment variable management（環境変数管理）

## パフォーマンス目標

- Page load time: < 3 seconds
- API response time: < 200ms (95th percentile)
- Concurrent users: 1000

## 実装優先順位

1. **Phase 1: MVP** - 必須機能のみ
2. **Phase 2: Extension** - 追加機能
3. **Phase 3: Optimization** - パフォーマンスとスケーラビリティ

## プロンプトの例

### コード生成時

```
このプロジェクトで作業を開始する前に、docs-template/MASTER.mdの内容を確認し、以下の点を理解してください：
- 技術スタック（TypeScript、React、Node.js等）
- コード生成ルール（型安全性、エラーハンドリング等）
- 禁止事項（any型、マジックナンバー等）
- 実装優先順位（Phase 1のMVP機能等）

その後、[具体的なタスク]を実装してください。
```

### 設計レビュー時

```
docs-template/02-design/ARCHITECTURE.mdの内容に基づいて、以下の設計案をレビューしてください：
- Clean Architectureの原則に従っているか
- レイヤー間の依存関係は適切か
- セキュリティ要件を満たしているか
- パフォーマンス目標を達成できるか

[設計案の詳細]
```

### テストコード生成時

```
docs-template/04-quality/TESTING.mdのテスト戦略に従って、以下の機能のユニットテストを生成してください：
- AAA pattern (Arrange-Act-Assert) を使用
- モックを適切に設定
- エッジケースをカバー
- カバレッジ80%以上を目指す

[テスト対象の機能]
```

## よくある間違いと回避方法

### ❌ よくある間違い

1. **MASTER.mdを参照せずにコード生成**
   - 結果: プロジェクトの技術スタックと異なる実装
   - 回避: 必ずMASTER.mdを最初に読み込む

2. **マジックナンバーの使用**

   ```typescript
   // ❌ 間違い
   if (user.age > 18) {
     /* ... */
   }

   // ✅ 正しい
   const MINIMUM_AGE = 18; // 成人年齢（歳）
   if (user.age > MINIMUM_AGE) {
     /* ... */
   }
   ```

3. **any型の使用**

   ```typescript
   // ❌ 間違い
   const data: any = response.data;

   // ✅ 正しい
   interface ApiResponse {
     data: unknown;
   }
   const data: ApiResponse = response.data;
   ```

## 🤖 作業スタイル

### 進め方

1. 複雑な作業はバックグラウンドで効率的に実行する（品質ゲートの実行中は、その対象ファイルを編集しない。編集したら測り直す。バックグラウンドでは出力をパイプせず素のまま流し、絞り込みは完了後の出力ファイルに対して行う）
2. 定期的に進捗を報告する
3. 専門用語を避け、分かりやすい言葉で説明する
4. エラー発生時は次にやるべきことを具体的に案内する

### 報告テンプレート

```text
✅ 完了しました
- [完了した作業の説明]
- 確認: [実行した確認とその結果。未実施ならその旨]

⏳ 作業中...
- [現在の作業内容]
- 残り: [残っている作業]

❌ 問題が見つかりました
- [問題の説明]
- 次のステップ: [具体的な解決手順]
```

## 🚨 Git Workflow（必須）

**常にIssue作成から始める。セルフレビューは PR 作成後に行い、結果は PR 本文へ追記（`gh pr edit --body-file`）すること。**

### ワークフロー

1. **Issue作成** → `gh issue create --title "タイトル" --body "説明"`
2. **Branch作成** → `git checkout -b feature/#123-description`（developから）
3. **実装** → MASTER.mdの規約に従う
4. **テスト実行** → 全テスト合格必須
5. **Commit** → `git commit -m "feat: #123 説明"`
6. **Push + PR作成** → `gh pr create --base develop`（`Closes #XXX` 付き。セルフレビューセクションは枠だけ）
7. **セルフレビュー** → PR の head SHA を対象に後述のチェックリストを確認し、指摘は修正して push、結果を PR 本文へ追記
8. **マージ後** → developに戻り、featureブランチを削除

### ブランチ命名

- `feature/#{issue}-{description}` — 新機能
- `fix/#{issue}-{description}` — バグ修正
- `chore/#{issue}-{description}` — メンテナンス

### コミットメッセージ形式

Types: `feat`, `fix`, `docs`, `style`, `refactor`, `test`, `chore`

形式: `<type>: #<issue> <subject>`

### レビュー指摘への対応

レビュー指摘を修正した際は、以下の形式でコメントすること:

```
@reviewer-username ご指摘ありがとうございました！
変更内容は commit abc1234 に反映されています。
```

## 🚨 セルフレビューチェックリスト（マージ前に必須）

PR 作成後・マージ前に以下を確認すること:

1. **DRY原則**: 重複コード・インポート・マジックナンバーなし
2. **コード品質**: 型注釈、エラーハンドリング、命名規則、デバッグログなし
3. **Import整理**: stdlib → サードパーティ → ローカル（未使用なし）
4. **テスト**: 新規テスト追加、既存テスト更新、全テスト合格
5. **自動チェック**: lint通過、ビルド成功、hook成功

## スコープ外問題の取り扱い

作業中にスコープ外の問題を発見した場合、起票する前に **YAGNI → 同 PR でインライン修正 → 既存の open `bundle` へ追記 → `bundle` 単位で新規起票** の順で判定する（詳細: `docs-template/05-operations/deployment/workflow-principles.md` の原則2）。

1. **YAGNI** — 現在の根拠（再現例・利用者影響・運用上の痛み・レビュー根拠）も受け入れ条件も示せなければ、修正も起票もせず理由だけ報告する
2. **同 PR でインライン修正** — 仕様判断・別モジュール波及・独立した検証・変更 10 行超のどれにも明確に該当しなければ、現 PR の fix commit に束ねる
3. **既存の open `bundle` へ追記** — 上のどれかに該当するなら、同じテーマの open `bundle` を探してチェックリスト 1 行をコメントで追記する
4. **`bundle` 単位で新規起票** — 統合先が無いときだけ、同テーマの発見を 1 つの `bundle` にまとめて起票する

`bundle` ラベルが無いリポジトリでは、`bundle` をテーマの合うカテゴリ Epic と読み替える（追記は Epic へのコメント、起票は Epic の sub-issue）。

```bash
gh label list --search bundle --json name
gh issue list --state open --label bundle --limit 200 --json number,title,url
gh issue comment <bundle番号> --body "- [ ] 発見の要約（発見元: PR #NNN）"
```

報告形式:

```
📋 スコープ外の発見: [要約]
判定: YAGNI（理由: …） / 同 PR で修正（commit abc1234） / bundle #XXX へ追記 / bundle #XXX を新規起票
```

## よくある問題

| 問題        | 解決方法                             |
| ----------- | ------------------------------------ |
| ポート競合  | 実行中のプロセスを確認               |
| CORS エラー | バックエンドのCORS設定を確認         |
| 型エラー    | 型チェックコマンドでエラー箇所を特定 |
| テスト失敗  | ローカルでテスト実行し、差分を確認   |

## 参照ドキュメント

- `docs-template/MASTER.md` - プロジェクト概要とルール
- `docs-template/01-context/PROJECT.md` - ビジネス要件
- `docs-template/02-design/ARCHITECTURE.md` - 技術アーキテクチャ
- `docs-template/02-design/DOMAIN.md` - ビジネスロジック
- `docs-template/03-implementation/PATTERNS.md` - 実装パターン
- `docs-template/04-quality/TESTING.md` - テスト戦略
- `docs-template/05-operations/DEPLOYMENT.md` - デプロイメント手順

---

**重要**: このガイドは、AIエージェントが一貫性のある高品質なコードを生成するためのものです。必ずMASTER.mdと併せて参照してください。
EOF
`````

### ステップ2: プロジェクト固有のカスタマイズ（15分）

あなたのプロジェクトに合わせて `AGENTS.md` をカスタマイズします。

> **共通ルールは `AGENTS.md` だけに書く**:
> 作業スタイル、Git Workflow、セルフレビューチェックリストなどの共通ルールは、ツール別のファイルへ複製しません。
> `.github/copilot-instructions.md`（GitHub Copilot）や `.cursorrules`（Cursor）には、`AGENTS.md` への案内とそのツールだけの設定を書きます。
> 例外として、GitHub Copilot には `AGENTS.md` を読まない機能があるため、コーディングルールの要点も書きます。
> Claude Code だけに伝えたい指示は `.claude/rules/` に置きます。
> 詳細は [AIツール設定ファイルのベストプラクティス](https://github.com/feel-flow/ai-spec-driven-development/blob/HEAD/docs/AI_CONFIG_BEST_PRACTICES.md) を参照してください。

**例1: Reactプロジェクトの場合**

```markdown
## プロジェクト固有のルール

### React コンポーネント

- 関数コンポーネントを使用
- Hooksを活用
- PropTypesではなくTypeScriptの型を使用
- styled-componentsでスタイリング

### 状態管理

- Zustandを使用
- グローバル状態は最小限に
- ローカル状態を優先
```

**例2: Node.js APIプロジェクトの場合**

```markdown
## プロジェクト固有のルール

### API設計

- RESTful API設計原則に従う
- OpenAPI 3.0仕様を使用
- バージョニング: /api/v1/...

### エラーハンドリング

- Result pattern を使用
- HTTP status codeを適切に設定
- エラーメッセージは構造化
```

## プロジェクトコンテキストの提供

### ステップ1: MASTER.mdをアップロード（2分）

1. **Claude Code で新しいプロジェクトを作成**
   - プロジェクト名を入力（例: "My AI-Driven Project"）

2. **MASTER.mdをアップロード**

   ```
   1. Claude Code の画面で「ファイルをアップロード」をクリック
   2. docs-template/MASTER.md を選択
   3. アップロード完了を待つ
   ```

3. **コンテキスト確認プロンプト**

   ```
   このMASTER.mdの内容を確認し、プロジェクトの技術スタック、
   コーディング規約、実装優先順位を理解してください。

   理解した内容を簡潔に要約してください。
   ```

### ステップ2: 関連ドキュメントの追加（5分）

必要に応じて他のドキュメントもアップロードします：

```
- docs-template/02-design/ARCHITECTURE.md（アーキテクチャ検討時）
- docs-template/02-design/DOMAIN.md（ビジネスロジック実装時）
- docs-template/03-implementation/PATTERNS.md（実装パターン確認時）
- docs-template/04-quality/TESTING.md（テスト作成時）
```

## 効果的な使い方

### 1. マルチターン対話の活用

Claude Codeは複数回の対話を通じて段階的に開発を進めるのが得意です：

```
あなた: ユーザー認証機能を実装したいです。MASTER.mdの要件に従って設計案を提案してください。

Claude: [設計案を提案]

あなた: 良いですね。では、まずUser entityから実装してください。

Claude: [User entity実装]

あなた: テストコードも追加してください。

Claude: [テストコード追加]
```

### 2. 大規模コンテキストの活用

Claude Codeは大量のコードを一度に処理できます：

```
プロンプト例：
以下のファイル全体をレビューし、MASTER.mdのコーディング規約に違反している箇所を指摘してください：
- src/services/user-service.ts
- src/repositories/user-repository.ts
- src/models/user.ts

[ファイル内容をペースト]
```

### 3. アーキテクチャ設計の相談

Claude Codeは複雑な設計判断に強いです：

```
プロンプト例：
このプロジェクトで以下の2つのアプローチを検討しています。
MASTER.mdのアーキテクチャパターン（Clean Architecture、Repository Pattern）
に照らし合わせて、どちらが適切か分析してください：

アプローチA: [詳細]
アプローチB: [詳細]

評価基準:
- 保守性
- テスタビリティ
- パフォーマンス
- スケーラビリティ
```

### 4. コードレビュー

既存コードのレビューを依頼：

```
プロンプト例：
以下のPull Requestをレビューしてください。
MASTER.mdの以下の観点でチェックしてください：
- 型安全性
- エラーハンドリング
- セキュリティ
- パフォーマンス
- コーディング規約

[コード diff をペースト]
```

## トラブルシューティング

### 問題1: Claude Codeがプロジェクトルールを無視する

**原因**: `AGENTS.md` が読み込まれていない、またはMASTER.mdの内容を忘れている

**解決策**:

まず `/memory` を実行し、一覧に `AGENTS.md` があるか確認します（v2.1.280 以降で表示されます）。無い場合は、[読み込みの条件](#claude-code-が-agentsmd-を読む条件)を確かめてください。`CLAUDE.md` や `CLAUDE.local.md` が残っている場合のほか、`/config` の Project instructions が `claude-md` か `managed-only` になっている場合も読まれません。

読み込まれている場合は、MASTER.mdの再確認を依頼します。

```
プロンプト例：
もう一度 docs-template/MASTER.md の内容を確認してください。
特に以下の点に注意してコードを生成してください：
- マジックナンバー禁止
- any型禁止
- エラーハンドリング必須
```

### 問題2: 生成されたコードの品質が低い

**原因**: プロンプトが曖昧、またはコンテキスト不足

**解決策**:

1. **具体的な要件を明示**

   ```
   ❌ 悪い例:
   「ユーザー管理機能を作って」

   ✅ 良い例:
   「MASTER.mdのClean Architectureパターンに従って、
   以下の機能を持つユーザー管理機能を実装してください：
   - ユーザー登録（メールアドレス、パスワード）
   - ユーザー認証（JWT使用）
   - パスワードハッシュ化（bcrypt使用）
   - エラーハンドリング（Result pattern使用）
   - ユニットテスト（80%以上のカバレッジ）」
   ```

2. **参照ドキュメントを明示**

   ```
   「docs-template/03-implementation/PATTERNS.mdのRepository Patternに従って実装してください」
   ```

### 問題3: コンテキストウィンドウの制限

**原因**: アップロードしたファイルが多すぎる、または大きすぎる

**解決策**:

1. **必要なファイルのみアップロード**
   - MASTER.mdは必須
   - その他は必要に応じて

2. **重い処理はスキル（サブエージェント）で実行**
   - コードレビュー、全コードベーススキャンなど、10ファイル以上を読み込む処理はスキルとして実行
   - サブエージェントは独立コンテキストで動作し、メインセッションのトークン枠を消費しない
   - 詳細は [Commands vs Skills ガイド](https://github.com/feel-flow/ai-spec-driven-development/blob/HEAD/docs/CLAUDE_CODE_COMMANDS_SKILLS.md) を参照

3. **ファイルを分割してアップロード**
   - 大きなファイルは必要な部分のみ抽出

4. **要約を活用**

   ```
   「MASTER.mdの内容を要約して、今回の実装に必要な部分のみ教えてください」
   ```

### 問題4: Claude Codeの応答が遅い

**原因**: 大量のコードを一度に生成している、またはサーバーが混雑

**解決策**:

1. **段階的に実装**

   ```
   一度に全機能を実装するのではなく、以下の順で段階的に：
   1. インターフェース定義
   2. 基本実装
   3. エラーハンドリング
   4. テストコード
   ```

2. **Claude Pro を利用**
   - 優先アクセスで応答が速くなる

## ベストプラクティス

### 1. プロジェクト開始時のテンプレート

新しいプロジェクトを開始する際のプロンプトテンプレート：

```
# 新規プロジェクト開始

## プロジェクト情報
- プロジェクト名: [プロジェクト名]
- 技術スタック: [TypeScript, React, Node.js, etc.]
- アーキテクチャ: Clean Architecture
- データベース: [PostgreSQL, MongoDB, etc.]

## 実装する機能（Phase 1 MVP）
1. [機能1]
2. [機能2]
3. [機能3]

## 必須制約（docs-template/MASTER.mdより）
- TypeScript strict mode
- マジックナンバー禁止
- any型禁止
- エラーハンドリング必須（Result pattern）
- テストカバレッジ 80%+

## 今回のタスク
[具体的なタスク内容]

## 期待する成果物
- [ファイル1]
- [ファイル2]
- テストコード
```

### 2. コードレビューのテンプレート

```
# コードレビュー依頼

## レビュー対象
[ファイルパスまたはPR番号]

## チェック項目（docs-template/MASTER.mdより）
- [ ] 型安全性（any型なし）
- [ ] マジックナンバーなし
- [ ] エラーハンドリング適切
- [ ] セキュリティ要件満たす
- [ ] パフォーマンス目標考慮
- [ ] テストコード付き

## 特に注意すべき点
[プロジェクト固有の注意点]

## コード
[コードをペースト]
```

### 3. バグ修正のテンプレート

```
# バグ修正依頼

## 発生している問題
[問題の詳細]

## 再現手順
1. [手順1]
2. [手順2]
3. [手順3]

## 期待する動作
[期待する動作]

## 現在の動作
[現在の動作]

## 関連コード
[問題のあるコードをペースト]

## 制約（docs-template/MASTER.mdより）
- MASTER.mdのコーディング規約を遵守
- 既存のテストを壊さない
- 新しいテストを追加
```

## チームでの利用

### 共有設定

チームで Claude Code を使う場合、AGENTS.md をリポジトリに含めることで設定を共有できます。他の AI ツールを使うメンバーとも同じルールを共有できます：

```bash
# リポジトリに追加
git add AGENTS.md
# 互換用の CLAUDE.md を作った場合や、既存の CLAUDE.md を削除・変更した場合は、次の行も実行する
# git add CLAUDE.md
git commit -m "Add shared AI agent guide"
git push origin main
```

### チームメンバー向けオンボーディング

新しいチームメンバーには以下を共有：

1. **この SETUP_CLAUDE_CODE.md**
2. **AGENTS.md**（全 AI ツール共通の入口とプロジェクト固有のルール）
3. **docs-template/MASTER.md**（プロジェクト全体のルール）

## まとめ

Claude Code のセットアップは以下の3ステップ：

1. **アカウント取得**（5分）
   - Claude Pro 推奨（月額 $20）

2. **AGENTS.md 作成**（25分）
   - テンプレートをカスタマイズ
   - プロジェクト固有のルールを追加

3. **コンテキスト提供**（7分）
   - MASTER.md をアップロード
   - 関連ドキュメントを追加

**合計所要時間**: 約40分

### 次のステップ

1. ✅ Claude Code のセットアップ完了
2. → [GETTING_STARTED_NEW_PROJECT.md](./GETTING_STARTED_NEW_PROJECT.md) で実際のプロジェクト開始
3. → [docs-template/MASTER.md](./MASTER.md) で詳細なプロジェクトルール確認
4. → [ACE サイクル運用手順](./05-operations/deployment/ace-cycle.md) でマージ後の知見体系化を設定。エントリ ID は **PRスコープ式** `ACE-<PR番号>-<連番>`（採番ルールの SSOT は [エントリID規則](./08-knowledge/PLAYBOOK.md#エントリid規則)）

---

**参考リンク**:

- [Claude.ai](https://claude.ai)
- [Claude Code](https://claude.ai/code)
- [Anthropic Documentation](https://docs.anthropic.com/)
- [MASTER.md](./MASTER.md)
- [AGENTS.md](../AGENTS.md)
