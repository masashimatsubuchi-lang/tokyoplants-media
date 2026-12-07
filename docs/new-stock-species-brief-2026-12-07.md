# 2026-12-07 出品株の図鑑記事 共通ブリーフ（秘書）

オーナー依頼（2026-12-07「本日植物をいくつか出品したのでmediaでの紹介と連携したい」）。ショップに今日出品した株のうち、media に図鑑記事が無い3品種の species 記事を書く。記事が公開されると、記事内の「tokyoplants で販売中の{属}」ブロック（`src/lib/shopStock.ts`、在庫索引は毎日自動更新）に、その株が自動で並ぶ。**本文で特定の出品（items/…）にリンクしない**（1点ものなので売れたらリンクが死ぬ。販売中の株の表示は自動ブロックに任せる）。

| 記事 | スラッグ | 出品 | baseProducts |
|---|---|---|---|
| アンスリウム キング オブ スペード | species/anthurium-king-of-spades | items/168265304（¥8,000） | アンスリウム カテゴリ 6382097、SOIL、Daily Botanical Towel（KOS柄がある：モチーフ一致） |
| モンステラ ホワイトモンスター | species/monstera-white-monster | items/168265289（¥5,800） | モンステラ カテゴリ 6382102、SOIL、Daily Botanical Towel（モンステラ柄：モチーフ一致） |
| ユキノシタ 'トリカラー'（ストロベリーベゴニア） | species/saxifraga-stolonifera-tricolor | items/168265322（¥3,800） | All plants 6382090。SOILは配合思想が合うか判断して（合わなければ載せず amazonProducts で） |

## 守ること
- 書き方は species テンプレート（メモリの species-template.md）と記事執筆部の標準フローどおり。CharacterNote は shadee（水・光・環境）／kuro（土・根・成長・仕組み）だけで2〜4か所。視覚ブロック（key-facts／steps／cards／callout／illust）を積極的に。本文中の写真（figure）は使わない。
- **事実は一次情報で確かめる**（RHS、Missouri Botanical Garden、POWO、大学のExtension、Aroidpedia 等）。ショップの商品説明はAIの下書きなので根拠にしない。確かめられない来歴（交配親など）は「〜とされる」「諸説ある」にとどめるか書かない。体験・検証を装わない（「育ててみた」「当店で」は禁止）。
- 温度・湿度・光の数値は、同じ属の既存記事（genus-anthurium／anthurium-warocqueanum-care-guide／genus-monstera／monstera-deliciosa 等）と食い違わせない。室内湿度の目安は50%以上（50〜60%）。
- ユキノシタは日本在来の耐寒性多年草で、熱帯の観葉植物とは管理が違う（屋外越冬可など）。「ベゴニアの仲間ではない」ことを明記。'Tricolor' の耐寒性が原種より弱いとする情報があれば出典つきで。
- キング オブ スペードは research/anthurium-hybrid-names-guide（KOS＝品種名 'King of Spades' の略）と主張を揃え、本文リンクを1回。タオルのKOS柄（Daily Botanical Towel アンスリウム キング オブ スペード）は記事末の baseProducts に入れる。
- ホワイトモンスターは variegated-monstera-types-comparison・monstera-albo-variegata・monstera-thai-constellation と比較できる形に（見分け方）。斑の性質（キメラ斑か等）は出典で確かめられた範囲で。
- ヒーロー画像は**ショップの出品写真**（図鑑はEC自社写真を使う方針）：BASE API の各商品の images[0].url（`https://baseec-img-mng.akamaized.net/images/item/origin/….jpg?imformat=generic`）。秘書が下に記した URL を使い、curl で200を確認すること。
  - KOS: https://baseec-img-mng.akamaized.net/images/item/origin/aff7f4ee4dba82526936728f5312c97f.jpg?imformat=generic
  - White Monster: https://baseec-img-mng.akamaized.net/images/item/origin/de556548d9cf0b9fcf307c256e45847e.jpg?imformat=generic
  - Saxifraga: https://baseec-img-mng.akamaized.net/images/item/origin/9e380c50341eb6529fa2a1cbfa8c19ac.jpg?imformat=generic
- Amazon商品は選定基準（★3.2以上・レビュー10件以上・Prime・在庫あり）を確認し note に確認日、`image` も入れる。既存記事で確認済みの ASIN を優先。
- タイトルは検索語（品種名）を先頭に32文字前後、説明文73〜90文字。`date`／`updated` は "2026-12-07"、author は "tokyoplants 編集部"、category は species。relatedSlugs に属の解説記事・近縁の図鑑記事を。
- `git status --short` で M のファイルは別チームの作業中なので触らない。既存記事への追記はしない（秘書が行う）。gitのコミットはしない。
- 仕上げに `node scripts/check-markdown-bold.mjs`、`node scripts/check-internal-links.mjs`。
- 報告（日本語）：タイトル・説明文・見出し構成、出典URL、Amazon商品の確認結果、確かめられず書かなかったこと。
