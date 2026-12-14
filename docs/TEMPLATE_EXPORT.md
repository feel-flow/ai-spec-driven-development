---
id: template-export
title: ff-dev-toolkit正本からのテンプレート直接配布
version: 1.2.0
status: active
created: 2026-09-08
updated: 2026-12-14
owner: feel-flow
tags: [asdd, templates, distribution]
references:
  - docs/DESIGN_PRINCIPLES.md
changeImpact: medium
visibility: public
---

# ff-dev-toolkit正本からのテンプレート直接配布

スキル・生成処理・配布テンプレートの正本は `feelflow-plugins` の `plugins/ff-dev-toolkit` とする。このリポジトリの直接利用用テンプレートは、**レビューした固定コミットから対象を限定して一方向に出力する。** `docs-template/` 全体のコピーや利用先へのSKILL.mdの複製は行わない。

本書と同期ツールの追加は、2.0テンプレートの出力・公開完了を意味しない。初回の出力は [Issue #525](https://github.com/feel-flow/ai-spec-driven-development/issues/525) で追跡した。出力は正本のリリース済みの版から行うのを原則とし、未リリースの候補から出力した回は手順 1 のとおり「候補の検証」と記録する（下の「出力の記録」）。

## 出力するものと残すもの

初回の対象はMASTER、PROJECT、DOMAIN、ARCHITECTURE、PATTERNS、TESTING、DEPLOYMENTの7文書に限定する。対象パスは `scripts/export-toolkit-templates.mjs` の `FILES` が持つ。7文書を利用先ですべて必須にする意味ではない。

- 対象ファイルはGitオブジェクトのバイト列のまま出力し、同じ相対パスと既存URLを維持する。
- `docs-template/.template-source.json` に出力元リポジトリ、ref、完全なコミットSHA、プラグイン版、ライセンス名、各ファイルのSHA-256を記録する。
- `docs-template/SOURCE_LICENSE.txt` に正本のLICENSEを同梱する。プラグイン由来の出力を、本リポジトリ全体のMIT表記で上書きしない。ファイル中の著作権・帰属表記も保持する。
- 対象外の既存ファイルは削除・上書きしない。個別に差分を検討してから、次の同期対象追加を決める。
- `.template-source.json` は由来と一致確認の証拠であり、GitHub Releaseが公開済みであることの証明ではない。

## 初回比較で確認した独自内容

2026-09-08時点の方法論側とプラグイン側を比較した。方法論側126ファイル、プラグイン側150ファイル、共通123ファイルのうち53が一致・70が相違した。これは初回棚卸しの記録であり、リリース時には対象コミットで再確認する。

| 対象                                                                                              | 差分と扱い                                                                                                                                                                                     |
| ------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `03-implementation/PATTERNS.md`                                                                   | 方法論側の9月6日の修正が先行していた。numeric codeにHTTP response形状を要求、1xx〜3xxの分類、SendGridのresponse.body取得、非HTTP causeを値でなく形状だけ記録する改善を、出力前に正本へ統合する |
| MASTER・TESTING・DEPLOYMENT                                                                       | 方法論側はプラグインなしで読める配布元表記を持つ。正本にも直接利用用URLを追加し、出力時の文字列置換に依存しない                                                                                |
| DOMAIN・ARCHITECTURE                                                                              | 正本の状態遷移の追加、ADRの例示番号と実採番の区別を確認する。既存内容を失わず取り込む                                                                                                          |
| `01-context/PROJECT.md`                                                                           | 初回比較で同一。対象に含めて由来を統一する                                                                                                                                                     |
| `SETUP_CURSOR.md`、`05-operations/deployment/cursor-cli-reviewer.md`、同 `gemini-cli-reviewer.md` | 方法論側のみに存在。既存URLを維持し、出力対象外のまま保持する                                                                                                                                  |
| その他の共通差分・プラグイン側のみの27ファイル                                                    | 初回対象外。ACE運用スクリプト、知識台帳、SKILL.mdなどを一括コピーしない                                                                                                                        |

PATTERNSの改善や直接利用用URLが、**選んだ正本コミットに含まれていること**を差分レビューで確認する。版番号が大きいという理由だけで、独自修正が取り込まれたと判断しない。

## リリース時の実行手順

メンテナは `feelflow-plugins` のローカルcheckoutと、このリポジトリの作業ブランチを使用する。出力ツールはコミットやpushを行わない。

1. 正本のリリースと公開プラグインの同期結果を確認し、対応するソースのrefまたはタグと、完全なコミットSHAを記録する。未公開の候補を使用した場合は「候補の検証」と報告する。
2. 初回比較の独自改善がソースに含まれるか確認する。旧ファイルが持つ必要な内容を失う場合は、先に正本へ反映する。
3. 次のコマンドの `SOURCE_CHECKOUT`・`SOURCE_REF`・`SOURCE_COMMIT` を確認した値に置き換え、計画を保存する。計画は対象の現在ハッシュと出力予定ハッシュを含む。

```bash
node scripts/export-toolkit-templates.mjs \
  --source SOURCE_CHECKOUT --ref SOURCE_REF --commit SOURCE_COMMIT \
  > /tmp/asdd-template-review.json
```

4. 各対象の差分を、指定コミットの `plugins/ff-dev-toolkit/docs-template/<相対パス>` とこのリポジトリの `docs-template/<相対パス>` で確認する。正本の作業中ファイルは使わない。出力対象とライセンスも確認する。
5. レビューした計画を指定して出力する。ソースrefが移動した場合や対象の手編集が入った場合は拒否される。新しい計画を取得し、変更理由を確認してから進める。

```bash
node scripts/export-toolkit-templates.mjs \
  --source SOURCE_CHECKOUT --ref SOURCE_REF --commit SOURCE_COMMIT \
  --apply --review-plan /tmp/asdd-template-review.json
node scripts/export-toolkit-templates.mjs \
  --source SOURCE_CHECKOUT --ref SOURCE_REF --commit SOURCE_COMMIT --check
```

6. 出力後に `npm run quality:local` を実行し、直接利用の導入案内と参照先を確認する。対象版の `asdd-init` やMCPとの適合も別に評価する。マージ後には配布先のファイルと由来情報を確認して、出力済み・公開済みを記録する。

`--check` はファイル・外部状態を変更せず、対象7文書・ライセンス・由来情報を指定コミットから再計算して照合する。任意の文書を追加しただけでは不一致にしない。対象ファイル・親ディレクトリがsymlinkの場合は出力前に拒否する。

途中で書き込みが止まった場合は、`--check` とGit差分から保存された範囲を確認する。前の計画を無理に再適用せず、現在のハッシュを含む新しい計画をレビューして再実行する。利用者の後続編集を消すような一括リセットをしない。

## 出力対象の手編集と運用上の判断

出力対象の 7 文書をこのリポジトリで直接編集すると、`.template-source.json` の SHA と食い違い、次の出力で手編集が失われる（2026-10 に MASTER / PATTERNS / TESTING / DEPLOYMENT の 4 文書で起きた。[Issue #583](https://github.com/feel-flow/ai-spec-driven-development/issues/583)）。追記が要るときは、先に正本（`feelflow-plugins` の同梱 `docs-template/`）へ反映し、マージ後に出力し直す。

- **このリポジトリ自身の ACE 昇格例**: `/ace-refine` が PATTERNS.md §14 へ昇格させた内容は、正本の汎用テンプレート（導入先の雛形）には含めないため、次の出力で外れる。昇格した知見は ACE Playbook のエントリ（`Status: active` のまま残る）を正とする。2026-10-17 の出力で ACE-001 / ACE-445-1 / ACE-018 / ACE-489-1 の 4 件が §14 から外れた。`/ace-refine` は PATTERNS.md に ID が無いエントリを昇格の候補にするので、このリポジトリで回すときは R3-d（PATTERNS 昇格）の候補を承認しない（昇格済みの記録は PLAYBOOK.md の Changelog の `Promoted:` 行を正とする）
- **`--check` を品質ゲートに入れない**: `--check` は正本の checkout を必要とし、`quality:local` の前提（このリポジトリだけで完結する）を崩すため、ゲートには入れない。記録の SHA だけと照合する形も、`/ace-refine` の昇格のような正当な手編集まで止めるため採らない。手編集は出力前の計画の差分（手順 4）で確認する
- **出力した文書が参照する初期セット外の文書**: 正本の MASTER.md は `08-knowledge/README.md`（証跡文書の置き場の定義）を参照するが、このリポジトリの `docs-template/` には無い。直接利用の配布元は MASTER.md 冒頭の ff-dev-toolkit で、そこには在るためリンク切れではない。このリポジトリで使う必要が出たら、その時点で正本からコピーする

### テスト戦略に評価例を追加した版の再現

[Issue #625](https://github.com/feel-flow/ai-spec-driven-development/issues/625) では、基準版の TESTING 1.5.0 に「検査を絞った効果と検出力を確かめる」だけを取り込み、直接配布版を 1.6.0 にした。ほかの 6 文書とライセンスは基準版のまま。ワークフロー原則は 7 文書の対象外なので、別途レビューする。

この版を再現するには、正本の checkout に両方のコミットを用意し、このリポジトリで `npm ci` を実行する。評価例を取り込むときだけ `markdown-it` でコード例と実際の見出しを区別する。上の計画・出力・照合のすべてで、`--ref` と `--commit` に基準版の `aba5a3fa45375c9fc74f257b3d7a7edf5c790a93` を指定し、`--testing-supplement 7f82642fa65033760b36a3e3740b867680be35c5` を加える。省略すると基準版だけが出力され、追加した節が失われる。次の一括更新では、この内容が正本に残っていることを確認してからオプションを外す。

`.template-source.json` の `source` は基準版を示す。`supplements` には追加元のコミット、節名、基準文書と追加節の SHA-256 を記録する。節は見出しから末尾の改行 1 つまでを含む。`files` は出力後のハッシュを示す。

### 出力の記録

| 日付       | 正本のコミット                             | プラグイン版 | 備考                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                           |
| ---------- | ------------------------------------------ | ------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| 2026-09-08 | `5dd43c160342c3c8044de1cebdba145e314017f1` | 0.92.0       | 初回出力（[Issue #525](https://github.com/feel-flow/ai-spec-driven-development/issues/525)）                                                                                                                                                                                                                                                                                                                                                                                                                                   |
| 2026-10-17 | `2a8bd46e9d68f933478c52b8c298cf722551e9a2` | 0.153.0      | 候補の検証。0.153.0 は出力元コミット時点の `plugin.json` の値で、公開済みの v0.153.0 はこの出力内容を含まない（含むのは次のリリース）。リリース後は `git merge-base --is-ancestor 2a8bd46e <リリースのコミット>` で取り込まれたことを確かめ、リリースのコミットから出力し直す（`.template-source.json` の commit / version だけが変わる見込み。`.template-source.json` 自身も照合対象なので、別コミットを指定した `--check` は一致しない）。4 文書の手編集を正本へ反映してから出力（feelflow-plugins の bundle #2137 / #2167） |
| 2026-10-17 | `aba5a3fa45375c9fc74f257b3d7a7edf5c790a93` | 0.154.0      | v0.154.0 リリース対象の固定コミットから再出力。PATTERNS / TESTING と manifest を更新し、ERRORS / FALLBACK および兄弟文書・同梱スキルの安全化は同じ Issue #586 の PR で手動移植する。公開確認の証跡は [Issue #586](https://github.com/feel-flow/ai-spec-driven-development/issues/586) の完了報告へ記録する。                                                                                                                                                                                                                   |
| 2026-12-14 | `7f82642fa65033760b36a3e3740b867680be35c5` | 0.154.0 基準 | 候補の検証。`--commit` は `aba5a3fa…`、`--testing-supplement` は左記の `7f82642f…`。TESTING の評価例だけを追加。追加元はプラグインのリリースを示さない。                                                                                                                                                                                                                                                                                                                                                                       |

## 直接利用者の読み方

プラグインを使わずファイルを参照・コピーする場合、本文中の `${CLAUDE_PLUGIN_ROOT}` をシェルで展開する必要はない。文書にある公開配布元の同じ相対パスから、利用する配布版に対応するファイルを参照する。必要な拡張文書だけを追加し、既存の手編集や合意を残す。

スキルの導入、Hookの対応、文書検索、書籍の改訂・公開は、静的テンプレートの出力だけでは完了しない。それぞれの配布版と実際の動作・公開状態を確認する。

## Changelog

### [1.2.0] - 2026-12-14

- テスト戦略の評価例だけを別のコミットから取り込み、再現・照合する手順を追加した。

### [1.1.1] - 2026-10-17

- エラー処理安全化の再出力元（v0.154.0 リリース対象の固定コミット）と手動移植の範囲を記録した（Issue #586）。

### [1.1.0] - 2026-10-17

- 追加: 出力対象の手編集の扱い（先に正本へ反映）、このリポジトリ自身の ACE 昇格例を出力で外す判断、`--check` を品質ゲートに入れない判断、出力の記録（[Issue #583](https://github.com/feel-flow/ai-spec-driven-development/issues/583)）。運用の判断を追記する項目追加なので minor・changeImpact medium。

### [1.0.0] - 2026-09-08

- 追加: 初回差分監査、対象限定・固定SHA・レビュー計画による出力、ライセンス・一致検証、公開境界を定義。
