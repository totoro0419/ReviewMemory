# ReviewMemory

ChatGPTで整理した知識をGitHub上の `data/cards.json` に蓄積し、一覧暗記・重み付きカード復習で学ぶPWA。

設計: [DESIGN.md](DESIGN.md) / 教材追加: [AGENTS.md](AGENTS.md)。

```
npm run validate
npm test
npm run build
```

dist/ を静的サーバーで配信。教材初期状態は空。GitHub Pages Actionsで公開する。学習履歴はIndexedDBに保存し、サーバー送信しない。