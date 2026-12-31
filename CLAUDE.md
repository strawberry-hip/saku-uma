# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

「さくま名人のぐりぐり軸馬予想」: JRA中央競馬の軸馬予想と答え合わせの静的サイト(Astro、GitHub Pages)。画面の文言は日本語で、ポップでくだけた「ぐだぐだ」な調子にする。

## コマンド

- `npm run dev`: 実データ(`src/data/days/`)で表示
- `npm run dev:sample`: 架空のサンプル(`src/data/samples/`)で表示。見た目の確認はこちら
- `npm run ci`: テスト、型チェック、ビルド。デプロイ時も同じものが走る
- `npm test` / `npm run check` / `npm run build`: 個別に実行
- 単体のテスト: `node --test --test-name-pattern='同着' tests/stats.test.ts`
- `npx astro preview stop`: `astro preview` は環境によりバックグラウンドで動き続けるので、これで止める

リンターは入れていない。

## データの流れ

開催日ごとのYAML → `src/content.config.ts`(`SAMPLE=1` で読み込み元を切り替え) → `src/lib/schema.ts` で検証 → `src/lib/site.ts` の `getDays()`(新しい順、日付の重複はエラー) → 各ページ。的中率はデータに書かず、`src/lib/stats.ts` がビルド時に計算する。

- **入力項目の定義は2か所にある**: `src/lib/schema.ts`(検証)と `.pages.yml`(スマホ・PC用のPages CMSの入力フォーム)。項目を変えるときは両方を直す。
- CMSは空欄を `null` や `""` で保存しうるため、`schema.ts` の `clean()` が未入力に変換してから検証する。空の入れ物(`first: {}` など)も未入力になる。
- 着順(`first`〜`third`)は馬番 `no`、人気、単勝オッズ、騎手名を持つオブジェクト。YAMLでは `first: 7` と馬番だけでも書けるが、検証後は必ず `{ no: 7 }` の形になるので、コードでは `result.first.no` を使う。
- 払戻金の券種と番号の数は `schema.ts` の `BETS` が基準。`combo` は `7-3-12` のような半角ハイフン区切りの文字列。
- 入力に誤りがあるとビルドが失敗し、公開中のサイトは前の版のまま残る。検証を緩めて通さないこと。
- `schema.ts` と `stats.ts` はNodeのテストから直接読み込むので、`astro:content` に依存させない。依存する処理は `site.ts` に置く。この2ファイル間のimportには拡張子 `.ts` が要る。

## 集計のルール

- 的中は軸馬が1着のときだけ。1着同着は的中(`deadHeat: true` とし、同着の馬を `second` に書く)。
- 結果待ちと `void: true`(軸馬の取消、レース中止など)は的中率の分母に入れない。
- 馬連や3連単は将来追加する予定。そのために `result` は3着までと払戻金(`payouts`、100円あたり)を持っている。払戻金は表示だけで、集計には使っていない。

## 注意点

- サイトは `/saku-uma` の下で公開する(`astro.config.mjs` の `base`)。内部リンクと `public/` のファイルは必ず `site.ts` の `url()` を通す。`trailingSlash: 'always'` なのでページのパスは `/` で終える。
- カレンダーの月表示はブラウザ側で描画する。静的サイトなので、「今日」に依存する表示をビルド時に作ると古くなる。
- トップの動画は `public/media/opening.mp4` があるときだけ出る(`src/components/Opening.astro`。再生前と再生後は赤ペンの表紙を重ねる)。転送量を抑え、音声付きで再生できるように、自動再生にせず `preload="none"` にしている。
- `main` へのpushで `.github/workflows/deploy.yml` がGitHub Pagesに公開する。
