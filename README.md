# さくま名人のぐりぐり軸馬予想

中央競馬の軸馬予想と答え合わせのサイト。Astroで静的に作り、GitHub Pagesで公開する。

## 予想と結果の更新

`src/data/days/` に開催日ごとのYAMLを1つ置く。的中と的中率は自動計算(軸馬が1着なら的中)。

- **スマホ・PC(フォーム)**: https://app.pagescms.org にGitHubでログインし、このリポジトリの「予想と結果」を開く
- **PC(ファイル)**: 下の例のように書いてpushする

```yaml
date: 2027-01-09
comment: きょうのひとこと
races:
  - venue: 中山
    raceNo: 11
    raceName: レース名(省略可)
    surface: 芝 # 芝、ダート、障害
    distance: 2000
    axisNo: 7
    axisName: 馬の名前
    reason: 予想の理由
    # ここから下はレース後
    result:
      first: { no: 7, popularity: 3, odds: 6.4, jockey: 架空 太郎 }
      second: { no: 3, popularity: 1, odds: 2.1, jockey: 見本 花子 }
      third: { no: 12, popularity: 9, odds: 38.5, jockey: 例野 三郎 }
      payouts:
        - { bet: 単勝, combo: 7, amount: 640 }
        - { bet: 複勝, combo: 7, amount: 180 }
        - { bet: 複勝, combo: 3, amount: 120 }
        - { bet: 馬連, combo: 3-7, amount: 710 }
        - { bet: 3連単, combo: 7-3-12, amount: 24580 }
    review: 反省会
```

- 必須は `date`、`venue`、`raceNo`、`axisNo`、`axisName`。ほかは省略できる
- 着順は `first: 7` のように馬番だけでもよい。`odds` は単勝オッズ
- `payouts` は100円あたりの金額。`bet` は単勝、複勝、枠連、馬連、ワイド、馬単、3連複、3連単。同着などで複数あれば行を増やす
- 1着同着は `deadHeat: true` とし、同着の馬を `second` に書く
- 軸馬の取消やレース中止は、レースに `void: true` を付ける(集計しない)

入力に誤りがあると公開処理が止まり、それまでのサイトがそのまま残る。

## 動画

`public/media/opening.mp4`(H.264 + AAC、50MB以下)を置くとトップに出る。再生前と再生後は、赤ペンで「軸」をぐりぐり囲む表紙になる。

## 開発

- `npm run dev`: 実データで表示
- `npm run dev:sample`: 架空のサンプルで表示
- `npm run ci`: テスト、型チェック、ビルド
