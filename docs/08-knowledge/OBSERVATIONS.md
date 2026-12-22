# 振り返り観測台帳（Retrospective Observations）

> **運用の正本**: ff-dev-toolkit プラグインの `skills/retrospective/SKILL.md` の「観測の記録 — 観測台帳（起票の前段バッファ）」。本ファイルは `/retrospective` が記録する Problem / Keep 観測の蓄積バッファであり、手順・閾値・承認境界はスキル側だけが定義する（ここへ複製しない）。
>
> - 記録・畳み込み（同一性の判定）・昇格閾値・特急レーン・archived の条件・コミット規約は、すべてスキル側の規定に従う。**数値や判定基準を本ファイルへ複製しない** — 契約ゲートが固定しているのはスキル側の規定と、下の `Status` 値域行（本体と配布テンプレの一致・所在の接頭辞）だけで、それ以外にここへ写した規則は古くなっても検出されない
> - Frontmatter は付与しない（機械管理の蓄積ファイルで、ACE Playbook の分割ファイルと同じ扱い。`docs/MASTER.md` §Frontmatter の例外注記を参照）
> - 台帳はリポジトリごとに持つ。このファイルが無い場合、`/retrospective` がプラグインの `docs-template/08-knowledge/OBSERVATIONS.md` から作成する

## エントリ形式

新規エントリは次の形式で「エントリ一覧」の末尾へ追記する（ID は `OBS-<3 桁連番>`。既存の最大連番 +1）:

```markdown
<a id="obs-XXX"></a>

### OBS-XXX: [検索可能な主張 1 文のタイトル]

| Kind | problem または keep | Count | 1 |
| First | YYYY-MM-DD | Last | YYYY-MM-DD |
| Status | active | Issue | なし |

[本文 1〜3 文。1 文目 = 主張。problem / keep の文形と Count の意味論はスキル側「記録手順」が正本 — ここへ複製しない]

- YYYY-MM-DD: [1 行の実測メモ]（初回）

---
```

- メタ 3 行は行頭のパイプ区切りで書く（ACE Playbook のコンパクト正準フォーマットと同じ機械可読性の担保）
- `Status` の値域: `active`（蓄積中）/ `promoted`（Issue 昇格済み。`Issue` にリポジトリ修飾の発行番号 `owner/repo#N` を書く）/ `mitigated`（対策済み。対策が別の場所に定義済みのため昇格を見送った。`Issue` に対策の所在を `owner/repo#N` / `skill:<スキル名>` / `doc:<path>#<アンカー>` の書式で書く。条件の正本はスキル側）/ `archived`（休眠。条件の正本はスキル側。再発したら `active` へ戻す）
- 観測メモは再発のたびに 1 行追記する（セッション固有の長い叙述は書かない — 詳細が必要になるのは昇格時で、その時点の Issue 本文に書けばよい）

## エントリ一覧

<a id="obs-001"></a>

### OBS-001: Issue 棚卸しは、クローズ判定の前に全 Issue の主張を統合ブランチの実ファイル・設定へ一括照合すると解消済み・重複が機械的に見つかる

| Kind | keep | Count | 1 |
| First | 2026-09-06 | Last | 2026-09-06 |
| Status | active | Issue | なし |

Issue の本文を読むだけで判断せず、各 Issue が指す grep パターン・行数・設定値・関連 PR の state を 1 つの Bash で develop に対して照合してからクローズ判定に入る。本文の記述が古いまま残る Issue（行数・件数・前提の CI）は照合で初めて解消済みと分かる。

- 2026-09-06: open 37 件の棚卸しで、照合により 7 件（解消済み 4 / 重複 2 / 前提消失 1）をクローズ判定できた。照合なしでは #372（lint 緑化済み）と #288（GitHub Actions 廃止）は本文どおり有効に見えた（初回）

---

<a id="obs-002"></a>

### OBS-002: 30 件超の Issue 本文を 1 つの Bash ループで取得すると出力が persisted-output へ退避され、読み直しに複数ターンを要する

| Kind | problem | Count | 1 |
| First | 2026-09-06 | Last | 2026-09-06 |
| Status | active | Issue | なし |

多数の Issue 本文を一括取得すると出力上限を超えて別ファイルに落ち、Read を分割して読み直す往復が発生する → 本文はスクラッチパッドのファイルへ直接書き出し、最初の出力はタイトル・ラベル・日付の一覧に絞る。

- 2026-09-06: 33 件の `gh issue view` 出力（約 80KB）が退避され、Read 2 回で読み直した（初回）

---

<a id="obs-003"></a>

### OBS-003: 作業対象と無関係なプラグインの SessionStart hook が大容量コンテキストを注入し、セッション冒頭のコンテキストを消費する

| Kind | problem | Count | 1 |
| First | 2026-09-06 | Last | 2026-09-06 |
| Status | active | Issue | なし |

Vercel を使わないリポジトリでも Vercel プラグインの SessionStart hook が約 53KB の知識グラフを注入する → プラグインの hook 発火条件をプロジェクトの依存（`vercel` / `next` の有無）で絞れるかを、再発が続いたらプラグイン側へ提案する。

- 2026-09-06: ai-spec-driven-development（Vercel 依存なし）のセッション開始で 53.2KB の注入が persisted-output に退避された（初回）

---

<a id="obs-004"></a>

### OBS-004: PLAYBOOK を文字列パッチで更新するとき、エントリ境界を終端 `---` で切ると終端欠落エントリで隣のエントリまで範囲が伸びる

| Kind | problem | Count | 1 |
| First | 2026-09-06 | Last | 2026-09-06 |
| Status | active | Issue | なし |

旧形式エントリには終端 `---` を持たないものが混在するため、`---` を境界にした Helpful カウンター更新は次エントリの同名行まで巻き込んで一致数が合わなくなる → 境界は次の `<a id="ace-` アンカーで切り、書き換え前に一致行数が 1 であることを assert する。

- 2026-09-06: ACE-484-3 の Helpful +1 で assert が 2 回失敗し、境界をアンカーに変えて 3 回目で通った（初回）

---

<a id="obs-005"></a>

### OBS-005: ゲート通過を記録する仕組みが無いリポジトリでは、/close-issue の鮮度照合が毎回「判定不能」になる

| Kind | problem | Count | 4 |
| First | 2026-09-06 | Last | 2026-09-07 |
| Status | promoted | Issue | feel-flow/ai-spec-driven-development#515 |

`quality:local` がゲート記録（`record-gate-head.sh` 相当）を書かないため、`check-merge-freshness.sh` は実測対象を特定できず exit 2 を返し、実測とマージの窓は人手の再実行で埋めることになる → 再発が続けば、`quality:local` の末尾でゲート記録を書くか、pre-push hook に記録を組み込むことを本リポジトリの Issue として検討する。

- 2026-09-06: PR #498 の /close-issue で `REASON=実測対象の記録がありません`。直前に HEAD で quality:local を手動再実行して代替した（初回）
- 2026-09-06: PR #500 の /close-issue でも同じ REASON。fix commit 直前に quality:local を手動実行して代替（再発）
- 2026-09-06: PR #502 の /close-issue でも同じ REASON（3 回目・閾値到達）。マージ直前の HEAD で quality:local を手動再実行して代替
- 2026-09-06: 閾値到達により #515 へ昇格起票
- 2026-09-07: PR #519 の /close-issue でも同じ REASON（4 回目）。#515 は open。HEAD == リモート先端・作業ツリー clean・未 push 0 件を手動照合して代替した（再発）

---

<a id="obs-006"></a>

### OBS-006: Issue の AC に書く検証コマンドは、起票時に実行して「拾うべきものを拾う」ことを確かめてから書く

| Kind | problem | Count | 3 |
| First | 2026-09-06 | Last | 2026-10-16 |
| Status | promoted | Issue | feel-flow/feelflow-plugins#2156 |

AC の grep を頭で組んで起票すると、検出式の穴（表記の必須化・境界の欠落）がそのまま「残存なし」の緑になり、レビューで検出器ごと差し戻される → 起票前に既知の残存 1 件を含む状態でコマンドを実行し、その 1 件が検出されることを見てから AC に書く。

- 2026-09-06: Issue #499 の AC grep が `node.js` 表記を必須にしていて「Node 20+」を拾えず、Toolkit が Warning として検出器の是正を要求した（初回）
- 2026-09-07: Issue #517 の AC grep がファイル引数で 2 ファイルに限定されており、同じ無条件主張を持つ `.cursorrules` と `docs/FRONTMATTER_GUIDE.md` を拾えなかった。起票時に引数なしで実行していれば 4 ファイル出ていた（再発。ACE-519-1 として知見化）
- 2026-10-16: Issue #570 を `/out-of-scope-issue` で起票したとき、AC 2「Windows で `quality:local` の 4 段目が通る」を、その段を実行しないまま書いた。実装後に測ると他に 8 スイート以上が落ちていて（計 78 件）、AC を絞り直し、#572〜#577 として起票し直す往復になった（再発・Count 3）
- 2026-10-16: 昇格: SSOT develop `3abbab1` の `create-issue/SKILL.md` 手順 4 には「AC が前提にする値・資料・配置を実測したか」がある。`out-of-scope-issue/references/filing.md` §3.3 には同じ趣旨の確認が無い（一部対応済み）ため、残りに絞って feel-flow/feelflow-plugins#2156 を起票した

---

<a id="obs-007"></a>

### OBS-007: レビューシムのサイドカー不在を setup-multi-agent.sh で復旧すると、シム本体の上書きと `.bak` が作業ブランチの作業ツリーへ混入する

| Kind | problem | Count | 1 |
| First | 2026-09-06 | Last | 2026-09-06 |
| Status | active | Issue | なし |

`scripts/codex-review.sh` が「multi-agent.sh が見つかりません」で落ちたとき、作業ブランチ上で setup を実行すると同梱シムの更新（数百行）と `codex-review.sh.bak` が現 PR と無関係な差分として作業ツリーに載る → setup の前後で `git status` を取り、生成差分は stash で退避して別 Issue へ切る（現 PR のレビュー対象は stash 後の差分で取り直す）。setup 側が既存シムを上書きせず差分だけ提示する形なら混入自体が起きない。

- 2026-09-06: PR #502 のセルフレビューで発生。stash 退避 + follow-up #503 起票で 1 往復（初回）

---

<a id="obs-008"></a>

### OBS-008: 旧形式エントリを抱えた PLAYBOOK に形式ゲートを allowlist 未初期化で当てると、既存分が全件赤になり新規追記の判定が埋もれる

| Kind | problem | Count | 2 |
| First | 2026-09-06 | Last | 2026-09-07 |
| Status | promoted | Issue | feel-flow/ai-spec-driven-development#504 |

`/ace-curate` 4-f の `check-entry-format.ts` は allowlist 不在を strict として扱うため、初回導入（`/ace-setup` Step 3-b の `--init-allowlist`）を済ませていないリポジトリでは curate のたびに既存旧形式が全件列挙される → 新規 ID が検出一覧に無いことを確認して進め、allowlist 初期化を別 Issue で行う。

- 2026-09-06: PR #502 の curate で 71 件が列挙、新規 ACE-502-1 は非検出。#504 を起票（初回）
- 2026-09-07: PR #519 の curate でも 71 件が全件赤（allowlist 不在 = strict）。新規 ACE-519-1〜3 は非検出だったが、rc=1 の原因切り分けに追加 1 コマンドを要した。#504 は open（再発）

---

<a id="obs-009"></a>

### OBS-009: PLAYBOOK frontmatter の `changeImpact` は ACE 同期検証が小文字を要求し、テンプレ MASTER.md の規約（LOW / MEDIUM / HIGH）と食い違う

| Kind | problem | Count | 1 |
| First | 2026-09-06 | Last | 2026-09-06 |
| Status | active | Issue | なし |

テンプレ規約に合わせて大文字で書くと `sync-playbook-frontmatter.ts --check` が exit 1 になる → PLAYBOOK では小文字 `medium` を書く。再発が続けば、値域の正本をどちらかに揃える提案をツールキット側へ出す。

- 2026-09-06: PR #502 の curate で `"MEDIUM"` を書いて 1 回赤、小文字へ直して通過（初回）

---

<a id="obs-010"></a>

### OBS-010: ACE 系スキルは PLAYBOOK を `docs/08-knowledge/` 固定で参照するが、テンプレ配布リポジトリでは実体が `docs-template/08-knowledge/` にある

| Kind | problem | Count | 10 |
| First | 2026-09-06 | Last | 2026-10-18 |
| Status | promoted | Issue | feel-flow/feelflow-plugins#2142 |

既定パスで grep・frontmatter 読みを組むと全コマンドが not found で空振りし、パスを直して再実行する往復が出る → 着手時に `package.json` の `ace:*` スクリプトが指すパスで実配置を確定してからコマンドを組む（`/retrospective` の「知見ストアの実配置を確定する」と同じ手順を curate 側にも置く余地）。

- 2026-09-06: PR #502 の curate で最初の情報収集 1 ターンが全件 not found（初回）
- 2026-09-07: PR #519 の curate で `docs/08-knowledge/` に OBSERVATIONS.md だけがあり PLAYBOOK は `docs-template/` 側という配置差を、実在確認 1 ターンで特定した（再発）
- 2026-10-15: PR #547 の curate で `docs/08-knowledge/playbook/` を前提に組んだ grep が 3 回空振りし、直近 ACE コミットの `--stat` で実配置を特定した（再発・Count 3）。SSOT の curate.md は既に「配置先の解決（最初に実施）」で記録済み配置（本 repo では `docs/ACE_SETUP.md`）を読む手順を持っており、空振りは手順の読み飛ばしによるものだったため、起票せず mitigated とした
- 2026-10-15: Issue #418 / PR #559 の着手前参照で、`knowledge-lookup.sh` が既定パスと `docs-template` を除いた探索だけで解決し「Playbook なし — ACE 未導入」と報告。`--playbook docs-template/08-knowledge/PLAYBOOK.md` を付けて再実行するまで 1 往復（再発・Count 4）
- 2026-10-15: 状態移行: mitigated の対策（ace-curate の「配置先の解決」）が knowledge-lookup に及んでいない＝対策が効いていない（promotion.md 復帰条件 b）ため active へ戻し、Count 4 で昇格。SSOT develop `2ca0635` の `scripts/knowledge-lookup.sh` `resolve_store` が `ACE_PLAYBOOK_PATH`・記録済み配置を読まないことを照合して feel-flow/feelflow-plugins#2142 を起票。旧所在は feel-flow/feelflow-plugins@2ca0635 の curate.md「配置先の解決」
- 2026-10-16: Issue #512 / PR #569 の着手前参照で、ff-dev-toolkit 0.151.0 の `knowledge-lookup.sh` がまた「Playbook なし — ACE 未導入」と報告した（`docs-template/08-knowledge/PLAYBOOK.md` は実在）。curate では直近 ACE コミットの `--stat` で実配置を確かめて 1 往復（再発・Count 5。#2142 は open）

