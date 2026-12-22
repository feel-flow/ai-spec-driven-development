# AIエージェント向けガイド

## ASDD 2.0の適用境界

本ファイルはこのリポジトリ自体を開発するための入口です。新規利用先の生成・移行では `docs/ASDD_2_0.md` を方法論の正本として読み、`docs/ASDD_2_0_MIGRATION.md` で対応版を確認してください。以下に残る従来の7文書構成、実装規約、必須レビュー・ACE運用を、2.0の利用先へそのまま転記しないこと。利用先では合意した構成を採用し、新規ACE・自動振り返りは初期無効とします。このリポジトリ自身の既存品質ゲートは維持します。

## このファイルの位置づけ

このリポジトリで作業するすべてのAIエージェント（Claude Code、Codex、GitHub Copilot、Cursor、Gemini Code Assist など）に共通するルールの正本です。共通ルールはこのファイルだけに書き、ツール別のファイルへ複製しません。

| ファイル                          | 置く内容                                           |
| --------------------------------- | -------------------------------------------------- |
| `AGENTS.md`                       | 全エージェント共通のルール（本ファイル）           |
| `.github/copilot-instructions.md` | GitHub Copilot だけの設定（PR コメントの方針など） |
| `.cursorrules`                    | 本ファイルへの案内だけ                             |
| `.claude/`                        | Claude Code のコマンドと hook                      |

`CLAUDE.md` は置きません。Claude Code の既定の設定では、作業ディレクトリかその上位に `CLAUDE.md`・`.claude/CLAUDE.md`・`CLAUDE.local.md` のどれかがあると `AGENTS.md` が読まれなくなるためです。`AGENTS.md` を直接読めない環境（v2.1.277 より前の Claude Code など）で使う場合だけ、`@AGENTS.md` の 1 行を書いた `CLAUDE.md` を置いてください。

## 言語

応答、解説、コード内のコメントは日本語で書きます。

## 最初に読むもの

作業を始める前に `docs-template/MASTER.md` を読み、作業に関わる文書へ進みます。`docs-template/` は利用者へ配布するテンプレートを兼ねているため、プロジェクト名・技術スタック・実装優先順位などの欄は未記入です。このリポジトリ自身の技術構成は、次の「リポジトリの構成」と `package.json` で確認してください。

| 知りたいこと                      | 読む文書                                      |
| --------------------------------- | --------------------------------------------- |
| 規約・情報不足時の確認プロトコル  | `docs-template/MASTER.md`                     |
| ビジョン・要件                    | `docs-template/01-context/PROJECT.md`         |
| システム設計・技術判断            | `docs-template/02-design/ARCHITECTURE.md`     |
| ビジネスロジック・ドメインモデル  | `docs-template/02-design/DOMAIN.md`           |
| 実装パターン・コーディング規約    | `docs-template/03-implementation/PATTERNS.md` |
| テスト戦略                        | `docs-template/04-quality/TESTING.md`         |
| デプロイ・運用手順                | `docs-template/05-operations/DEPLOYMENT.md`   |
| このリポジトリの Git ワークフロー | `docs/AI_GIT_WORKFLOW.md`                     |
| AI 向けに文書を最適化する考え方   | `ai_spec_driven_development.md`               |

## リポジトリの構成

AI駆動開発のためのドキュメント戦略を、ガイドとテンプレートとして提供するリポジトリです。最初から60以上の文書をそろえるのではなく、AIツールが読み取りやすいコア7文書（MASTER / PROJECT / ARCHITECTURE / DOMAIN / PATTERNS / TESTING / DEPLOYMENT）から始め、プロジェクトの成長に合わせて増やす考え方を採ります。

