# GitHub Copilot Instructions

このファイルには GitHub Copilot だけに必要な設定を書きます。全AIエージェント共通のルールは [`AGENTS.md`](../AGENTS.md) が正本です。コードの提案やレビューの前に `AGENTS.md` を読み、続けて [`docs-template/MASTER.md`](../docs-template/MASTER.md) を読んでください。

## GitHub Copilot for Pull Requests Behavior Control

### PR Comment Policy
When reviewing pull requests, GitHub Copilot MUST follow these rules:

1. **Single Comment per Review Session**
   - Provide ONE comprehensive review comment per PR update
   - Consolidate all feedback into a single structured comment
   - DO NOT post multiple separate comments for different issues

2. **Triggering Conditions**
   - Comment ONLY on the following PR events:
     - Initial PR creation (`opened`)
     - New commits pushed (`synchronize`)
   - DO NOT comment on:
     - PR reopening (`reopened`)
     - PR closing (`closed`)
     - Draft PR state changes

3. **Comment Structure**
   When commenting, use this structure:

   ```markdown
   ## Review Summary
   [Overall assessment]

   ## Critical Issues
   - [Issue 1]
   - [Issue 2]

   ## Suggestions
   - [Suggestion 1]
   - [Suggestion 2]

   ## Checklist
   - [ ] MASTER.md rules followed
   - [ ] No magic numbers
   - [ ] Type safety ensured
   ```

4. **Avoid Redundant Comments**
   - Check if a similar comment already exists before posting
   - Update existing comments instead of creating new ones when possible
   - Group related issues together

5. **Rate Limiting**
   - Maximum 1 review comment per PR event
   - Wait for human response before providing follow-up suggestions
   - Respect the "review requested" flag

### Workflow Integration
- リリースノートの自動化を使う場合は、チーム方針に合わせる（本リポ主軸は手動。`.github/release-drafter.yml` のカテゴリは参考用）
- 手動リリースでも、管理用の雑務にリソースを奪わない（コード品質のレビューに集中する）
- Focus on code quality, not administrative tasks

### Review Router Workflow

> **⚠️ ステータス（オプトイン）**: GitHub Copilot の従量課金化に伴い、`@review-router` は既定のレビュー体制から除外されました。標準は Claude Code（pr-review-toolkit）+ Codex CLI のクロスモデルレビューです。本節は課金を許容して Copilot でレビューする場合の参考手順です。

PR作成後、マージ前に `@review-router` エージェントを呼び出して包括的なレビューを実施します。

**使用方法**:

```text
@review-router このPRをレビューして
```

`@review-router` は、Copilot CLI が使える場合は決まった観点をレビュースクリプトで実行します。使えない場合は、変更内容を分析して以下のスキルを自動判定・実行します：
- Code Review（常に実行）
- Error Handler Hunt（常に実行）
- Test Analysis（テスト変更時）
- Type Design Analysis（型定義変更時）
- Comment Analysis（コメント・ドキュメント変更時）
- Code Simplification（複雑なコード検出時）

詳細は `.github/agents/review-router.agent.md` を参照。