- 2026-10-17: Issue #586 の着手前参照で、正本の knowledge-lookup が既定解決では Playbook absent を返した。実在する docs-template/08-knowledge/PLAYBOOK.md を --playbook で指定して再実行した（再発・Count 6。feel-flow/feelflow-plugins#2142 は open）
- 2026-10-17: PR #589 の curate で、スキル例示の `docs/08-knowledge/PLAYBOOK.md` を `ls` すると OBSERVATIONS.md しか無く、`package.json` の `ace:*` が指す `docs-template/08-knowledge/` を確かめ直して 1 往復（再発・Count 7。feel-flow/feelflow-plugins#2142 は open）
- 2026-10-17: PR #591 の curate で、実配置を直近 ACE コミットの `--stat` で特定した後も、同期検証・形式ゲートを `docs-template/scripts/ace/` 配下と見なして `npx tsx` で起動し、2 本とも `ERR_MODULE_NOT_FOUND`。同梱版（`ace-run-ts.sh`）で再実行して 1 往復（再発・Count 8。feel-flow/feelflow-plugins#2142 は open）
- 2026-10-18: PR #593 の curate で、`package.json` の `ace:check-playbook-categories` が `docs-template/scripts/ace/` を指すため同期検証・形式ゲートも同じ配下と見なして `npx tsx` で起動し、2 本とも `ERR_MODULE_NOT_FOUND`。同梱版（`ace-run-ts.sh`）で再実行して 1 往復（再発・Count 9。PR #591 と同じ形。feel-flow/feelflow-plugins#2142 は open）
- 2026-10-18: PR #598 の curate で、`docs/08-knowledge/PLAYBOOK.md` を既定パスで grep して not found。直近の `knowledge:` コミットの `--stat` で `docs-template/08-knowledge/PLAYBOOK.md` を特定し直す 1 往復。検査スクリプトは最初から同梱版（`ace-run-ts.sh`）で起動し、`ERR_MODULE_NOT_FOUND` は出なかった（再発・Count 10）

---

<a id="obs-011"></a>

### OBS-011: Codex レビューシム（`codex-review.sh`）の実行中に commit / push すると、保存済みの観点ファイルがあっても残りの観点が「worktree 変更検出」で破棄され 1 巡が無駄になる

| Kind | problem | Count | 1 |
| First | 2026-09-06 | Last | 2026-09-06 |
| Status | active | Issue | なし |

シムはバックグラウンドで 3 観点を並列に回し、完了前に HEAD が動くと未完了分を破棄して exit 1 になる。code-review / test-analysis が先に保存されたのを見て次の fix commit を作ると、acceptance-criteria が失われて再実行が必要になる → 完了通知（exit code）が来るまで commit しない。個別ファイルの保存ログを「完了」と読まない。

- 2026-09-06: PR #505 の 2 巡目で acceptance-criteria 完了前に fix commit を作り、3 巡目の再実行で 1 回分を空費（初回）

---

<a id="obs-012"></a>

### OBS-012: Markdown 内 TypeScript コード例の構文・型欠陥（`try` の無い `catch`、基底の署名変更に追随しないサブクラス）が品質ゲートを素通りし、レビュアーの目視でしか見つからない

| Kind | problem | Count | 2 |
| First | 2026-09-06 | Last | 2026-09-06 |
| Status | promoted | Issue | feel-flow/ai-spec-driven-development#512 |

`quality:local` は fenced TypeScript を検査しない。写経される文書で同じ欠陥クラスが同一 PR 内で 2 回（1 巡目 SKILL.md §5、2 巡目 §6）再発した → fenced TS を抽出して構文チェック（少なくとも）するゲートを追加する（#512）。

- 2026-09-06: PR #510 の 1 巡目で SKILL.md §5 の `} catch` 断片、2 巡目で §6 の同型を Toolkit code-reviewer が検出（初回・2 回目）
- 2026-10-16: 完了照合: #512 は PR #569 で closed になった。構文の欠陥は develop `6e1bbce` の `scripts/check-md-typescript.mjs`（`quality:local` 6 段目 `check:md-ts`）で検出できるようになった。ただし主張に含まれる型の欠陥（サブクラスへ伝播しない引数＝TS2554）は #512 の範囲外で未対策のため、mitigated への移行は保留し、promoted のまま残す

---

<a id="obs-013"></a>

### OBS-013: 設計判断を含む文書 PR では、Toolkit の type-design-analyzer を含めて 4 観点を並列に回すと、個別パッチでは閉じない根本原因（分類の再導出）が 1 巡目で指摘される

| Kind | keep | Count | 1 |
| First | 2026-09-06 | Last | 2026-09-06 |
| Status | active | Issue | なし |

code-reviewer / silent-failure-hunter が挙げた「`InternalError` が再試行される」「`SecurityError` のステータス変更で禁止から外れる」「`isRetryable` が既定判定を置換できる」は、type-design-analyzer の「`abstract readonly category` で宣言させる」1 案で同時に消えた。個別に直していたら 3 パッチと 2 巡目の再指摘になっていた。

- 2026-09-06: PR #510 の 1 巡目（初回）

---

<a id="obs-014"></a>

### OBS-014: 厳密一致の置換スクリプトと prettier --write を同じブランチで交互に走らせると、再整形された表・折り返し行で後続の置換が空振りし、失敗検出と commit を 1 コマンドに連結していると部分コミットになる

| Kind | problem | Count | 1 |
| First | 2026-09-06 | Last | 2026-09-06 |
| Status | active | Issue | なし |

Markdown 内コード例の編集を Python の厳密一致置換で当て、その後 prettier --write で整形すると、次の巡回では三項演算子の折り返しや表セルの余白が変わっていて同じ書き方の置換が 0 件になる。置換の assert 失敗を commit と同じシェル呼び出しに並べていたため、3 件中 1 件だけがコミットされ追加コミットが要った。

- 2026-09-06: PR #516 で 2 回発生（1 巡目 fix の readHttpStatus 折り返し、2 巡目 fix の FALLBACK.md 表セル余白）。置換 → prettier → 検証 → commit を別コマンドに分けるか、置換を正規表現で余白非依存にすると回避できる（初回）

---

<a id="obs-015"></a>

### OBS-015: 品質ゲートをバックグラウンド実行中にその対象ファイルを編集すると、実行結果が最終ツリーと一致する保証を失い無効になる

| Kind | problem | Count | 1 |
| First | 2026-08-28 | Last | 2026-08-28 |
| Status | mitigated | Issue | doc:docs/AI_GIT_WORKFLOW.md#ステップ4-テスト検証test |

`pnpm check` / `npm run quality:local` 等のゲートをバックグラウンドで回している間にソースを編集すると、ゲートは開始時に作業ツリーをスナップショットせず各ステージが逐次ファイルを読むため、完了した実行は旧内容と新内容が混在し得る「最終ツリーと一致する保証がない結果」でありコミット前ゲートとして使えない → ゲート実行中は対象ファイルを編集せず、待ち時間には**読み取りだけ**の作業（docs 読み・既存 Issue 検索・ADR や修正案の下書きはゲート対象外のスクラッチ領域で）を充てる。編集したらその実行を無効と見なして測り直す（レビューシムが HEAD 移動で明示的に abort する OBS-011 と異なり、ゲートは無言で結果を返す）。

- 2026-08-28: feel-flow/youtube-plan PR #409 で `pnpm check`（約 2 分）の待ち時間にレビュー指摘の修正を入れ、完了した実行が無効になり 1 回分を空費（ゲートは計 3 回、必要だったのは 2 回）（初回）

---

<a id="obs-016"></a>

### OBS-016: zsh では終了コード取得の bash イディオムがそのまま動かない — `PIPESTATUS` は小文字 1 始まり、`status` は読み取り専用のため、パイプ越しのゲート判定が黙って空振りする

| Kind | problem | Count | 6 |
| First | 2026-09-07 | Last | 2026-12-22 |
| Status | mitigated | Issue | doc:plugins/ff-dev-toolkit/PUBLIC-SURFACE.md#2-1-契約hookshooksjson-が登録する入口 |

長時間ゲートの結果をパイプで `tail` に流すと `${PIPESTATUS[0]}` が空になり（zsh は `pipestatus` で 1 始まり）、続けて `status=$?` で受けようとすると `read-only variable: status` で代入行から落ちる → ゲートはログファイルへリダイレクトし、次行で `rc=$?` を受けてから `grep` で中身を読む。

- 2026-09-07: PR #519 で `npm run quality:local` の終了コードを 2 回取り損ね、確証のためゲートを 2 回追加実行した（1 回 40 秒前後）。3 回目にログ経由 + `rc=$?` で確定（初回）
- 2026-10-15: PR #552 の precheck 実行で `${PIPESTATUS[0]}` を書き、ff-dev-toolkit の exit-code guard（`pipestatus` タグ）が実行前に止めた。ログへリダイレクト + `rc=$?` へ書き直す 1 回のやり直しで済んだ
- 2026-10-15: PR #553 の merge-cleanup 実行で `${PIPESTATUS[0]}` を書き、exit-code guard（`pipestatus` タグ）が実行前に止めた。ログへリダイレクト + `rc=$?` へ書き直す 1 回のやり直しで済んだ
- 2026-10-15: 状態移行（再発ではない）: Count 3 で閾値に到達したが、2 回目・3 回目とも ff-dev-toolkit の `hooks/guard-exit-code.sh` が実行前に阻止し、元の害（ゲート判定の空振り）は再発していないため昇格を見送り `mitigated` とした。対策の所在は feel-flow/feelflow-plugins の `plugins/ff-dev-toolkit/PUBLIC-SURFACE.md`「2-1. 契約」が登録する PreToolUse フック `hooks/guard-exit-code.sh`（ff-dev-toolkit 0.151.0 で実体を確認）
- 2026-12-22: PR #640 の完了報告の準備で `${PIPESTATUS[0]}` を書き、exit-code guard（`pipestatus` タグ）が実行前に止めた。ログへ出して `rc=$?` で受ける形に直す 1 回のやり直しで済んだ。対策の hook は ff-dev-toolkit 4.2.1 にも在る
- 2026-12-22: PR #649 の振り返りの準備で `${PIPESTATUS[0]}` を書き、exit-code guard（`pipestatus` タグ）が実行前に止めた。ログへ出して `rc=$?` で受ける形に直す 1 回のやり直しで済んだ
- 2026-12-22: Issue #657 / PR #658。マージ後の片付けを `--dry-run` で確かめるときに `${PIPESTATUS[0]}` を書き、exit-code guard（`pipestatus` タグ）が実行前に止めた。ログへ出して `rc=$?` で受ける形に直す 1 回のやり直しで済んだ。対策の hook が ff-dev-toolkit 4.2.1 に在ることも確認した

---

<a id="obs-017"></a>

### OBS-017: 依存バージョンの指摘を「失敗シナリオなし」で Suggestion に落とす前に、その依存が既に CI の annotation で警告を出していないか確認する

| Kind | problem | Count | 1 |
| First | 2026-09-07 | Last | 2026-09-07 |
| Status | active | Issue | なし |

Review Response Policy の「失敗シナリオのない指摘は Suggestion」は、失敗シナリオを差分だけから探すと成立していないように見える。依存の非推奨警告は実行ログ側にしか現れないため、見送り判断の前に `gh run view` の annotation を読む → 根拠が既に存在していれば Warning として現 PR で対応できる。

- 2026-09-07: PR #519 で actions のバージョンピン留め指摘を「失敗シナリオなし」として見送った直後、マージ後の CI annotation に `actions/checkout@v4` / `actions/setup-node@v4` が Node.js 20 を対象としており Node 24 へ強制されている旨の非推奨警告が出ていた。見送り前に annotation を読めば現 PR 内で閉じられた（初回）

---

<a id="obs-018"></a>

### OBS-018: read-only レビューエージェントの実行中はブランチを checkout せず `git show <ref>:<path>` で読む — checkout は実行中エージェントの足元のファイルを差し替える

| Kind | keep | Count | 1 |
| First | 2026-09-07 | Last | 2026-09-07 |
| Status | active | Issue | なし |

並列エージェントの禁止事項は「エージェント側がビルドしないこと」だけでなく、オーケストレータ側が作業ツリーを動かさないことも含む。先に返ってきた観点の指摘を検証したくなっても checkout せず、`git show <branch>:<path>` で PR ブランチの内容を読めば、待ち時間を事実確認に使いながら実行中のエージェントを壊さない。

- 2026-09-07: PR #519 で comment-analysis が先に完了し code-review が実行中だったため、`git show origin/<branch>:<path>` で Critical / Warning 6 件を全件実測（すべて正確と確認）。checkout は code-review 完了後まで待ち、競合ゼロで 1 fix commit に束ねられた（初回）

---

<a id="obs-019"></a>

### OBS-019: 観測台帳の OBS ID は最大連番 +1 で採番するため、未マージの open PR が同じ ID を先取りしていても push が fast-forward で通り、衝突が無警告で成立する

| Kind | problem | Count | 1 |
| First | 2026-09-07 | Last | 2026-09-07 |
| Status | active | Issue | なし |