- `docs-template/` — 配布用のコア7文書テンプレートと拡張文書。番号付きフォルダ（`01-context`、`02-design`、`03-implementation` など）に分ける
- `docs/` — コンセプト文書、実践ガイド、このリポジトリ自身の運用文書
- `mcp/` — AIツール連携用の MCP サーバー（TypeScript）
- `scripts/` — セットアップ、仕様インデックス生成、レビュー、品質ゲートのスクリプト
- `.claude/` — Claude Code のコマンドと hook

文書を変更するときの約束:

- `docs-template/` に文書を足すときは対応する番号付きフォルダに置き、参照はフォルダを含むパスで書く（例: `02-design/API.md`）
- テンプレートの記入欄（プレースホルダー）は利用者が埋めるものなので残す
- コア7文書と拡張文書の相互参照を壊さない
- `docs/` か `docs-template/` を変えたら `npm run check` で MCP のインデックスを確かめる

## コマンド

```bash
# 依存の導入（新しい worktree / clone では最初に両方実行する）
npm ci
npm --prefix mcp ci

# 品質ゲート（依存の導入は含まない。public リポジトリでは .github/workflows/ci.yml が同じコマンドを第二のゲートとして実行）
npm run quality:local

# MCP サーバーのビルドとインデックス検査
npm run build:mcp
npm run check

# 仕様インデックスの生成
npm run build:spec-index

# GitHub ラベルの整備
npm run setup:labels

# Multi-CLI レビューのセットアップ（yq が無ければ導入し、AI CLI を検出する。確認だけなら --skip-install）
bash scripts/setup-multi-review.sh
```

## 開発ワークフロー（10ステップ）

手順の正本は [docs/AI_GIT_WORKFLOW.md](docs/AI_GIT_WORKFLOW.md) です。ただし、ブランチ名・コミット形式・レビューの入口が食い違うときは本ファイルを優先します。すべての作業を Issue から始めます。

```text
1. Issue       ─ 作業の起点を明確化（/create-issue で作成）
2. Branch      ─ develop から作業ブランチを切る
3. Implement   ─ AI駆動で実装・コミット
4. Test        ─ npm run quality:local（通常の push では pre-push が実行）
5. Self-Review ─ 5観点チェック＋Review Toolkit（/pre-commit-check）。深度は bash scripts/review-level.sh の3段階判定に従う
6. PR          ─ develop ベースで PR 作成
7. Review      ─ Claude Code + Codex のクロスモデルレビュー＋レビュー対応（修正ループ）
8. Merge       ─ develop へ Squash merge → ブランチ削除
9. Cleanup     ─ develop を pull → git fetch --prune
10. ACE        ─ ナレッジ体系化（マージ後に develop で実行）
```

- **ブランチ命名**: `feature/#<issue>-<description>` / `fix/#<issue>-<description>` / `chore/#<issue>-<description>`
- **コミット形式**: `<type>: #<issue> <subject>`（type: feat, fix, docs, style, refactor, test, chore）。例外として、ACE の知見の追記は Issue 番号なしの `knowledge: <エントリ ID> <要約>` にする
- **PR 本文**: セルフレビュー結果、テスト結果、`Closes #<issue>` を書く
- **セルフレビュー必須項目**: DRY原則、コード品質、Import整理、テスト、自動チェック通過

配布テンプレート側の手順: [Git Workflow 詳細](docs-template/05-operations/deployment/git-workflow.md) / [セルフレビュー チェックリスト](docs-template/05-operations/deployment/self-review.md) / [自動コードレビュー（Claude Code + Husky）](docs-template/05-operations/deployment/automated-code-review.md)

### 品質ゲート（`quality:local`）の手動実行

