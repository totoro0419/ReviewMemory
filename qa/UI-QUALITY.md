# UI implementation quality 適用記録

Libraryから取得した UI Implementation Quality Skill v0.2 の SKILL.md の運用モデル・継承順・完了ゲートを使用した。v0.3 ZIPおよび付属のCore/Pattern/Platform YAML、engine/checklist全文はこの環境では未取得。従って完全適用とは主張しない。

- タスク: 片側を隠す一覧、想起→開示→自己判定、カード再出題、履歴回復。
- Pattern: ナビゲーションは4つの主要画面、ネイティブselect、button、details、明示的な開示、独立した判定。ネイティブ要素を優先。
- Web: 320pxを想定した2列、44px操作対象（一覧のセル内操作を含む）、文字折返し、フォーカスリング、色と文字・記号、ダークモード、safe area。
- 状態: 空、ロード、エラー、オフライン、無効ボタン、選択、保存成功/失敗、途中再開、バックアップ復元の確認。
- データ: IndexedDBに履歴とセッションを一括保存。判定前の開示、重複attempt防止、復元前確認。
- Runtime QA: 実ブラウザ操作・画面証跡・物理端末・スクリーンリーダー・ズームの検査は実施結果を得るまでUNVERIFIED。ビルド成功のみでUI完了とはしない。
- 技術判断: 依存なしのES ModulesとNode静的ビルドに変更（TypeScript/Viteを使わない）。機能・配信要件を維持し、依存インストールやビルドの失敗点を削減する。
