// MASTER.md参照: マジックナンバー禁止。意味と単位をコメントで明示。

/**
 * 抜粋生成時の前後文字数（chars）
 * ユースケース: ドキュメント検索結果 excerpt。
 * 範囲: 40〜200 推奨。可変要件が出れば環境変数化。
 */
export const EXCERPT_PADDING_CHARS = 80 as const;

/** コードブロックの開始・終了に要る記号（` か ~）の最小数（文字）。CommonMark の定義値 */
export const MIN_FENCE_LENGTH = 3 as const;

/** コードブロックとリスト項目の行で、記号の前に置ける空白の上限（文字）。CommonMark の定義値 */
export const MAX_BLOCK_INDENT = 3 as const;

/** 番号付きリストの番号の上限（桁）。CommonMark の定義値 */
export const MAX_LIST_NUMBER_DIGITS = 9 as const;

/** Specステータス列挙 */
export const SPEC_STATUS = [
  "draft",
  "review",
  "approved",
  "implementing",
  "done",
  "deprecated"
] as const;
export type SpecStatus = typeof SPEC_STATUS[number];
