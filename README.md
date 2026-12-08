# ParticlePixelPlayground-CreatureLab

水槽探検ゲームに生き物を足したときの比較実験を、iPhone などの実機で遊んで確かめるための公開先。本番リポジトリ（ParticlePixelPlayground）とは別に管理する。

- 一覧: https://kitamiya1.github.io/ParticlePixelPlayground-CreatureLab/
- 各実験: `exp/<slug>/`（ビルド済みの dist をそのまま置く。ここではビルドしない）
- 公開は main ブランチの中身をそのまま Pages に出す（Actions なし。`.nojekyll` あり）

## 実験を足す

1. ゲーム側でブラウザ版をビルドする（`npm run build`。すでに最新の dist があればそれを使う）
2. このフォルダで:

```powershell
powershell -NoProfile -File publish.ps1 -Dist <ゲームの dist> -Slug 2026-12-09-frog -Title "見出し" -Note "説明" -Push
```

最後にプレイ用 URL が出る。同じ Slug なら上書き。既定の入口は `aquarium.html?dev=1`（開発用ボード付き）で、`-Entry` で変えられる。

## 保存の分離

GitHub Pages は同じアカウントのリポジトリが同じオリジン（kitamiya1.github.io）になるため、何もしないと本番の進捗と同じ保存先を使ってしまう。`publish.ps1` は各実験の HTML の先頭に `lab-storage.js` を差し込み、localStorage・sessionStorage のキーと IndexedDB のデータベース名に `lab/<slug>:` を付ける。本番とも、ほかの実験とも保存は交わらない。ゲーム本体のコードには手を入れない。

Service Worker やキャッシュ API を使うビルドを載せる場合は、この分離では足りないので別に考える。