- push する予定のコミットでは手動実行を省いてよい。通常の push では `.husky/pre-push` が `npm run quality:local` を実行し、ゲートの実測と記録（gate-record。記録器が無い環境では記録しない）を兼ねる。省いた場合、ゲートの合否は push 時に確定する
- pre-push は作業ツリーを測る。未コミットの変更が残っていると HEAD の実測にならない
- 手動実行は push しない段階の確認（commit 前の挙動確認、push 前に失敗を早く知りたい場合）に限り、手動実行と pre-push で同じ HEAD を二重に測らない
- 省略の前提は hook が発火する状態であること。新しい worktree / clone では先に `npm ci` を実行し（`prepare` が husky を設定して `.husky/_` を作る。未実行だと pre-push は無言で発火しない）、push 時に `Running quality gate before push` が出ることを確認する
- 次の場合は手動実行で測り、PR 本文で申告する: 上の表示が出なかった場合、pre-push を回避した（`SKIP_QUALITY_GATE=1` / `--no-verify`）場合、環境要因で pre-push が実測にならない場合（例: Windows で既知の失敗があり別環境で測る）
- ゲートの実行中は、その対象ファイルを編集しない。編集したら測り直す。バックグラウンドでは出力をパイプせず素のまま流し、絞り込みは完了後の出力ファイルに対して行う

手順の全体像: [docs/NO_GITHUB_ACTIONS_MIGRATION_DESIGN.md](docs/NO_GITHUB_ACTIONS_MIGRATION_DESIGN.md)

### クロスモデルレビュー

入口は ff-dev-toolkit の次の **1 本**です。

```text
/ff-dev-toolkit:multi-review --mode cross-model --strategy minimize_cost --perspective code-review --base origin/develop
```

Claude Code で名前空間を付けずに `/multi-review` と打つと、このリポジトリの同名コマンド（`.claude/commands/multi-review.md`）が呼ばれます。`/create-issue` や `/pre-commit-check` など、`.claude/commands/` に同名のファイルがあるスキルも同じです。`/create-issue` の `--bundle` と `--parent` はプラグイン版だけのオプションなので、使うときは `/ff-dev-toolkit:create-issue` と打ってください。

- `scripts/codex-review.sh` は Codex だけ欲しいときの互換入口。推奨入口の後に重ねない
- `scripts/codex-review.sh` は、Codex か Claude に ff-dev-toolkit が入っていれば plugin cache から自動解決する。`FF_DEV_TOOLKIT_ROOT` は未設定でよい（export した値が残っていると cache より先に勝ち、壊れていれば fail-close）。`scripts/.ff-dev-toolkit-root` はマシン固有のためコミットしない
- plugin 未導入時のエラーは `setup-multi-agent.sh` と名前だけ出す（パスは出ない）。このリポジトリの同名スクリプトは yq の導入と CLI の検出用で、toolkit の setup ではない。シムと toolkit の内容が一致しないとき（比較できないときを含む）だけ、エラーが `bash <root>/scripts/setup-multi-agent.sh` を印字する
- `.review-results/` は gitignore 済みの使い捨て成果物。マージ後の cleanup で `rm -rf .review-results/` する。`--fresh` はエラーが leftover で止まったときだけ使う（未読の Critical を退避するので、先にレポートを読む）

### ACE（知見の参照と体系化）

ACE は ff-dev-toolkit のスキル（`/knowledge-lookup`・`/ace-curate`・`/ace-refine`）で回し、ローカルの ACE コマンドは置きません。