スキルが持つ衝突対策は「push が non-fast-forward で拒否されたら再採番する」だけで、先取り側がまだマージされていない場合は拒否が起きず素通りする（ACE の PR スコープ式 ID にはこの穴がない） → 採番の前に `gh pr list --state open --json number,headRefName` の各 PR で `gh pr diff <N> | grep 'OBS-0'` を掃き、未マージの先取りを確認する。衝突に気づけるのは相手 PR のマージ時で、そこでは他文書からのアンカー参照まで壊れる。

- 2026-09-07: PR #519 の振り返りで OBS-015〜017 を採番して push（fast-forward で成功）したが、open PR #518 が別内容の OBS-015 を定義済みで `docs/AI_GIT_WORKFLOW.md` からアンカー参照も持っていた。自分の 3 件を OBS-016〜018 へ繰り下げる追加コミットを要した（初回）

---

<a id="obs-020"></a>

### OBS-020: `multi-review.sh --base <branch>` はローカルの ref を解決するため、fetch 済みでもローカル追跡ブランチが古いとレビュー範囲が黙って上位集合へ広がる

| Kind | problem | Count | 2 |
| First | 2026-09-07 | Last | 2026-12-22 |
| Status | active | Issue | なし |

`--base develop` はリモート追跡ではなくローカルの `develop` を解決するため、`git fetch` だけしてローカル ref を更新していないと、既にマージ済みの他 PR の差分まで含めてレビューさせる。エラーにならず結果も返るので、レビュー観点が PR 外の差分へ分散していることに気づけない → 起動前に `git rev-parse --short develop origin/develop` の一致を確認する（または `--base origin/develop` を渡す）。

- 2026-09-07: PR #522 のレビューでローカル `develop` が #519 マージ前で止まっており、PR 実差分 1 ファイル 7+46 行に対し 7 ファイル 114+82 行を対象にレビューさせた。出力に「`ci.yml` の新設」（#519 で既にマージ済み）が含まれていたことで気づき、ref を更新して再実行した（初回）
- 2026-12-22: PR #656 で、レビューの深さを決める `scripts/review-level.sh` を引数なしで実行し、12 コミット古いローカルの `develop` と比べて、実差分 3 ファイル 24 行が 36 ファイル 1531 行と出た。`--base origin/develop` で測り直した。既定の比較先がローカルの `develop` なので、`multi-review.sh` 以外でも起きる

---

<a id="obs-021"></a>

### OBS-021: スクリプト末尾に条件分岐の報告行を置くと全体の終了コードが分岐の成否になり、本体の失敗が exit 0 に化ける — バックグラウンド実行では完了通知の exit code しか見えないため誤報になる

| Kind | problem | Count | 1 |
| First | 2026-09-07 | Last | 2026-09-07 |
| Status | active | Issue | なし |

