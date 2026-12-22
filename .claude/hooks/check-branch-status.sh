#!/bin/bash

# =============================================================================
# Claude Code SessionStart Hook: ブランチ状態チェック
# =============================================================================
# 目的: PRマージ後のブランチ切り替え忘れを防ぐ
# 実行タイミング: Claude Codeセッション開始時（SessionStart）
#
# 動作:
# 1. 一度 push したブランチがリモートから消えている場合 → PRマージ済みの可能性を警告
#    （まだ push していないブランチと、リモートに接続できない場合は警告しない。
#    -u なしで push したブランチは、fetch --prune で追跡 ref が消えると検出できない）
# 2. mainブランチより大幅に遅れている場合 → rebaseを推奨
#
# detached HEAD では何もしない。
# =============================================================================

# 設定: メインブランチ名（プロジェクトに合わせて変更してください）
MAIN_BRANCH="${MAIN_BRANCH:-develop}"

# 設定: 警告を出すコミット数の閾値
BEHIND_THRESHOLD="${BEHIND_THRESHOLD:-10}"

# git ls-remote --exit-code が「一致する ref がない」ときに返す終了コード
# （接続の失敗などは別の値になる）
LS_REMOTE_NO_MATCH=2

# 現在のブランチを取得（Gitリポジトリでない場合と detached HEAD はスキップ）
# --short は、同じ名前のタグがあると heads/<名前> を返すので使わない
CURRENT_REF=$(git symbolic-ref --quiet HEAD 2>/dev/null) || exit 0
CURRENT_BRANCH=${CURRENT_REF#refs/heads/}

# developブランチにいる場合はチェック不要
if [ "$CURRENT_BRANCH" = "$MAIN_BRANCH" ]; then
  exit 0
fi

# リモートの最新情報を取得（タイムアウト付き）
# ネットワーク遅延を考慮して短時間で完了させる
timeout 5s git fetch origin "$MAIN_BRANCH" 2>/dev/null || true

# =============================================================================
# チェック1: 一度 push したブランチがリモートから消えていないか
# =============================================================================
# push した形跡は次のどちらかで判断する。upstream があるだけでは足りない
# （origin/develop から切ったブランチは、push 前でも upstream が origin/develop になる）。
# - upstream が、このブランチと同じ名前のリモートブランチを指している
# - 設定上の push 先（pushRemote や pushDefault）か origin に、このブランチの追跡 ref が残っている
#   （-u なしで push した場合）
PUSHED_REMOTE=""
if [ "$(git config "branch.$CURRENT_BRANCH.merge")" = "refs/heads/$CURRENT_BRANCH" ]; then
  PUSHED_REMOTE=$(git config "branch.$CURRENT_BRANCH.remote")
else
  for REMOTE in "$(git for-each-ref --format='%(push:remotename)' "$CURRENT_REF")" origin; do
    if git show-ref --verify --quiet "refs/remotes/$REMOTE/$CURRENT_BRANCH"; then
      PUSHED_REMOTE="$REMOTE"
      break
    fi
  done
fi

LS_REMOTE_STATUS=0
if [ -n "$PUSHED_REMOTE" ]; then
  git ls-remote --exit-code --heads "$PUSHED_REMOTE" "refs/heads/$CURRENT_BRANCH" >/dev/null 2>&1
  LS_REMOTE_STATUS=$?
fi

if [ "$LS_REMOTE_STATUS" -eq "$LS_REMOTE_NO_MATCH" ]; then
  echo ""
  echo "⚠️  WARNING: 現在のブランチ '$CURRENT_BRANCH' はリモートに存在しません。"
  echo "   PRがマージ済みの可能性があります。"
  echo ""
  echo "   以下のコマンドで $MAIN_BRANCH ブランチに戻ることを推奨します："
  echo ""
  echo "   git checkout $MAIN_BRANCH"
  echo "   git pull origin $MAIN_BRANCH"
  echo "   git branch -d $CURRENT_BRANCH"
  echo ""
  exit 0
fi

# =============================================================================
# チェック2: 現在のブランチがmainブランチより大幅に遅れていないか
# =============================================================================
BEHIND=$(git rev-list --count HEAD..origin/$MAIN_BRANCH 2>/dev/null)

if [ ! -z "$BEHIND" ] && [ "$BEHIND" -gt "$BEHIND_THRESHOLD" ]; then
  echo ""
  echo "ℹ️  INFO: 現在のブランチは $MAIN_BRANCH から $BEHIND コミット遅れています。"
  echo "   最新の変更を取り込むことを検討してください："
  echo ""
  echo "   git checkout $MAIN_BRANCH"
  echo "   git pull origin $MAIN_BRANCH"
  echo "   git checkout $CURRENT_BRANCH"
  echo "   git rebase $MAIN_BRANCH"
  echo ""
fi

exit 0