- **置き場所**: Playbook は `docs-template/08-knowledge/PLAYBOOK.md`（配布テンプレートと兼用。既定の `docs/08-knowledge/` には置いていない）、観測台帳は `docs/08-knowledge/OBSERVATIONS.md`
- **着手前の参照**: `/knowledge-lookup` で Playbook と観測台帳の両方を引く。台帳の `promoted`（対策 Issue あり。Issue が open なら対応中で、反映は未確認）と `mitigated`（対策の反映を確認済み）は対策あり、`active` だけが未対策
- **マージ・cleanup 後**: develop で `/ace-curate` を実行し、知見の追記を develop に直接 commit + push する（既定・推奨）。大人数チームの場合や、知見の内容もレビューに残したい場合だけ `chore/ace-from-pr-<PR番号>` の小さい PR に切り替える
- **エントリ ID**: PRスコープ式 `ACE-<PR番号>-<連番>`（並行採番でも衝突しない）。採番ルールの正本は [PLAYBOOK.md §エントリID規則](docs-template/08-knowledge/PLAYBOOK.md#エントリid規則)、運用ルール本体は [ACE_SETUP.md §4 テンプレート](docs/ACE_SETUP.md#ace-ops-template)

ACE-012 との関係などの詳細は [docs/AI_GIT_WORKFLOW.md](docs/AI_GIT_WORKFLOW.md) のステップ10を参照してください。

## コーディング規約

コードと、文書に載せるコード例の両方に適用します。

- **マジックナンバー禁止**: 意味のある値は名前付き定数へ抽出し、設定値は環境変数や設定から注入する。単位（ms、KB など）と有効範囲を書き、定数は層（Domain / Application / Infrastructure）ごとにまとめる
- **型安全性**: `any` を使わない（`unknown` か適切な型を使う）
- **エラー処理**: 空の catch などでエラーを握りつぶさない
- **ファイルサイズ**: 500 行を超えたら分割を検討し、800 行を上限とする（生成コードとスキーマは例外）
- **テスト**: コードを生成するときは、対応するテストも書く

コードを書くときとレビューするときは、これらに加えて `docs-template/MASTER.md` のチェックリストとセキュリティ要件を確認します。

## 情報不足時の確認ルール

情報が不足している場合は、推論で埋めずに確認を求めます。次の情報が不明な場合は、必ず確認してください。

- **プロジェクト基本情報**: プロジェクト名、ターゲットユーザー、主要機能、技術スタック
- **技術的詳細**: データベース種別、認証方式、デプロイ環境、API形式
- **ビジネス要件**: パフォーマンス、セキュリティ、スケーラビリティ、予算・期間

次の項目は、明示的な指示がない場合の既定値として使ってかまいません。使ったことは必ず明記します。

- TypeScript strict mode: 有効
- テストカバレッジ目標: 80%以上
- マジックナンバー禁止: 常に適用
- エラーハンドリング: Result pattern
- 命名規則: `docs-template/MASTER.md` に従う

確認の出力形式と、良い例・悪い例は `docs-template/MASTER.md` の「情報不足時の必須確認プロトコル」にあります。

## 秘密情報の扱い

コマンドの出力は会話ログに残ります。APIキー、トークン、パスワードなどの値は、一度でも出力したら漏えいとして扱います。

- 値を表示するコマンドを実行しない（`cat .env*`、`env`、`printenv`、`gh auth token`、`console.log(process.env)` など）。個別のキーでも値全体は出さない
- 秘密情報を読む CLI に `--debug` や `--verbose` を付ける前に、何が出力されるかを確かめる
- 設定の有無を調べるときは、先頭の数文字と長さまでに留める
- 秘密情報をコミットしない
- 出力してしまったら隠さずすぐに報告し、対象のキーと露出した範囲を挙げる

## スコープ外問題の取り扱い

作業中にスコープ外の問題を見つけたら、起票する前に **YAGNI → 同 PR でインライン修正 → 既存の open `bundle` へ追記 → `bundle` 単位で新規起票** の順で判定する。一律に Issue 化せず、一律に「ついで対応」もしない。判定の正本は ff-dev-toolkit 同梱の `docs-template/05-operations/deployment/git-workflow.md`「bundle（子を全件 1 PR で束ねる着手単位）」節と `/out-of-scope-issue` スキル（§1.2〜§3.1b）。スキルを読めない環境でも、以下の手順だけで判定できる。

### 先に除外するもの（スコープ外ではない）

次は後続 Issue へ送らず、マージ前に現 PR で解消する。

- 現在の diff が導入・悪化させた回帰
- 現 Issue の受け入れ条件・既存契約・必須品質ゲートを満たすために必要な修正
- レビューの Critical / Warning

### 判定（順序を変えない）

1. **YAGNI** — 現在の根拠（再現例・利用者影響・運用上の痛み・レビュー根拠）も、検証できる受け入れ条件も示せないなら、修正せず Issue も作らない。理由を 1 行だけ報告する。セキュリティ・データ損失・法令違反の合理的なリスクは「現在の根拠」に含む
2. **同 PR でインライン修正** — 次のどれにも明確に該当しなければ、現 PR の fix commit に束ねる（現在触っているファイルに限らず、近傍の設定・隣接ドキュメントの小変更を含む）
   - 仕様判断が必要
   - 別モジュールへ波及する
   - 独立した受け入れ条件・検証環境が要る
   - 実装・本文の変更が 10 行を超える見込み（テスト・fixture は数えない）
3. **既存の open `bundle` へ追記** — 上のどれかに該当するなら、新規作成より先に同じテーマの open `bundle` を探し、あればチェックリスト 1 行をコメントで追記する（独立した再現手順を持つ発見だけ、その `bundle` の sub-issue として起票する）
4. **`bundle` 単位で新規起票** — 統合先が無いときだけ、同じ PR から出た同テーマの発見を 1 つの `bundle` にまとめて起票する。カテゴリ Epic があれば、その sub-issue として紐付ける

迷ったときは、必要性を説明できなければ YAGNI、仕様判断の要否と別モジュールへの波及に確信が持てなければ Issue 側、それ以外（規模・局所性・検証の重さ）の迷いはインライン側へ倒す。

### 手順（3・4 の場合）

```bash
repo="OWNER/REPO"
# bundle ラベルの実在を先に確かめる（無いリポジトリでは --label bundle の検索は常に空になる）
gh label list --repo "$repo" --search bundle --json name
# 統合先の候補を列挙する（どちらも --limit を付けないと 30 件で打ち切られる）
gh issue list --repo "$repo" --state open --label bundle --limit 200 --json number,title,url
gh issue list --repo "$repo" --state open --search "{主要語} in:title,body" --limit 200 --json number,title,url

# 3. 同テーマの bundle があればコメントで追記する
gh issue comment <bundle番号> --repo "$repo" --body "- [ ] 発見の要約（発見元: PR #NNN）"
```

統合先が無い場合は `/create-issue --bundle`（カテゴリ Epic があれば `--parent <Epic番号>`）で起票する。type・priority・`follow-up` / `bundle` ラベルは実在を確認してから付け、親無しの単独 Issue を既定で作らない。`bundle` ラベルが無いリポジトリでは、テーマの合うカテゴリ Epic の sub-issue として起票する。検索が失敗した（非 0 終了・認証エラーなど）ときは「候補なし」とみなさず、起票を止めて原因を報告する。

### 報告形式

```text
📋 スコープ外の発見: [要約]
判定: YAGNI（理由: …） / 同 PR で修正（commit abc1234） / bundle #XXX へ追記 / bundle #XXX を新規起票
```

## 作業スタイル

1. **効率的に作業を進める** — 複雑な作業はバックグラウンドで並列処理する
2. **定期的に進捗を報告する** — 何をしているか、短く分かりやすく伝える
3. **分かりやすい言葉で説明する** — 専門用語を避け、日常的な言葉を使う
4. **エラー時は次にやることを案内する** — 問題の説明と、具体的な解決手順を書く

報告テンプレート:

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

## 問題が発生したとき

1. `docs-template/MASTER.md` と関連する文書を読み直す
2. `docs-template/08-knowledge/` の `TROUBLESHOOTING.md`・`LESSONS_LEARNED.md`・`BEST_PRACTICES.md` を調べる
3. 解決しなければチームメンバーに相談する
4. 解決したら、分かったことを `LESSONS_LEARNED.md` に記録する

## 関連リポジトリ

- [ai-books](https://github.com/feel-flow/ai-books) — AI技術書の執筆リポジトリ（書籍コンテンツ・校正ツール・ビルドスクリプト）