`git push` の rc を変数へ取っても、最後の行が `[ "$rc" -eq 0 ] && echo 成功 || tail ログ` だとスクリプトの終了コードは `tail` の成功（0）になる。バックグラウンドへ回った実行では完了通知の exit code しか見えないため、失敗した push を成功として報告してしまう（`echo "PUSH_RC=$?"` を末尾に置く形も同じく 0 を返す） → 本体の rc は末尾で `exit "$rc"` として明示的に伝播させ、人間向けの報告行はその前に置く。完了通知の exit code は「最後のコマンドの成否」であって本体の成否ではない。[OBS-016](#obs-016) の zsh 変数由来とは機構が別で、対処も別（あちらはログ経由で受ける、こちらは伝播させる）。

- 2026-09-07: PR #519 のセッションで 2 回発生。1 回目は non-fast-forward で失敗した push を「✓ push 成功」と誤報してユーザーへの報告を訂正、2 回目はログの `PUSH_RC=1` を読んで初めて pre-push ゲート失敗と判明した（初回）

---

<a id="obs-022"></a>

### OBS-022: `mcp` の spawnSync 系テストは `testTimeout` 未設定（既定 5 秒）で境界に張り付いており、pre-push ゲートが非決定的に赤くなって push を止める

| Kind | problem | Count | 3 |
| First | 2026-09-07 | Last | 2026-12-22 |
| Status | mitigated | Issue | feel-flow/ai-spec-driven-development#655 |

`mcp/vitest.config.ts` は `include` だけを指定し `testTimeout` を持たないため既定 5000ms。`tests/validate-frontmatter.test.ts` は各ケースで `spawnSync` により `validate-docs.mjs` を起動するので 1 ケースが数秒に達し、実行ごとに落ちるケースが入れ替わる → 赤を見たら落ちたケース名を 2 回の実行で比較し、変わるなら flaky と判定して回帰と切り分ける（同じケースが落ちるなら回帰）。恒久対策は `testTimeout` の引き上げか spawn 回数の削減で、`SKIP_QUALITY_GATE=1` での迂回は #517 が Actions を第二のゲートに据えた前提そのものを崩すので使わない。同型の症状は internal リポジトリの Issue でも追跡されている。

- 2026-09-07: PR #519 後続の `ci.yml` コメント 1 行追加で push が 2 回中止。1 回目 2 件・2 回目 1 件と落ちるケースが変わり flaky と確定（いずれも `Test timed out in 5000ms`）。コメント 1 行のためにゲートを迂回する価値がないと判断し、当該コミットを取り下げた（初回）
- 2026-09-14: PR #539 のレビュー修正 push で root の `export-toolkit-templates.test.ts`（symlink CLI、git+node を複数回 spawn）が 5110〜6396ms で既定 5s 超過。単体再実行は 1.6s。`{ timeout: 15_000 }` を付けてゲートを通した（ACE-539-2）
- 2026-12-22: Issue #651 / PR #652。文書 1 行の push で root の `export-toolkit-templates.test.ts` の 1 件が 37358ms かかり、#580 で 20 秒へ上げた `testTimeout` を超えて push が止まった。負荷平均は 108（複数セッションが並行）で、単独の再実行では 20 件とも成功した。負荷が下がるのを待って push し直すまで約 12 分。`mcp/vitest.config.ts` は今も `testTimeout` が無く既定の 5 秒のまま。Count 3 で昇格を提案する（起票は承認待ち）
- 2026-12-22: 状態移行（再発ではない）。Issue #655 / PR #656 が `26ac6ff` で develop に入り、`vitest.config.ts` と `mcp/vitest.config.ts` の `testTimeout` がどちらも 120 秒になったことを確認した。25 秒かかる一時テストは、変更前は両方の設定で時間切れ、変更後は両方で成功した

---

<a id="obs-023"></a>

### OBS-023: バックグラウンド実行のコマンドを tail 等へパイプすると、出力が終了までバッファされ途中経過が空になる

| Kind | problem | Count | 2 |
| First | 2026-08-28 | Last | 2026-08-28 |
| Status | mitigated | Issue | doc:docs/AI_GIT_WORKFLOW.md#ステップ4-テスト検証test |

長時間コマンドを `cmd | tail -6` のようにパイプしてバックグラウンド起動すると、`tail -n` が末尾確定のため EOF を待ち、進捗確認のために出力ファイルを読んでも空のままになる。途中で失敗していても早期に気づけない → バックグラウンドでは出力を加工せず素のまま流し、絞り込みは完了後にホストが保存した出力ファイルへ対して行う。「パイプしない」という知識だけでは、長い出力を要約したい動機のほうが強く再発する。`grep` / `head` は EOF 待ちとは別の挙動なので、同じ「終了までバッファ」には畳まない。[OBS-016](#obs-016) の zsh `PIPESTATUS` 由来とは機構が別で、対処も別（あちらは終了コードの取り方、こちらは途中経過の可視性）。

- 2026-08-28: feel-flow/youtube-plan PR #409 で `pnpm check 2>&1 | tail -25` をバックグラウンド起動し、出力ファイルが 2 回とも空。完了通知を待つしかなく途中失敗に気づけなかった（初回）
- 2026-08-28: 起票した同一セッションで `pnpm check 2>&1 | tail -8` を再度バックグラウンド起動し、同じ症状。前景実行（timeout 付き）へ切り替えて解消（再発）

---

<a id="obs-024"></a>

### OBS-024: macOS で grok-cli の read-only sandbox が docker.sock symlink で拒否されるときは MULTI_AGENT_GROK_READONLY_PROFILE=ff-review-ro で完走できる

| Kind | keep | Count | 2 |
| First | 2026-09-14 | Last | 2026-09-14 |
| Status | active | Issue | なし |

dry-run で grok-cli が `runtime-socket deny resolution failed` と出ても、プランから外さず `~/.grok/sandbox.toml` の `ff-review-ro`（`extends = "read-only"` / `restrict_network = false`）を環境変数で指定すると review が完走する。ホストが grok でも CLI 経路を残せる。

- 2026-09-14: PR #538 の `/multi-review` で grok-cli が完走し、codex-cli と合わせてクロスモデルが成立した。claude-code は spend limit で INCOMPLETE（初回）
- 2026-09-14: PR #539 でも同じプロファイルで grok-cli が完走。claude-code は週次 spend limit で再び INCOMPLETE（指摘なしではなく未確認）

---

<a id="obs-025"></a>

### OBS-025: 依存未導入のチェックアウトで `quality:local` を走らせると tsc の TS2688 で落ち、原因が「npm ci 未実行」だと読めない

| Kind | problem | Count | 4 |
| First | 2026-10-15 | Last | 2026-10-17 |
| Status | mitigated | Issue | feel-flow/ai-spec-driven-development#565 |

`quality:local` は意図的に `npm ci` を含まないため、ルートと `mcp/` の `node_modules` が無いと最初の `build:mcp` が `Cannot find type definition file for 'node'` で落ち、型定義の不備に見えて 1 回ゲートを空費する → ゲート冒頭で `node_modules` の有無を検査し、無ければ `npm ci`（ルートと `mcp/`）を名指しして止めよ。

- 2026-10-15: PR #543 の PR 前ゲートで TS2688 により exit 2。`node_modules` が両方とも不在だと確認し、`npm ci` を 2 か所で実行してから再実行で通過（初回）
- 2026-10-15: Issue #406 / PR #553 の PR 前ゲートで、ルートの `node_modules` はあったが `mcp/node_modules` が無く TS2688 で exit 2。`npm --prefix mcp ci` 後の再実行で通過
- 2026-10-16: PR #562 の PR 前ゲートで `mcp/node_modules` が無く [3/8] が `'vitest' は認識されていません` で exit 1。`npm --prefix mcp ci` 後はルートの `node_modules` 不在で [4/8] が同じ形で落ち、`npm ci` 後に 3 周目を回した（Count 3 で昇格）
- 2026-10-16: 対策完了を照合。PR #566（1520ca03）で `scripts/quality-local.sh` が段の前に root / mcp の `node_modules` を確かめ、不在なら名指しで `npm ci` / `npm --prefix mcp ci` を案内して exit 1 で止まることを develop で確認し、mitigated へ移した
- 2026-10-17: knowledge コミットの push で pre-push の `quality:local` が [3/10] `check:ts` の TS2688（`@types/node`）で exit 2。`node_modules` は在ったが、`@types/node` を足した PR #584 のマージ後に `npm ci` しておらず古かった。`npm ci` 後に通過。#565（closed）の対策は意図的に「在る/無いだけ」を見る方針で、今回はその範囲外の再発（再発・Count 4）。構造案は `node_modules/.package-lock.json` と `package-lock.json` の不一致をゲート冒頭で検出することだが、#565 の方針変更になるため起票は利用者の判断へ回し、状態と参照は保持する

---

<a id="obs-026"></a>

### OBS-026: AGENTS.md の「スコープ外の問題」節が「即座に GitHub Issue を作成」の旧文言のままで、workflow-doctor が FAIL を出す

| Kind | problem | Count | 1 |
| First | 2026-10-15 | Last | 2026-10-15 |
| Status | mitigated | Issue | feel-flow/ai-spec-driven-development#544 / doc:AGENTS.md#スコープ外問題の取り扱い |

入口文書が「発見 = 起票」のままだと、AGENTS.md を読む CLI（Codex など）は YAGNI → 同 PR インライン → 既存 bundle 追記 → bundle 単位で起票の 4 段判定を経ずに Issue を量産する → AGENTS.md の該当節を 4 段判定へ書き換え、CLAUDE.md とのパリティを workflow-doctor で確認せよ。

- 2026-10-15: PR #543 後の振り返り冒頭で `workflow-doctor.sh --offline` が `AGENTS.md:427` を FAIL（fail=1 warn=1）（初回）
- 2026-10-15: 実害（Issue 量産の誘導）が入口文書に常駐する種類のため、利用者の起票方針（actionable は承認待ちなしで起票）に従い閾値未達で #544 へ起票
- 2026-10-15: 状態移行（再発ではない）promoted → mitigated。#544 は PR #546（squash 78d9da3）で closed。`AGENTS.md`「スコープ外問題の取り扱い」を 4 段判定へ書き換え、`CLAUDE.md` にも同じ節を置いたことを develop 78d9da3 で確認。`workflow-doctor.sh --offline` は fail=0 warn=0。同じ旧文言が残る他 6 ファイルは #545（Epic #530 配下）で追跡中

---

<a id="obs-027"></a>

### OBS-027: `finish.sh precheck` が separate-push で生成する MERGE_COMMAND は、`delete_branch_on_merge=true` のリポジトリでは head 削除 push が `cannot lock ref` で落ち、マージ成功でも rc 1 を返す

| Kind | problem | Count | 4 |
| First | 2026-10-15 | Last | 2026-10-16 |
| Status | promoted | Issue | feel-flow/feelflow-plugins#2135 |

base を別 worktree が保持していると precheck は `--delete-branch` を外し、lease 付きの削除 push を `&&` で連結する。GitHub がマージ時に head を消すリポジトリでは、この削除が必ず失敗する。その結果マージ成否の判別に `gh pr view` / `ls-remote` での実測が 1 回余計に要る → precheck は削除の生成前にリポジトリ設定か ref の実在を確かめ、ref が無ければ削除をスキップして成功扱いにせよ。

- 2026-10-15: PR #546 のマージで MERGE_COMMAND が rc 1。`gh pr view` は MERGED、`git ls-remote` は該当 ref なし、`delete_branch_on_merge=true` を確認（初回）
- 2026-10-15: toolkit 側の修正で構造的に解消できる種類のため、利用者の起票方針（actionable は承認待ちなしで起票）に従い閾値未達で feel-flow/feelflow-plugins#2135 へ起票
- 2026-10-16: PR #564 のマージで MERGE_COMMAND の削除 push が `! [rejected] (delete) ... (stale info)` で失敗。マージは成功、`delete_branch_on_merge=true` で ref は既に無かった。feel-flow/feelflow-plugins#2135 へ再発をコメント
- 2026-10-16: PR #571 のマージで、head を worktree が、base を main worktree が保持していたため `separate-push` になった。削除 push が `(stale info)` で拒否され exit 1。マージは成功し（`172c07c`）、`ls-remote` は 2（ref なし）だった。#2135 へ再発をコメント（再発・Count 3）
- 2026-10-16: PR #581 のマージで head を worktree が保持し separate-push になった。削除 push が `(stale info)` で拒否され rc 1。マージは成功（`ad27820`）し `ls-remote` は 2（ref なし）。#2135 へ再発をコメント（再発・Count 4）

---

<a id="obs-028"></a>

### OBS-028: Bash ツールから `rg` を検索パス無しで起動すると、非 TTY の stdin を読み続けて無言でハングする

| Kind | problem | Count | 1 |
| First | 2026-10-15 | Last | 2026-10-15 |
| Status | promoted | Issue | feel-flow/feelflow-plugins#2136 |

ripgrep はパスを省略すると、stdin が TTY でない限り cwd ではなく stdin を検索する。Bash ツールの stdin には EOF が来ないため、出力の無いまま 120 秒のタイムアウトまで待ち、同じ呼び出しで連結した別のコマンドを原因と誤認しやすい → `rg` には検索パス（`.`）を必ず付けるか `</dev/null` を付けよ（codex の stdin 待ちと同じ型）。

- 2026-10-15: PR #547 で `rg ... -g '!node_modules'`（パス無し）が 2 回タイムアウトして exit 144。最初は連結していた `npx prettier` を疑い、切り分けに 1 往復かかった（初回）
- 2026-10-15: toolkit の Bash ガードで構造的に防げる種類のため、利用者の起票方針（actionable は承認待ちなしで起票）に従い閾値未達で feel-flow/feelflow-plugins#2136 へ起票

<a id="obs-029"></a>

### OBS-029: 先行試行で生成・保存・取得の実測が揃った docs-only Issue にレビュー対応を実装と同額で見込むと、乖離率 0.25 の過大見積もりになる

| Kind | problem | Count | 2 |
| First | 2026-10-15 | Last | 2026-10-16 |
| Status | active | Issue | なし |

「共通運用の設計判断を含む」ことを理由に、レビュー対応を実装と同額で見込んだ。しかし設計判断の材料となる実測は、Issue コメントの先行試行ですでに揃っており、作業は文書化だけで済んだ → 見積もりの前に、Issue コメントに判断材料の実測が揃っているかを確かめる。揃っていれば、docs-only の fast 経路を前提にレビュー対応を小さく見積もれ。

- 2026-10-15: Issue #540 / PR #548。AI 予定 4.0h → 実績 1.0h（最小値、wallclock 0.1h）、fast 経路で Codex 指摘 0 件・fix 1 行（初回）
- 2026-10-16: Issue #541 / PR #578。AI 予定 4.0h → 実績 1.3h（乖離率 0.33、帯の外・過大）。先行試行（Issue コメント）と #540 の同形文書があり、2.0h と見込んだレビュー対応が約 0.25h で済んだ（再発）

---

<a id="obs-030"></a>

### OBS-030: zsh の Bash ツールで `gh api` の URL 引数に未引用の `?ref=` を書くと NOMATCH で落ち、zsh-glob ガードはこの位置引数の形を検出しない

| Kind | problem | Count | 2 |
| First | 2026-10-15 | Last | 2026-10-17 |
| Status | promoted | Issue | feel-flow/feelflow-plugins#2138 |

ガードが検出するのは、`-` で始まる語の `=` より右側にある glob 文字だけだった。そのため、位置引数の URL に含まれる `?` は素通りし、実行時に `no matches found` で呼び出しが落ちる → `gh api` に渡すクエリ付きパスは必ず引用せよ。

- 2026-10-15: PR #548 の調査で、サイト側の文書を `gh api repos/.../contents/...?ref=develop` で取得しようとして失敗した。引用して再実行し、1 往復を失った（初回）
- 2026-10-15: toolkit の Bash ガードで構造的に防げる種類のため、利用者の起票方針に従い閾値未達で feel-flow/feelflow-plugins#2138 へ起票
- 2026-10-17: Issue #590 の配布物照合で `gh api repos/feel-flow/ff-dev-toolkit/git/trees/v0.154.1?recursive=1` を未引用で書き、`no matches found` で呼び出し全体（後続の blob 比較を含む）が実行されなかった。ガードは素通しで、引用して再実行し 1 往復（再発・Count 2。feel-flow/feelflow-plugins#2138 は open）

---

<a id="obs-031"></a>

### OBS-031: 節を別ファイルへ移すときの参照洗い出しを「ファイル名→キーワード」の一方向 grep だけで済ませると、語順が逆の言及・同一ファイル内の § 参照・行番号指しの参照が残り、レビュー後の追加 fix になる

| Kind | problem | Count | 1 |
| First | 2026-10-15 | Last | 2026-10-15 |
| Status | active | Issue | なし |

移設した節を指す表記は「PATTERNS.md「エラーハンドリング」」の形だけでなく、「エラーパターンは PATTERNS.md に準拠」（語順が逆）、移設元に残った「（§3）」、「docs/PATTERNS.md:145」（行番号）の形でも現れ、一方向の正規表現はこれらを拾わない → 移設前の洗い出しでは、両方の語順・移設元ファイル内の `§N` / `セクション N`・`<file>:<行番号>` の 3 形を別々に grep せよ。

- 2026-10-15: Issue #550 / PR #551。一方向 grep で 13 箇所を張り替えた後、マージ前の確認で 3 箇所（PATTERNS.md §9 コメント・GETTING_STARTED.md・git-workflow.md の例示）が見つかり、3 本目のコミットになった（初回）

---

<a id="obs-032"></a>

### OBS-032: pre-push がフル品質ゲートを実行するリポジトリで、push の直前に同じゲートを手動実行すると同一 HEAD でゲートが 2 回走る

| Kind | problem | Count | 3 |
| First | 2026-10-15 | Last | 2026-10-15 |
| Status | promoted | Issue | feel-flow/ai-spec-driven-development#558 |

`.husky/pre-push` が `npm run quality:local`（ゲート記録の書き込みを含む）を毎回実行するため、commit 直後に手動で回した結果は push の時点でそのまま再計測される → push する予定のコミットでは手動実行を省き、pre-push の実行をゲート実測と記録として扱う。手動実行は push しない段階の確認（commit 前の挙動確認）に限る。

- 2026-10-15: Issue #389 / PR #552。3 回の push すべてで直前に手動実行しており、フルゲート 6 回のうち 3 回が同一 HEAD の重複だった（初回）
- 2026-10-15: Issue #412 / PR #555。初回 commit 前と fix commit 前の 2 回とも手動実行し、続く 2 回の push の pre-push が同じ内容で再実行した（4 回中 2 回が重複）
- 2026-10-15: Issue #556 / PR #557。fix commit 前に手動で回したゲートを、直後の push の pre-push が同じ内容で再実行した。Count 3 で #558 へ昇格（Epic #496 の sub-issue）

---

<a id="obs-033"></a>

### OBS-033: Claude Code のクラウドセッションでは GitHub GraphQL が 403 で遮断され、`gh pr view` 等に依存する `finish.sh precheck` / `cleanup` / `knowledge-lookup` が判定不能で止まる

| Kind | problem | Count | 2 |
| First | 2026-10-15 | Last | 2026-11-01 |
| Status | active | Issue | なし |

クラウドセッションの `gh` は REST（`gh api repos/...`）と CCR 経路（`/pulls/{n}/ccr/review_threads` 等）しか通らないため、GraphQL 前提の固定手順は rc 2 / rc 1 で止まり、同じ検査を REST で手組みし直すことになる → 固定手順の gh 呼び出しを REST / CCR 経路へ寄せるか、GraphQL 不通を検出したら REST の同等手順へ自動で切り替える。

- 2026-10-15: Issue #406 / PR #553。precheck（AC 照合ゲート）・merge-cleanup・knowledge-lookup の 3 箇所が GraphQL 403 で止まり、レビュースレッド・CI・リモート ref・ローカル OID の照合を REST と `git ls-remote` で手動実行した（初回）
- 2026-11-01: Issue #611 / PR #612。`gh label list` / `gh pr view` / `knowledge-lookup --promoted-open` が GraphQL 403。`finish.sh precheck` は MCP の raw-file 入力でも GraphQL 形の必須フィールド（closingIssuesReferences・commits・rollup）を REST 形の MCP ツールから供給できず停止し、AC 照合・本文更新・報告・squash マージ・読み戻しを GitHub MCP で手動相当に実施した

---

<a id="obs-034"></a>

### OBS-034: 新規 clone のクラウドセッションでは `origin/HEAD` が未設定で、`finish.sh knowledge-commit probe` が既定ブランチを解決できずに止まる

| Kind | problem | Count | 1 |
| First | 2026-10-15 | Last | 2026-10-15 |
| Status | active | Issue | なし |

clone 方式によっては `refs/remotes/origin/HEAD` が作られず、ACE / 観測台帳の書き込み口が最初の probe で rc 1 になり 1 回やり直す → セッション開始時（SessionStart hook 等）に `git remote set-head origin --auto` を済ませるか、書き込み口が未設定を検出したら自分で解決する。

- 2026-10-15: Issue #406 / PR #553 の `/ace-curate` で probe が「origin/HEAD を解決できません」で停止。`git remote set-head origin --auto` 後の再実行で `protection=unknown` を得た（初回）

---

<a id="obs-035"></a>

### OBS-035: Codex CLI が無い環境でも、リポジトリの Codex 自動レビュー（PR open 時と `@codex review`）を待てばクロスモデルの観点を確保できる

| Kind | keep | Count | 3 |
| First | 2026-10-15 | Last | 2026-11-01 |
| Status | active | Issue | なし |

`/multi-review` の fast 経路は Codex レーンを CLI 前提で組むため、CLI 未導入だと主担当の直読だけで完了扱いになるが、GitHub 側の Codex 自動レビューは同じ head に対して実指摘を返す → CLI 不在時は PR 上の Codex 自動レビューの完了を待ってからマージ判断し、修正が規則を組み替えた回は `@codex review` で 2 巡目を依頼する。

- 2026-10-15: Issue #406 / PR #553。主担当の直読は指摘 0 件だったが、Codex 自動レビューが 1 巡目 2 件・2 巡目（`@codex review`）3 件の妥当な指摘を返し、すべてマージ前に解消した（初回）
- 2026-10-15: Issue #418 / PR #559。主担当の直読と品質ゲートが通した lockfile 再生成について、Codex 自動レビューが npm 10 による `libc` 制約 10 件の消失を検出し、npm 11 で再生成して解消した
- 2026-11-01: Issue #611 / PR #612。`multi-review.sh --route fast` は Codex CLI 不在で「Execution plan is empty」（rc 1）になり外部 CLI 経路は未実行。PR open 時の Codex 自動レビュー 4 件と `@codex review` の 2 巡目 5 件、read-only サブエージェントのネイティブレビュー 12 件をすべてマージ前に解消した（3 回目の到達）

---

<a id="obs-036"></a>

### OBS-036: `npm run -s <script>` は登録されていない script でも「Missing script」を出さずに rc 1 で終わるため、ゲートの失敗と script の不在を見分けられない

| Kind | problem | Count | 1 |
| First | 2026-10-15 | Last | 2026-10-15 |
| Status | active | Issue | なし |

`/ace-curate` の同期検証は「npm script 登録済みなら npm run」を第 1 候補とするが、`-s` を付けて叩くと未登録でも空ログ・rc 1 になり、同期検証が赤と読める → 候補を選ぶ前に `grep -n '"<script>"' package.json` で登録を確かめ、未登録なら同梱の `ace-run-ts.sh` 経路を使う。

- 2026-10-15: Issue #412 / PR #555。`ace:check-playbook-frontmatter` が未登録のまま `npm run -s` で叩いて rc 1・空ログになり、ログを読み直して不在と気づくまでに 1 往復かかった（初回）

---

<a id="obs-037"></a>

### OBS-037: 文書の version を上げるとき frontmatter の `changeImpact` を前回の値のまま残すと、bump の段（patch / minor）と食い違い、レビューで差し戻される

| Kind | problem | Count | 2 |
| First | 2026-10-15 | Last | 2026-10-16 |
| Status | active | Issue | なし |

`version` を手で上げると、同じ frontmatter にある `changeImpact` が前回の変更の値のまま残りやすく、文書自身の更新規則（low → patch / medium → minor）と矛盾する → version を上げる編集では、`changeImpact` を今回の変更の影響度から決め直し、bump の段と同じ編集で揃える。

- 2026-10-15: Issue #556 / PR #557。OPERATIONAL_GUIDE を 2.1.1（patch）に上げたが `changeImpact: medium` のまま残し、Codex の GitHub レビューが P2 で指摘した。fix commit と pre-push ゲートが 1 回ずつ増えた（初回）
- 2026-10-16: Issue #541 / PR #578。ASDD_2_0.md を 1.2.0（minor）に上げたが、#540 の bump 時から残っていた `changeImpact: high` をそのまま引き継ぎ、Toolkit レビューが指摘。前の PR が残した古い値を次の PR が引き継ぐ型（再発）

---

<a id="obs-038"></a>

### OBS-038: `/multi-review` の統合レポートは、型付き verdict 行の書式が崩れたレーンの指摘を `stray-token` として黙って落とすため、統合レポートだけを読むと Suggestion を取りこぼしうる

| Kind | problem | Count | 1 |
| First | 2026-10-15 | Last | 2026-10-15 |
| Status | active | Issue | なし |

レビュアーが `- verdict: suggestion failure_scenario=no ...` のように、重大度を `severity=` キーを付けずに位置で書くと、typed-verdict のパーサーがその行を拒否する。統合レポートには載らず、生成ログに 1 行出るだけになる → 統合レポートに加えて、各レーンのレポート本文（`.review-results/<cli>/<perspective>.md`）を直接読み、ログの `rejected` 行が指す指摘を拾い直す。

- 2026-10-15: Issue #556 / PR #557。claude-code の test-analysis が出した Suggestion 1 件（MASTER.md と VALID_STATUS_VALUES の一致テスト）について、統合レポートの生成ログに `rejected (stray-token)` が出た。統合レポート本体での欠落は確かめていない。レーンのレポート本文を読んで拾い、対応した（初回）

---

<a id="obs-039"></a>

### OBS-039: `/ace-refine` の大量整理で、移送・保全・一意性検証をスクリプト 1 本で回せる前提を見積もりに入れないと、乖離率 0.33 の過大見積もりになる

| Kind | problem | Count | 2 |
| First | 2026-10-16 | Last | 2026-11-01 |
| Status | active | Issue | なし |

アーカイブ 64 件・圧縮 30 件の refine を、移送と検証は手作業、要約はサブエージェント委譲と差し戻し前提で積んだが、実際は verbatim 移送・provenance 付与・一意性検証を 1 本の node スクリプトで行い、要約はコントローラが直接書いて 1 回で通った → 件数の多い refine は「機械的な移送はスクリプト 1 本 + 判断が要る要約だけ件数比例」で積め

- 2026-10-16: Issue #561 / PR #562。AI 予定 4.5h → 実績 1.5h（hook 実測 wallclock 1.1h）、乖離率 0.33（初回）
- 2026-11-01: Issue #611 / PR #612（docs-only、設計済みの節を 6 ファイルへ加筆）。実装分を 1.6h で積んだが、新設節とチェックリストの追記は厳密一致の置換スクリプト 1 本で 0.2h、レビュー 2 巡の修正も同型スクリプトで各 0.25h。AI 予定 2.6h → 実績 0.9h、乖離率 0.35（過大）。起票前に整理が済んだ文書追記も「スクリプト 1 本 + 判断が要る箇所だけ」で積む対象

---

<a id="obs-040"></a>

### OBS-040: CI checks が無い、または Windows で全件ゲートが完走しないリポジトリでは、WSL の Linux クローンで全件ゲートを回すとマージ判定の根拠が得られる

| Kind | keep | Count | 3 |
| First | 2026-10-16 | Last | 2026-10-16 |
| Status | mitigated | Issue | feel-flow/ai-spec-driven-development#580 |

Windows の Git Bash では `tests/run-all.sh` が 2 時間超で完走せず、PR 単位の CI も無いため、`finish.sh precheck` が `RERUN_FULL_GATE=yes` のまま判定不能になる。WSL へブランチを `git clone` して高速モードの全件ゲートを回すと 140 suite が完走し、Windows では見えない赤（公開ミラー対象ファイルの番号参照）も検出できた → Windows ホストで全件ゲートが要る PR は、最初から WSL の Linux クローンで回す

- 2026-10-16: feel-flow/feelflow-plugins PR #2145。WSL で 2 回実行し、1 回目で `sync-forbidden-patterns` の赤を検出、修正後 139 passed / 0 failed（初回）
- 2026-10-16: Issue #512 / PR #569。Windows では `quality-local.test.ts` が読み込み時に落ちて `quality:local` が完走しない（#570）。そこで WSL のクリーンクローンで `npm ci` 後に 3 回ずつ全 9 段を通し、AC の実測（壊したブロックを入れて 6 段目で止まる）とマージ判定の根拠にした（再発）
- 2026-10-16: Issue #541 / #513 / #520 / #558（PR #578 / #579）。Windows では #572〜#577 の既知の赤で pre-push が通らないため、WSL クローンへ `git fetch win +refs/heads/<b>:refs/heads/<b>` で取り込み、Linux の pre-push で 9 段を実測して push した（再発・Count 3）
- 2026-10-16: 状態移行（再発ではない）: 定着提案の閾値（Count 3）に到達したが、同じセッションの PR #580（squash `cab2f1c`）で本リポジトリの `quality:local` が Windows で完走するようになり、この迂回は不要になった。見送り → mitigated（対策の所在: PR #580。他リポジトリで要る場合はそのリポジトリの台帳で扱う）

---

<a id="obs-041"></a>

### OBS-041: Bash の heredoc 経由で Python に改行コードのエスケープを含む文字列を渡すと、エスケープが剥がれて実制御文字が埋まり、生成物が壊れる

| Kind | problem | Count | 1 |
| First | 2026-10-16 | Last | 2026-10-16 |
| Status | active | Issue | なし |

`python - <<'EOF'` の中に改行コードのエスケープ（バックスラッシュ r / n）を書いて別ファイルへ書き出すと、Bash ツールから Python の文字列リテラル評価までのどこかでエスケープが剥がれ、出力先に実際の CR / LF が入る。JS ファイルへのパッチでは文字列リテラルが行をまたいで構文が壊れ、Markdown への追記では見出しとコードスパンが途中で改行された → 改行コードの表記を含む内容の生成・修正は Bash の heredoc を通さず、Write / Edit ツールで直接書く

- 2026-10-16: PR #562 の作業中、`archive.mjs` の CRLF 対応パッチで発生。ファイルを Write で書き直して 1 往復を失った（初回）。同じセッションで本エントリ自体を heredoc の Python で台帳へ追記した際にも見出しが途中で改行され、Write で書いた差し替え用ファイルから直した

---

<a id="obs-042"></a>

### OBS-042: Git Bash から `wsl.exe -- bash -lc '...'` に渡したコマンド文字列の中の `$?` は正しく展開されず、失敗したコマンドの終了コードが 0 に見える

| Kind | problem | Count | 2 |
| First | 2026-10-16 | Last | 2026-10-16 |
| Status | active | Issue | なし |

`wsl.exe -d Ubuntu -- bash -lc 'false; echo "probe:$?"'` は `probe:0` を出す。終了コードを `$?` で読む検証を `bash -lc` の引数文字列に埋め込むと、実際は exit 1 のスクリプトが exit 0 に見え、存在しないバグを追って `bash -x` で 2 往復した → WSL での検証はスクリプトファイルへ書いて `MSYS_NO_PATHCONV=1 wsl.exe -d <distro> -- bash <ファイルの /mnt パス>` で実行し、終了コードはファイル内で読む

- 2026-10-16: Issue #565 / PR #566 の Linux 検証で、`quality-local.sh` が依存不在で exit 1 を返すのに `EXIT=0` と表示された。スクリプトファイル経由の再測定で `rc:1` を確認（初回）
- 2026-10-16: Issue #512 / PR #569 の WSL 検証。PowerShell から `wsl -- bash -lc '... $n ... $?'` を渡すと、ループ変数 `$n` と `$?` が外側のシェルで展開され、ログ名が `ql-.log`・`rc=0` 固定になった。Git Bash から `wsl.exe -- bash /mnt/c/...` を呼んだ回は、パスが `C:/Program Files/Git/mnt/c/...` に書き換えられて exit 127 になった。どちらもスクリプトファイルを PowerShell 経由で渡し直して解消（再発）

---

<a id="obs-043"></a>

### OBS-043: 検証スクリプトの対象ファイルを `git diff <base>` で決めると、まだ追跡していない新設ファイルが lint・整形検査から漏れる

| Kind | problem | Count | 1 |
| First | 2026-10-16 | Last | 2026-10-16 |
| Status | active | Issue | なし |

`git diff --name-only origin/develop -- '*.md'` はコミット前の未追跡ファイルを含まないため、新設した Markdown だけが markdownlint・prettier に掛からず「全段 EXIT=0」と報告された。実装者が個別に lint を回して MD051 違反を見つけ、判断待ちで 1 往復した → 作業ツリーの検証対象は `git diff` に加えて `git ls-files --others --exclude-standard` で未追跡ファイルも含めるか、コミット後に `git diff <base>...HEAD` で数える

- 2026-10-16: Issue #567 / PR #568。PLAYBOOK-CHANGELOG.md（新設）の移動した本文にある `#ace-045` リンクが MD051 で赤になることを、検証スクリプトが拾わなかった（初回）

---

<a id="obs-044"></a>

### OBS-044: Windows の `core.autocrlf=true` では、作業ツリーの改行が index とずれたまま `git status` は clean に見え、整形ゲートが偽の赤を出したりシェルスクリプトが壊れたりする

| Kind | problem | Count | 2 |
| First | 2026-10-16 | Last | 2026-10-16 |
| Status | active | Issue | なし |

`.gitattributes` に `*.md text eol=lf` を足す前にチェックアウトしたファイルは、作業ツリーで CRLF のまま残る。git は正規化して比べるので `git status` は clean だが、prettier は CRLF を整形違反として数える。`eol` 属性の無い `.sh` は、`git stash` の往復などで git が書き直すと CRLF になり、bash が読めなくなる → 整形ゲートが触っていないファイルで大量に赤くなったら、まず `git ls-files --eol` の `w/crlf` を確かめ、未変更ファイルは削除して checkout し直す。シェルスクリプトにも `eol=lf` を付ける

- 2026-10-16: Issue #512 / PR #569。`format:md:check` が 142 ファイルで赤になり、原因は CRLF のまま残った 213 ファイルだった。再チェックアウトで解消した。同じセッションで、`git stash` / `pop` の往復のあと `scripts/quality-local.sh` が CRLF になった（初回）
- 2026-10-16: PR #580 の統合と後片付け。新規 worktree では `.sh` / `.yaml` / `.husky/*` が CRLF で、`dos2unix` 後も blob 同一のまま `git status` に約 100 件の変更（`M` 列）が出て、merge-cleanup の worktree 削除前 clean 判定に掛かった（`git diff` は空）。#580 で `*.yaml` / `*.yml` / `*.sh` / `.husky/*` / `.gitattributes` を `eol=lf` に固定し、取り直し手順（`rm && git checkout --`）を §3.3 へ記載した（再発）

---

<a id="obs-045"></a>

### OBS-045: 依存を 1 つ追加しただけでも、ローカルの npm の版が lockfile を書いた版と違うと、無関係な欄の削除が lockfile の差分に混ざる

| Kind | problem | Count | 1 |
| First | 2026-10-16 | Last | 2026-10-16 |
| Status | active | Issue | なし |

`npm install -D --save-exact <pkg>` は、追加した依存のほかに lockfile 全体を手元の npm の形式で書き直す。そのため、optional 依存の `libc` 欄が消えるような、版の違いだけによる差分が入る。プラットフォーム別バイナリの選別に効く欄なので、そのままコミットすると別 OS の `npm ci` の結果が変わりうる → 依存を足したら `git diff package-lock.json` を読み、追加した依存の行以外の差分は元に戻してからコミットする

- 2026-10-16: Issue #512 / PR #569。npm 11.5.2 で `typescript` を追加したところ、`libc` 欄の削除が 10 か所混ざった（16+/30-）。lockfile を戻し、`typescript` の 2 か所（15 行）だけを足し直した（初回）

---

<a id="obs-046"></a>

### OBS-046: サブエージェントの完了報告を、親が受け入れ条件の指す実行形態で測り直すと、報告では見えない未達と誤分類が見つかる

| Kind | keep | Count | 2 |
| First | 2026-10-16 | Last | 2026-10-16 |
| Status | active | Issue | なし |

サブエージェントの報告は、それ自身が実行した範囲（単独実行・推測を含む分類）の結果にとどまる。親が受け入れ条件の指す形（ゲートの段の全体実行）で 1 回測り直すと、報告に無かった未達や分類の誤りが見つかる → 実装や調査をサブエージェントへ任せた回も、マージ判断の前に親が AC の実行形態で 1 回実測する

- 2026-10-16: Issue #570。実装サブエージェントは「単独実行で 14 件通過」と報告した。親が `npm run test:ace-scripts` 全体で測ると、同じファイルが 5 秒のタイムアウトで 1 件落ちていて、修正（`5b00882`）につながった。別の調査サブエージェントへ再分類させると、前の分類の誤り 2 件（NUL の発生源、隠れた失敗）が見つかった（初回）
- 2026-10-16: PR #580。W1 / W2 の報告（残る失敗 26 / 50 件が相手担当と一致）を親が統合後に Windows 単独で 3 回測り直し、251 passed / timeout 0 をマージ判定の根拠にした。2 巡目のレビュー対応も親が `git show` で直読し、skip 条件と assert の位置を確認した（再発）

---

<a id="obs-047"></a>

### OBS-047: サブエージェントの worktree 隔離はリポジトリ直下の `.claude/worktrees/` に作られ、未追跡のまま `/merge-cleanup` の未コミット変更ガードで止まり、専用ブランチも残る

| Kind | problem | Count | 2 |
| First | 2026-10-16 | Last | 2026-10-16 |
| Status | active | Issue | なし |

`.claude/worktrees/` は gitignore されていないので、隔離 worktree が在る間は main のチェックアウトで `?? .claude/worktrees/` が出続ける。`/merge-cleanup` は「未コミットの変更があります」で中断した。後片付けで worktree と PR のブランチを消した後も、隔離のために作られた `worktree-agent-*` ブランチが残った → 隔離 worktree を使うリポジトリでは `.claude/worktrees/` を `.gitignore` に足すか、`FF_MERGE_CLEANUP_IGNORE_PATHS='.claude/worktrees/**'` を付けて実行し、残ったブランチは develop に含まれることを確かめてから `git branch -d` で消す

- 2026-10-16: PR #571 の後片付け。dry-run がガードで止まり、パスを除外して再実行した。`worktree-agent-a4447413dcf82dc3b`（`6e1bbce`）が残ったため、`git branch -d` で消した（初回）
- 2026-10-16: PR #578〜#581 の後片付け。`.claude/worktrees/` は #580 で gitignore 済みのためガードには掛からなかったが、8 本の `worktree-agent-*` ブランチと worktree は merge-cleanup が孤児として報告するだけで、親が clean 確認（CRLF の幻の変更は `git diff` 空で判定）後に `worktree remove` + `branch -D` で消した（再発）

---

<a id="obs-048"></a>

### OBS-048: Git Bash で `FF_DEV_TOOLKIT_ROOT` を `C:/...` 形式のまま渡すと、`ace-run-ts.sh` が相対パスとして扱い「インストールが壊れています」で止まる

| Kind | problem | Count | 1 |
| First | 2026-10-16 | Last | 2026-10-16 |
| Status | active | Issue | なし |

ホストが渡す plugin root は `C:/Users/...` 形式で、`finish.sh` などはそのまま動く。一方 `ace-run-ts.sh` は、隣の `ace-run-ts-probe.ts` のパスを `<cwd>/C:/Users/...` と組み立てて読めず、exit 2 になった（runner の不在ではないと表示される）→ Git Bash から ACE の TS ツールを呼ぶときは、root を `/c/Users/...` 形式に直して渡す

- 2026-10-16: PR #569 の `/ace-curate` で、`sync-playbook-frontmatter.ts` と `check-entry-format.ts` の検証が 2 本とも exit 2。`/c/...` 形式で渡し直して通った（初回）

---

<a id="obs-049"></a>

### OBS-049: Agent ツールの worktree 隔離は現在の HEAD ではなく既定ブランチから切られるため、PR ブランチの続きを任せるとブリーフに ff-merge が無い限り develop の上で作業が始まる

| Kind | problem | Count | 1 |
| First | 2026-10-16 | Last | 2026-10-16 |
| Status | active | Issue | なし |

`isolation: "worktree"` で起動したサブエージェントの worktree は develop（既定ブランチ）起点で、親が checkout していた PR ブランチの変更を含まない。レビュー対応のように PR ブランチの続きを任せると、対象ファイルが無いまま着手する → ブリーフの冒頭に `git merge --ff-only <PRブランチ>` と HEAD の確認を入れる（worktree は ref を共有するので取得できる）

- 2026-10-16: PR #578 のレビュー対応エージェントが `c072cbb` 起点の worktree で `key-inventory.md` 不在のまま着手し、親の追加指示で ff-merge して復旧した。以降の 4 本はブリーフに手順を入れて回避（初回）

---

<a id="obs-050"></a>

### OBS-050: ff-dev-toolkit のレビュー走行中ガードは、書き込み先が凍結ツリー外（変数展開した scratchpad パス）や別 worktree の ref 操作でも deny するため、レビュアー起動前に push と ref 更新を済ませないと待ちが積み上がる

| Kind | problem | Count | 3 |
| First | 2026-10-16 | Last | 2026-12-22 |
| Status | mitigated | Issue | skill:retrospective |

pr-review-toolkit 系のサブエージェントが走る間、hook はリポジトリ配下での `git merge` / `commit --amend` / `branch -f` と、書き込み先を判定できないコマンド（変数展開パスへの `sed` / `python`）を止める。レビュアーは `git show` しか読まないので実害は無いが、deny のたびに override（`FF_REVIEW_LOCK_OVERRIDE=1`。`sed` には効かない）や Write ツールへの切り替えが要る → レビュアーを起動する前に、必要な push・ブランチ更新・PR 本文の下書きを終える。scratchpad は Write ツールで書く

- 2026-10-16: PR #578 / #579 / #580 のレビュー走行中に計 5 回 deny（別ブランチの merge、別 worktree の amend、scratchpad への sed・python）。override は git / python に効き sed には効かず、Write ツールで回避（初回）
- 2026-12-22: Issue #647 / PR #649。レビューの走行中に、スクラッチパッドへ書き込む heredoc の Python が 1 回 deny された。Write ツールに切り替えて続けた
- 2026-12-22: Issue #653 / PR #654。レビューの走行中に、作業ツリーの外の写しへ書き込む Bash が 2 回 deny された（heredoc の Python と、`$(dirname "$0")` で別のスクリプトを読み込む形）。スクリプトを Write ツールで用意し、実行はレビューの終了後に回した。昇格見送り（許容範囲・上位原則/推論委譲）: 止まるのは 1 往復で、deny の文面が Write ツールへの切り替えを案内している

---

<a id="obs-051"></a>

### OBS-051: Git Bash から `wsl.exe` を呼ぶと `/mnt/c/...` の引数が Windows パスに変換され、`#` を含む引数も空になるため、WSL へ渡すコマンドは PowerShell ツールから起動する

| Kind | problem | Count | 1 |
| First | 2026-10-16 | Last | 2026-10-16 |
| Status | active | Issue | なし |

MSYS のパス変換が `wsl.exe` の引数にも掛かり、`/mnt/c/...` は `C:/Program Files/Git/mnt/c/...` に化けてスクリプトが見つからない。`bash -lc '...'` の中に書いた `feature/#541-...` のようなブランチ名も空になり `invalid refspec` になる → WSL 側のスクリプトはファイルに書き出し、PowerShell ツールから `wsl.exe -d <distro> -- bash /mnt/c/<path> <args>` で呼ぶ

- 2026-10-16: WSL クローンへの push 2 回分が `invalid refspec 'refs/heads/:refs/heads/'` と `No such file or directory` で失敗し、PowerShell 経由に替えて通った。OBS-042（`$?` の展開）とは別の機構（初回）

---

<a id="obs-052"></a>

### OBS-052: レビュー巡回ガードは main checkout の現在ブランチで巡回数を数えるため、worktree 側で checkout した別 PR の 1 巡目でも上限（2 巡）に当たる

| Kind | problem | Count | 1 |
| First | 2026-10-16 | Last | 2026-10-16 |
| Status | active | Issue | なし |

`FF_REVIEW_ROUND_LIMIT` の巡回記録は `git branch --show-current` のブランチ名に紐づく。stacked PR のように head を別 worktree が保持し main checkout が base 側の PR ブランチにいると、新しい PR の初回レビューが base 側 PR の 3 巡目と判定される → 起動前に対象ブランチを main checkout で checkout するか、別 PR であることを明記して `FF_REVIEW_ROUND_ACK=1` を prompt の行頭に置く

- 2026-10-16: PR #581（`feature/#509`、worktree で checkout）の 1 巡目を、main checkout が `feature/#494` のまま起動して deny。ACK 付きで通した（初回）

---

<a id="obs-053"></a>

### OBS-053: Git Bash の `/tmp` は Windows ネイティブの Python からは解決できない（`/tmp` リテラルは存在しない）ため、一時ファイルは scratchpad の絶対パスで渡す

| Kind | problem | Count | 1 |
| First | 2026-10-16 | Last | 2026-10-16 |
| Status | active | Issue | なし |

Git Bash は `/tmp` を `C:/Users/<user>/AppData/Local/Temp` に写像するが、Windows の `python.exe` は引数の `/tmp/x` をそのまま解決して `FileNotFoundError` になる。シェルで書き出して Python で読む往復が黙って空振りする → 一時ファイルは `C:/...` または `/c/...` の絶対パス（scratchpad）で統一し、Python へはその絶対パスを渡す。heredoc で渡す Python ソースも Windows では UTF-8 で読まれないことがあるので、ファイルに書き出して `python -X utf8` で実行する

- 2026-10-16: close-issue のエージェント（#509）と親（#509 の完了コメント更新）で Python が `/tmp/...` を開けず、置換が空振りした。scratchpad の絶対パスに替えて通った。同セッションで heredoc の Python ソースが非 UTF-8 で読まれて SyntaxError になる事象も 1 回（初回）

---

<a id="obs-054"></a>

### OBS-054: 全件ゲートを WSL のクローンで回し、`finish.sh precheck` を Windows で回すと、ゲート記録が precheck 側に無いので鮮度が判定不能になる。WSL の apt 版 gh（2.45）は `closingIssuesReferences` を持たず precheck 自体が WSL で動かない

| Kind | problem | Count | 1 |
| First | 2026-10-17 | Last | 2026-10-17 |
| Status | active | Issue | なし |

ゲート記録はゲートを回したクローンの `.git/ff-dev-toolkit/` に残る。toolkit を入れていない WSL クローンでは記録が作られず、Windows の precheck に `--gate-record` で WSL のパスを渡しても読めない。precheck を WSL へ寄せると、Ubuntu の apt が配る gh 2.45 は `closingIssuesReferences` 欄を知らずに止まる → WSL で全件ゲートを回すなら、WSL の gh を公式リポジトリ（cli.github.com）の版へ上げ、ゲートと precheck を同じクローンで回す。上げられない回は `FRESH_STATUS=2` を受け入れ、ゲートの実測結果（段数・終了コード）を完了報告へ手で書く

- 2026-10-17: PR #585 の precheck。WSL で `quality:local` 全 10 段を通したが、WSL の precheck は gh 2.45 で失敗し、Windows の precheck は WSL のゲート記録を読めず `FRESH_STATUS=2`。CHECKS=passed を根拠にマージした（初回）

---

<a id="obs-055"></a>

### OBS-055: レビューの走行中ディレクトリ（`.review-results/.review-in-flight.d`）が空になるのを待つループは、完了したレーンの `.done.*` マーカーが残るため終わらない

| Kind | problem | Count | 1 |
| First | 2026-10-17 | Last | 2026-10-17 |
| Status | active | Issue | なし |

走行中ディレクトリには完了後も `.done.*` が残る設計なので、「ディレクトリが空」を終了条件にした待機はレーンが全部終わっても回り続ける → 待つなら `.done.*` を除いた走行中ファイルの有無で判定するか、レビューの完了通知（サブエージェントの終了）を待つ

- 2026-10-17: PR #580〜#581 のレビュー後に置いたバックグラウンドの待機が終わらず、`.review-results/` を cleanup で消したときにようやく止まった（初回）

---

<a id="obs-056"></a>

### OBS-056: 「ユーザー提供待ち」で保留した Issue は、着手時に手元の一次資料（隣接リポジトリの全履歴・配布物）で代替できないか先に確かめる

| Kind | keep | Count | 1 |
| First | 2026-10-17 | Last | 2026-10-17 |
| Status | active | Issue | なし |

依存を「ユーザー提供待ち」と書いた Issue は棚卸しのたびに保留が延長され、手元に一次資料があっても誰も確かめない → 着手・棚卸しの時点で、提供を待つ情報を手元のリポジトリ（`git log --all -p -S`）や配布物から抽出できないか確かめ、抽出した場合は出典と方法を Issue に記録してから進める。非公開の資料を使うときは、公開側へ書く前に公開状態を確かめる（ACE-589-2）。

- 2026-10-17: Issue #468 は 2026-09-06 と 2026-09-14 の棚卸しで「書籍原稿の参照箇所一覧の提供待ち」とされていたが、手元の書籍原稿リポジトリの全履歴と配布 HTML から 1 セッションで一覧を抽出し、PR #589 でマージまで進んだ（初回）

---

<a id="obs-057"></a>

### OBS-057: Codex CLI のレビューが 0 件でも、PR 上の Codex 自動レビューは別の指摘を返すことがあり、その完了前にマージすると指摘がマージ後に届いて follow-up の Issue と PR が要る

| Kind | problem | Count | 2 |
| First | 2026-10-18 | Last | 2026-10-18 |
| Status | active | Issue | なし |

`/multi-review` の fast 経路で Codex CLI レーンが完走して 0 件でも、同じ head に対する PR 上の Codex 自動レビューは別のプロンプト・文脈で動くため、異なる指摘を返す。マージ直前に PR コメントの `codex-review-state` の `status` が `completed` になっているかを確かめ、`running` なら完了を待ってからマージ判断する（OBS-035 の「CLI 不在時は待つ」を CLI がある回にも広げる形）。

- 2026-10-18: PR #593 を bot の `status: running` のままマージし、P2 指摘 2 件（`changeImpact` と版の不一致、冒頭の無条件の保証）がマージ後に届いた。follow-up の #594 / PR #595 で解消し、PR #595 では bot の `completed` / 指摘なしを確かめてからマージした（初回）
- 2026-10-18: PR #597 を、fast 経路の Codex CLI が 0 件だった直後にマージしたところ、PR 上の Codex 自動レビュー（マージ時点で集計コメントは既に「指摘あり・completed」）の P2 3 件がマージの 4 秒後にスレッドとして届いた。#596 を再オープンして PR #598 で直し、その初回コミットにも P2 が 2 件付いた。修正コミットの push では Codex は自動で再レビューしないため、`@codex review` で依頼し、`c67ccb1` の completed・指摘なしを確かめてからマージした。Codex CLI は 2 回とも 0 件で、妥当な指摘 5 件はすべて PR 上の Codex だけが出した（再発・Count 2）

---

<a id="obs-058"></a>

### OBS-058: `/close-issue` の本文差分判定器はチェックボックスと `ff-effort` 以外の変更を拒否するため、手順 3 の「AC が実装より古い」例外を Issue 本文へ反映できず、古い AC を達成扱いにして報告にだけ差異を残すことになる

| Kind | problem | Count | 1 |
| First | 2026-11-01 | Last | 2026-11-01 |
| Status | active | Issue | なし |

AC の文言がレビュー対応で実装より古くなった回に、手順 3 の例外に従って AC 行を書き換えると `check-issue-body-diff.sh` が「許可範囲外」（rc 1）で送信を止める → 判定器に AC 行の文言変更を明示的に許す経路（変更行を列挙した承認付きの引数など）を設けるか、手順 3 の例外文を「本文は変えず完了報告に差異を書く」に合わせて直す。揃えるまでは、AC は原文のまま達成扱いにし、完了報告の根拠欄に「AC が実装より古い」と差異を書く。

- 2026-11-01: Issue #611 / PR #612。AC3「相対リンクがあり」が Codex 指摘（コピー単位外への相対リンクを案内テキストへ）で満たされなくなり、AC 行の書き換えが判定器で拒否された。原文のまま達成扱いにし、完了報告の根拠欄に変更理由を書いた（初回）

---

<a id="obs-059"></a>

### OBS-059: クラウドセッションの auto モードでは、`git reset --hard` や `git branch -D` を含む複合 cleanup コマンドが分類器に 1 括りで拒否される → 取り込みは `pull --ff-only`、削除は単純コマンドに分けて実行する

| Kind | problem | Count | 1 |
| First | 2026-11-01 | Last | 2026-11-01 |
| Status | active | Issue | なし |

マージ後の cleanup を 1 つの Bash 呼び出し（fetch → checkout → `reset --hard origin/develop` → head 削除 helper → `branch -D` → prune）にまとめると、分類器が呼び出し全体を危険と判定して何も実行されない → clean な作業ツリーでは `git pull --ff-only origin <default>` で取り込み、リモート head の削除は同梱 helper、ローカル branch の削除と prune は別の呼び出しに分ける（分割後はそれぞれ通った）。

- 2026-11-01: Issue #611 / PR #612。複合コマンドが 1 回拒否され、3 回の単純コマンドに分けて完了した（初回）

---

<a id="obs-060"></a>

### OBS-060: 新規 worktree / clone でない既存のメインチェックアウトでも `.husky/_` が無いことがあり、そのまま push すると pre-push の品質ゲートが無言で発火しない

| Kind | problem | Count | 1 |
| First | 2026-11-02 | Last | 2026-11-02 |
| Status | active | Issue | なし |

CLAUDE.md の「先に `npm ci`」は新しい worktree / clone を対象に書かれているが、長く使っているメインのチェックアウトでも `.husky/_` が欠けていた → push を伴う作業の前は、チェックアウトの新旧に関係なく `ls .husky/_` を確かめ、無ければ `npm ci` してから push する。

- 2026-11-02: Dependabot PR 10 件の一括処理。#610 へ修正を push する前に `ls .husky/_` が失敗し、`npm ci` 後に pre-push が 10 段を実測した（初回）

---

<a id="obs-061"></a>

### OBS-061: Dependabot PR を一括で処理するときは、1 件マージ後に残りの mergeStateStatus を見て CLEAN を順に流し、DIRTY は `@dependabot rebase` を並行で頼み、メジャー更新を最後の結合ゲートにすると待ちが重ならない

| Kind | keep | Count | 1 |
| First | 2026-11-02 | Last | 2026-11-02 |
| Status | active | Issue | なし |

各 PR の CI は古い base に対する単独の検証なので、壊れやすいメジャー更新を最後に回して develop を取り込ませ、その CI を全更新の組み合わせの検証にする。ロックファイルの共通依存（vite と vitest など）で DIRTY になった PR は rebase を頼み、その CI 待ちの間に競合のない PR を流す。マージ直後は mergeStateStatus が UNKNOWN になるため、確定を待ってから次を流す。

- 2026-11-02: open 10 件（うち #610 は zod 3→4 で CI 失敗）。vite の 2 件のマージで vitest の 2 件が DIRTY になったが、rebase 待ちの間に 5 件を流し、#610 に 1 行修正と develop を取り込んで最後にマージした（初回）

---

<a id="obs-062"></a>

### OBS-062: 起票前に再現して原因を 1 つに絞り、過去の過大見積もりの記録を見てから積むと、乖離率が記録帯に収まる

| Kind | keep | Count | 8 |
| First | 2026-12-22 | Last | 2026-12-22 |
| Status | mitigated | Issue | skill:create-issue |

不具合の修正では、起票前に最小の再現スクリプトで原因を 1 つに絞り、同じリポジトリの過大見積もりの記録（OBS-029・OBS-039）を見てから実装分とレビュー対応分を積む。原因の調査が予定から外れ、作業が修正・テスト・レビュー対応だけになるので、余裕を大きく積まずに済む。

- 2026-12-22: Issue #634 / PR #636。AI 予定 1.5h → 実績 1.0h（hook 実測 wallclock 0.4h）、乖離率 0.67。集計母集団 5 件のうち、帯（0.50〜2.00）に収まったのはこの 1 件だけ（初回）
- 2026-12-22: Issue #633 / PR #635（文書 13 件）。OBS-029 を見てレビュー対応分を実装分の半分で積み、AI 予定 1.5h → 実績 1.0h（hook 実測 wallclock 0.7h）、乖離率 0.67。不具合の再現は無く、過大見積もりの記録を見て積む側だけが当てはまる。起票時点で実装は済んでいた
- 2026-12-22: Issue #637 / PR #638（文書 14 件）。OBS-029 と #633 の実績を見て AI 予定 1.5h → 実績 1.0h（hook 実測 wallclock 0.9h）、乖離率 0.67。Count 3 で定着の提案は見送り: 過去の実績と見積もりの観測を引いてから積む手順は、`create-issue` の「過去実績の参照（3 層すべて）」に既にある
- 2026-12-22: Issue #647 / PR #649。起票前に再現して原因を絞ってから積み、AI 予定 2.0h（起票後に足した範囲の 0.5h を含む）→ 実績 1.0h（hook 実測 wallclock 0.8h）、乖離率 0.50 で帯の下端に収まった。参照先の `create-issue`「過去実績の参照」が実在することも確認した
- 2026-12-22: Issue #645 / PR #650。起票前の再現で原因を 1 つずつに絞り、OBS-029・OBS-039 を見て最小値の 1.0h で積んだ。AI 予定 1.0h → 実績 1.2h（hook 実測 wallclock 1.1h）、乖離率 1.20。実装分は予定 0.6h に対して 0.4h、レビュー対応分は予定 0.3h に対して 0.8h で、内訳の外れが相殺して帯に収まった
- 2026-12-22: Issue #651 / PR #652。起票前に 2 件とも再現し、AI 予定 1.5h → 実績 1.5h（hook 実測 wallclock 0.6h）、乖離率 1.00。内訳は実装 1.0h、レビュー対応と develop の取り込み 0.5h で、どちらも予定どおり
- 2026-12-22: Issue #653 / PR #654。起票前に再現して原因を絞り、#651 の実績を見て AI 予定 1.5h → 実績 1.5h、乖離率 1.00。内訳は実装 1.0h、レビューと CI への対応 0.5h で、どちらも予定どおり。hook 実測の wallclock 3.1h には、Mac のスリープと待ち時間の約 2.4h が入っている。参照先の `create-issue`「過去実績の参照」が実在することも確認した
- 2026-12-22: Issue #657 / PR #658。起票前に 2 件とも再現し、直す方針も利用者が決めてから、#651・#653 の実績を見て AI 予定 1.5h → 実績 1.0h（hook 実測 wallclock 0.6h）、乖離率 0.67。参照先の `create-issue`「過去実績の参照」が実在することも確認した

---

<a id="obs-063"></a>

### OBS-063: 着手前の検索で出た知見を実装後の差分に当て直さないままコミットすると、知っていたはずの落とし穴をレビューで指摘される

| Kind | problem | Count | 1 |
| First | 2026-12-22 | Last | 2026-12-22 |
| Status | active | Issue | なし |

着手前の検索はまだ差分が無い時点で読むので、後から書いた行のどこに当てはまるかまでは気付けない → 最初のコミットの前に、検索で出た知見の一覧を差分と 1 件ずつ照らし合わせ、当てはまるものを直してからコミットする。

- 2026-12-22: Issue #634 / PR #636。着手前の検索に ACE-580-5（パス区切りは列挙の時点で `/` に揃える）が出ていたが、`path.relative` の結果をそのまま公開する実装とテストをコミットし、レビュー 2 系統から Windows での不一致を Warning として指摘された（初回）

---

<a id="obs-064"></a>

### OBS-064: Issue テンプレートの種別の選択欄がチェックボックスだと、選ばなかった項目を `finish.sh precheck` が未達の受け入れ条件として数え、マージ前に止まる

| Kind | problem | Count | 2 |
| First | 2026-12-22 | Last | 2026-12-22 |
| Status | active | Issue | なし |

`docs.md`・`refactor.md` の「背景」と `infra.md` の「変更内容」「対象環境」は、当てはまるものだけを選ぶ欄を `- [ ]` で書いている。検査は節を区別せず Issue 本文の未チェックをすべて数えるため、受け入れ条件が全件達成でも `PRECHECK=blocked` になり、`--ack-unchecked` での再実行と理由の説明が要る → 起票時に、選ばなかった項目を本文から消すか、選択欄を通常の箇条書きにする。

- 2026-12-22: Issue #633 / PR #635。受け入れ条件 6 件は達成済みだったが、「新機能のドキュメント化」「ドキュメントの再構成」の 2 行が残って止まり、`--ack-unchecked` を付けて通した（初回）
- 2026-12-22: Issue #637 / PR #638。受け入れ条件 9 件を達成しても、同じ 2 行が残るため `--ack-unchecked` を付けて通した。この観測が台帳に入った後に起票したが、選ばなかった項目を本文から消していなかった

---

<a id="obs-065"></a>

### OBS-065: Issue の「参照ドキュメント（必ず読む）」を着手時に確かめないと、必読文書を一部しか読んでいないことにマージ前の照合まで気付かない

| Kind | problem | Count | 3 |
| First | 2026-12-22 | Last | 2026-12-22 |
| Status | active | Issue | なし |

必要な箇所だけを検索して作業を進めると、読んだつもりのまま実装・レビュー・push まで終わり、規則に反する変更があった場合はそこから手戻りになる → 着手時に参照ドキュメントの欄を 1 件ずつ開き、読み終えた時点でチェックを付ける。

- 2026-12-22: Issue #637 / PR #638。`MASTER.md` は版の規則など一部の検索と抜粋だけで進め、全文を読んだのはマージ直前だった。規則に反する変更は無く、手戻りは起きなかった（初回）
- 2026-12-22: Issue #646 / PR #648。`PATTERNS.md` と `TESTING.md` を読んだのは、マージ直前の照合だった。矛盾する変更は無かったが、`TESTING.md` の「変異テストの結果を検査の先頭コメントへ書く」作法に気付いたのもこの時点で、テストには反映せず Issue の完了報告に表を残した
- 2026-12-22: Issue #647 / PR #649。必須の `PATTERNS.md` と推奨の `TESTING.md` を開いたのは、マージ後の振り返りだった。参照欄をチェックボックスなしで書いたため、マージ前の照合でも気付かなかった。`TESTING.md` の「変異の結果を検査の先頭コメントへ書き戻す」に沿っておらず、結果は PR 本文にだけ残った。Count 3 で改善を提案（承認待ち）

---

<a id="obs-066"></a>

### OBS-066: 抽出同期で元に戻る文書を `visibility: public` だけで判断すると、対象外の文書を挙げ、影響を受ける文書を漏らす

| Kind | problem | Count | 1 |
| First | 2026-12-22 | Last | 2026-12-22 |
| Status | active | Issue | なし |

`visibility: public` は公開してよいことを示すだけで、同期元に同じ文書があるか、版がそろっているかは示さない → 「次の同期で元に戻る」と書く前に、同期元の checkout で `node scripts/sync-to-public.mjs --target <公開側> --dry-run` を回し、上書きの一覧で確かめる。

- 2026-12-22: Issue #637 / PR #638。同期元への反映が必要な文書として 3 件を挙げたが、1 件は同期の対象外だった。別に上書きされる文書があることも書き漏らした。Issue・PR・完了報告に誤った記述が残り、反映作業の冒頭で範囲を調べ直した（初回）

---

<a id="obs-067"></a>

### OBS-067: マージ後の cleanup は対象 PR の head を保持する worktree ごと削除するので、別セッションが置いた git 管理外の成果物も一緒に消える

| Kind | problem | Count | 1 |
| First | 2026-12-22 | Last | 2026-12-22 |
| Status | active | Issue | なし |

削除前の clean 判定は gitignore 済みのファイルを数えず、dry-run の一覧にも worktree のパスしか出ない → 削除対象に自分のものでない worktree が出たら、その中で `git status --porcelain --ignored` を実行する。依存やビルド出力以外が残っていれば cleanup を実行せず、持ち主に確かめる。

- 2026-12-22: Issue #631 / PR #632。dry-run の削除対象が担当セッションの worktree で、`.claude/plans/prompt-audit/` に未適用のパッチと監査レポートが残っていた。cleanup を実行せずに止めたため、失ったものは無い（初回）

---

<a id="obs-068"></a>

### OBS-068: 入口文書の読み込みを一時フォルダのコピーで確かめると、`AGENTS.md` の読み込みが記録されず、読まれないと誤判定する

| Kind | problem | Count | 1 |
| First | 2026-12-22 | Last | 2026-12-22 |
| Status | active | Issue | なし |

同じ内容でも、リポジトリの worktree では読み込まれ、一時フォルダのコピーでは読み込まれなかった（原因は未確定。フォルダが信頼済みかどうかの違いを疑っている） → `InstructionsLoaded` hook で確かめるときは、対象の変更を展開した worktree で Claude Code を起動して測る。

- 2026-12-22: Issue #631 / PR #632。Claude Code 2.1.352。実装したセッションとマージを担当したセッションがどちらも一時フォルダで測り、worktree で測り直した（初回）

---

<a id="obs-069"></a>

### OBS-069: 未ログインの CLI を含めてクロスモデルレビューを起動すると、他のレーンが完走しても全体が終了コード 1 になり、指摘による失敗と見分けるためにログを読むことになる

| Kind | problem | Count | 6 |
| First | 2026-12-22 | Last | 2026-12-22 |
| Status | mitigated | Issue | skill:retrospective |

`--dry-run` の起動前確認は未ログインの grok-cli を「確かめられない（通常どおり起動する）」と表示するだけで、起動は止まらない → 未ログインと分かっている CLI は `--exclude-cli` で外して起動する。終了コードが非 0 のときは、統合レポートの「未完了の観点」で認証の失敗か指摘かを先に分ける。

- 2026-12-22: Issue #639 / PR #640。claude-code と codex-cli は指摘 0 件で完走したが、grok-cli が `Not signed in` で失敗し、全体が終了コード 1 になった。次のレビューは `--exclude-cli grok-cli` で起動し、終了コード 0 で終わった（初回）
- 2026-12-22: Issue #646 / PR #648。`--dry-run` で grok-cli が「確かめられない」と出たまま外さずに起動し、claude-code と codex-cli は完走したが、grok-cli が `Not signed in` で失敗して全体が終了コード 1 になった
- 2026-12-22: Issue #647 / PR #649。1 巡目は grok-cli を外さずに起動し、`Not signed in` で全体が終了コード 1 になった。2 巡目は `--exclude-cli grok-cli` で起動し、終了コード 0 で終わった。昇格見送り（許容範囲・上位原則/推論委譲）: 他のレーンの結果は失われず、ログを 1 回読めば見分けられ、避け方も本文にある
- 2026-12-22: Issue #645 / PR #650。1 巡目は grok-cli を外さずに起動し、`Not signed in` で全体が終了コード 1 になった。2 巡目は `--exclude-cli grok-cli` で起動し、終了コード 0 で終わった。参照先の `retrospective`「昇格閾値と特急レーン」が実在することも確認した
- 2026-12-22: Issue #653 / PR #654。`--dry-run` で grok-cli が「確かめられない」と出たまま外さずに起動し、claude-code と codex-cli は完走したが、grok-cli が `Not signed in` で失敗して全体が終了コード 1 になった。統合レポートで認証の失敗と分かり、やり直しは無い。参照先の `retrospective`「昇格閾値と特急レーン」が実在することも確認した
- 2026-12-22: Issue #657 / PR #658。1 巡目は grok-cli を外さずに起動し、`Not signed in` で全体が終了コード 1 になった。2 巡目は Codex だけで起動し、終了コード 0 で終わった。参照先の `retrospective`「昇格閾値と特急レーン」が実在することも確認した

---

<a id="obs-070"></a>

### OBS-070: 外部ツールとの不一致を「エラー文言が出ないこと」で判定するテストは、ツール側が文言を変えると、不一致があっても通ってしまう

| Kind | problem | Count | 1 |
| First | 2026-12-22 | Last | 2026-12-22 |
| Status | active | Issue | なし |

否定のアサーション（`not.toMatch(旧文言)`）は、文言が変わると何も検査しなくなる → 終了コードなど、ツールが契約として公開している値で判定する。書き換えたら、対象を 1 行改変してテストが失敗することを確かめる。

- 2026-12-22: ff-dev-toolkit 4.2.1 のレビューシムへの更新作業。不一致の文言が「版が一致しません」から「内容不一致です」に変わり、旧文言の不在で判定していた照合テストが空振りになるところだった。`--print-toolkit-root` の終了コード（0 = 一致、2 = 拒否）で判定する形に直し、シムを 1 行改変して失敗することを確かめた（初回）

---

<a id="obs-071"></a>

### OBS-071: 続きの作業を別セッションへ頼むとき「先行 PR が未マージなら待つ」とだけ書くと、重ならないファイルの作業まで止まる

| Kind | problem | Count | 2 |
| First | 2026-12-22 | Last | 2026-12-22 |
| Status | active | Issue | なし |

依頼先は着手前に止まり、待つか先行 PR のブランチに重ねるかを聞き返してくる → 依頼文を書く前に先行 PR の変更ファイルを `git diff --name-only` で調べ、今できる範囲とマージ後に回すファイルを分けて書く。

- 2026-12-22: PR #644 のレビューで見つけた問題を 3 件の別セッションに分けた。うち 2 件の依頼文に「未マージなら指示を待つ」と書いたため、どちらも着手前に止まって確認の往復が 1 回ずつ起きた。重なるのは 1 件目が 1 ファイル、2 件目が 2 ファイルだけで、範囲を分けて返すとすぐに進んだ（初回）
- 2026-12-22: PR #649 のレビューで見つけた 2 件を別セッションに頼むとき、依頼文に「未マージなら指示を待つ」と書いたため、着手前に止まって確認の往復が 1 回起きた。重なるのは 1 ファイルの離れた行だけで、条件を外すとすぐに進んだ

---

<a id="obs-072"></a>

### OBS-072: 文書に載せる hook の設定例は、一時フォルダに写して `claude --init-only --setting-sources project` を実行すると、発火するかを確かめられる

| Kind | keep | Count | 1 |
| First | 2026-12-22 | Last | 2026-12-22 |
| Status | active | Issue | なし |

JSON として正しくても発火しない例は、目視でも品質ゲートでも見つからない → 例を一時フォルダの `.claude/settings.json` に置き、目印のファイルを書くだけのスクリプトを hook に指定して実行し、目印の有無で判定する。

- 2026-12-22: Issue #643 / PR #644。入れ子の足りない古い例は発火せず、直した例は発火することを確かめた。空白を含むパスでは動き、実行権限の無いスクリプトでは発火しないことも同じ方法で分かり、手順に `chmod +x` を足した（初回）

---

<a id="obs-073"></a>

### OBS-073: `multi-review.sh` が引数の誤りで起動前に終了しても巡回数に数えられ、次の正しい起動が上限のガードで止まる

| Kind | problem | Count | 1 |
| First | 2026-12-22 | Last | 2026-12-22 |
| Status | active | Issue | なし |

レビュアーが 1 つも動いていない回でも 1 巡として記録されるため、上限（2 巡）の残りが減り、修正後の確認にユーザーの承認が要るようになる → 前の回と違うオプションを使うときは、同じ引数を先に `--dry-run` で通してから起動する。

- 2026-12-22: Issue #646 / PR #648。2 巡目を値の無い `--continue-review` で起動し、`Unknown option: none` で終了した。次の起動は 3 巡目として止められ、修正後の差分のレビューはユーザーの承認を待って実行した（初回）。時間損失の単発提案は見送り（この回で最も時間を失った原因ではない）

---

<a id="obs-074"></a>

### OBS-074: 判定の漏れをレビューで指摘されたとき、指摘された入力だけを除く直し方をすると、次の巡で同じ種類の漏れを指摘される

| Kind | problem | Count | 3 |
| First | 2026-12-22 | Last | 2026-12-22 |
| Status | mitigated | Issue | skill:multi-review |

悪い形を 1 つずつ除く判定は、書き方の数だけ漏れが残り、レビューと品質ゲートがもう 1 回ずつ増える → 最初の指摘の時点で、合格にする形の側を決めて、それ以外をすべて不合格側へ倒す直し方に変える。

- 2026-12-22: Issue #646 / PR #648。1 巡目の指摘 2 件を個別に塞いだところ、追加の 1 巡で `PASSED / FAILED` と `PASS不可` が合格になると指摘された。レビュー 100 秒と push 時のゲート 88 秒が増えた（初回）。時間損失の単発提案は見送り（原則から導ける直し方の選択で、手順やツールの側で止められる地点が無い）
- 2026-12-22: Issue #645 / PR #650。コードブロックの判定を自前の正規表現で書き、1・2 巡目の指摘を個別に塞いだところ、3 巡目で別の 4 種類の入力の漏れを指摘された。markdown-it に任せる形へ変えると、それまでに指摘された入力はすべて GitHub の描画と一致した。レビュー 3 巡（483 秒）とゲート 3 回（330 秒）が増えた。時間損失の単発提案は見送り（同型の指摘が 2 回目なら原因を問う規定が `multi-review` の収束判定に既にあり、2 巡目で使わなかった）
- 2026-12-22: Issue #657 / PR #658。前回のレポートかどうかを更新時刻で見分ける判定で、1 巡目に「同時刻だと見落とす」と指摘され、同時刻を今回のものとして扱う形に直した。2 巡目で、今度は同時刻の前回のレポートで止まると指摘された。時刻をやめて内容の変化で見分ける形に変えた。レビュー 103 秒とゲート 1 回が増えた。Count 3 で昇格は見送り: 同型の指摘が 2 回目なら原因を問う規定が `multi-review` の収束判定に既にあり、今回はそのとおりに 2 巡目で判定の土台を変えて収束した。失った時間も数分にとどまる

---

<a id="obs-075"></a>

### OBS-075: ゲートを背景実行する呼び出しに前提の確認を同居させると、終了コードを正しく返していても exit-code guard が止める

| Kind | problem | Count | 3 |
| First | 2026-12-22 | Last | 2026-12-22 |
| Status | promoted | Issue | feel-flow/feelflow-plugins#3322 |

背景実行では、一覧に無いコマンドがすべてゲートの起動とみなされ、確認の行が `gate-exit-swallowed` で止まる → 前提の確認は前景の別の呼び出しで済ませ、背景実行の本文はゲートの行と `rc=$?; echo "EXIT=$rc"; exit $rc` だけにする。

- 2026-12-22: PR #649 の観測の送信で、`[ -z "$(git status --porcelain)" ] || { …; exit 1; }` をゲートの前に置いて止まった。確認を別の呼び出しに分ける 1 回のやり直しで済んだ（初回）。直す方針は Issue 列の開発元の Issue で決まっているため、新しい提案はしない
- 2026-12-22: PR #656 の push 前に、負荷が下がるのを待つだけの繰り返し処理を背景実行し、ゲートを含まないのに `gate-exit-swallowed` で止まった。待たずに次の確認へ進んだので、やり直しは無い
- 2026-12-22: Issue #653 / PR #654。負荷が下がるのを待つ繰り返し処理と `git push` を同じ呼び出しに書き、末尾で `rc=$?` を受けて `exit $rc` していたのに `gate-exit-swallowed` で止まった。待つ処理を別のスクリプトに分け、`bash <待つスクリプト> && git push > <ログ> 2>&1` の形にすると通った

---

<a id="obs-076"></a>

### OBS-076: プラグインの改善提案の起票先を `plugin.json` の `repository` だけで決めると、開発元ではなく一方向の同期先を選んでしまう

| Kind | problem | Count | 1 |
| First | 2026-12-22 | Last | 2026-12-22 |
| Status | active | Issue | なし |

同期先に起票しても、直す場所は別のリポジトリになる → 提案を出す前に、この台帳の `Issue` 列と候補リポジトリの `AGENTS.md` で開発元を確かめる。

- 2026-12-22: PR #649 の振り返りで、ff-dev-toolkit の改善提案の起票先に公開の同期先を示した。起票の承認を待つ間に、OBS-016 の記録から開発元が別にあると気付いて直した。起票はしていない（初回）

---

<a id="obs-077"></a>

### OBS-077: 処理時間の増分を実時間で測って報告すると、並行して動く他の処理の負荷で値がぶれ、報告を訂正することになる

| Kind | problem | Count | 1 |
| First | 2026-12-22 | Last | 2026-12-22 |
| Status | active | Issue | なし |

同じ Mac で複数のセッションが動いていると、新旧を交互に測っても実時間の中央値が測るたびに変わる → 増分は CPU 時間で測り、実際に採用する設定のまま測ってから報告に書く。

- 2026-12-22: Issue #645 / PR #650。markdown-it への置き換えで延びる起動時間を、採用しない設定で測った約 0.5 秒、実時間で測った約 0.26 秒と報告し、CPU 時間で測り直して約 0.14 秒（280 ms → 420 ms）に訂正した。実時間の中央値の差は 3 回の測定で 256 ms・605 ms・740 ms とぶれた。最初の値は、ユーザーが置き換えを決める材料にも載っていた（初回）

---

---

<a id="obs-078"></a>

### OBS-078: 動作要件（bash の版など）を変える修正で、その要件を書いた文書を検索せずに PR を出すと、後から 1 行の追加コミットとゲートの測り直しになる

| Kind | problem | Count | 1 |
| First | 2026-12-22 | Last | 2026-12-22 |
| Status | active | Issue | なし |

動作要件はスクリプトの中だけでなく、前提条件の節にも書かれている → 実装と同じコミットの前に、要件の表記（`Bash 4` など）で文書全体を検索して、一緒に直す。

- 2026-12-22: Issue #651 / PR #652。`setup-github-labels.sh` を bash 3.2 で動くようにした後、マージ前の最終確認で `multi-cli-review-orchestration.md` の「Bash 4.0以上」が残っていると分かった。1 行の追加コミットで品質ゲートがもう 1 回必要になり、そのゲートが OBS-022 の時間切れに当たった（初回）

---

<a id="obs-079"></a>

### OBS-079: 数分かかる計測を背景で走らせたまま Mac がスリープすると、所要時間が何倍にも延びて記録され、原因の切り分けと測り直しになる

| Kind | problem | Count | 2 |
| First | 2026-12-22 | Last | 2026-12-22 |
| Status | active | Issue | なし |

スリープ中も時計は進むので、処理が遅いのか止まっていたのかを結果だけでは区別できない → 計測の前に電源とふたの状態を確かめ、後でスリープの記録と実行時刻を突き合わせる。`pmset -g log` は 2 分以上かかることがあるため、出力はファイルに受けて背景で取る。

- 2026-12-22: Issue #655 / PR #656。120 秒で止まるはずのテストが約 2040 秒と記録された。スリープの記録は 17:26 から 19:27 までに 15 回あり、`caffeinate -i` を付けた測り直しも 2013 秒になった。止まるまでの実時間は確かめられず、Vitest が報告した上限だけを根拠にした（初回）
- 2026-12-22: Issue #653 / PR #654。push 時の品質ゲートが、スリープと重なった 28 分の間に無関係なテスト 2 件の時間切れで止まった（Vitest の記録では 1 件が 1057747ms）。負荷平均 155 だけを原因と見て、負荷が下がるのを約 60 分待った。その間もほとんどスリープしていた。スリープと負荷のどちらが効いたかは切り分けていない。制限時間を延ばす対策は #655 で develop に入っている（OBS-022 には重ねて数えない）。単発の提案は見送り: ふたを閉じる操作は作業の手前で防げない

---

<a id="obs-080"></a>

### OBS-080: シェルの表示を空白まで比べるテストは、ロケールが未設定の手元では通り、UTF-8 の CI で落ちる

| Kind | problem | Count | 1 |
| First | 2026-12-22 | Last | 2026-12-22 |
| Status | active | Issue | なし |

bash の `${#変数}` は、UTF-8 のロケールでは文字数、未設定ではバイト数を返すので、`✗` などを含む表の余白が環境で変わる。AI エージェントの Bash は `LANG` が未設定のことがあり、手元のゲートだけでは気付けない → 表示を比べるテストは、`LANG=C.UTF-8` と未設定の両方で実行してから push する。文書に載せる出力例は UTF-8 の端末で採る。

- 2026-12-22: Issue #653 / PR #654。文書の出力例と実際の出力を比べるテストが、push 時の全件ゲートを通ったのに CI で落ちた（余白が 19 と 21 で違う）。文書の例も、普通の端末と違う余白で採っていた。同じ指摘が Claude Code と Codex のレビューからも出ていて、1 つのコミットで一緒に直した（初回）

---
