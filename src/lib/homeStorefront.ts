/**
 * トップページ（商品発見型）のデータ。
 *
 * - 自社商品の文言は、ECの商品ページの言葉からの抜粋を基本にしている（2026-10-28 取得）
 * - カードの文字はApple Storeの商品カードにならい「種類・名前・一言・価格」の4つだけ
 * - 外部商品はトップでは人気ランキングだけを出す（編集部おすすめは /items）
 */

import homeRanking from "@/data/home-ranking.json";
import { TOWEL_PATTERNS } from "@/lib/towelPatterns";

const EC = "https://www.tokyoplants.com";

/** ECリンクに付ける計測パラメータ。utm_content は ClickTracker の ec_click の placement になる */
export function ecUrl(path: string, placement: string): string {
  const u = new URL(path, EC);
  u.searchParams.set("utm_source", "media");
  u.searchParams.set("utm_medium", "home");
  u.searchParams.set("utm_campaign", "storefront");
  u.searchParams.set("utm_content", placement);
  return u.toString();
}

export interface ProductVariant {
  name: string;
  image: string;
  /** 色の丸に塗る色（CSSのbackground）。2色の柄は斜めに塗り分ける */
  color?: string;
  alt: string;
  /** 容量ごとに価格が違う場合の価格 */
  price?: string;
  /** 別の商品ページに分かれている場合のリンク先（SISHICRAFTの鉢植え／キーホルダー） */
  href?: string;
}

export interface OwnProduct {
  id: string;
  /** 商品の種類（小さな見出し）。SOILはここで「tokyoplantsプレミアム培養土」を併記する */
  kind: string;
  name: string;
  /** ECの商品ページから抜粋した一言 */
  catchCopy: string;
  price: string;
  image: string;
  alt: string;
  /** 柄違い・容量違い。先頭が代表。画像ファイルが無いものはページ側で表示しない */
  variants?: ProductVariant[];
  /** color: 色の丸をタップして写真を切り替える ／ size: 容量・種類の切り替えボタン */
  variantStyle?: "color" | "size";
  /** 白背景の切り抜きではなく、背景ごと撮った写真のとき true。枠いっぱいに角丸で見せる
   *  （手持ち写真の自動切り抜きは品質不足と判断しているため、切り抜かずに使う） */
  photo?: boolean;
  /** 商品名の上に出す小さな札（例: GIFT。クリスマスの時期は CHRISTMAS GIFT） */
  badge?: string;
  /** 季節の配色。christmas＝深い赤と金（2026-12-07 ギフトセット）。使うのはクリスマスまで。2026-12-31 に外した */
  theme?: "christmas";
  href: string;
}



export const OWN_COLLECTION: OwnProduct[] = [
  // ギフトセット（2026-12-03 発売）。棚の先頭。2点・3点は別の商品ページなので切り替えでリンク先も変わる。
  // 価格は BASE（2026-12-03）。変えたら ownProducts.ts・ShopBanner・/items・llms.txt も直す
  {
    id: "gift",
    badge: "GIFT",
    kind: "モンステラ好きに贈る・ギフトバッグ付き",
    name: "Gift Set",
    // 一言は出さない（2026-12-07 オーナー「この文はいらない。クリスマス限定感が伝わればOK」）
    catchCopy: "",
    price: "¥3,800",
    image: "/images/products/gift/set2.jpg",
    alt: "ギフト2点セット：モンステラ柄のタオルと靴下、ギフトバッグ",
    photo: true,
    variantStyle: "size",
    variants: [
      { name: "2点セット", price: "¥3,800", image: "/images/products/gift/set2.jpg", alt: "ギフト2点セット：モンステラ柄のタオルと靴下、ギフトバッグ", href: ecUrl("/items/167758568", "collection-gift-2") },
      { name: "3点セット", price: "¥11,000", image: "/images/products/gift/set3.jpg", alt: "ギフト3点セット：斑入りモンステラのレザーキーホルダー、タオル、靴下、ギフトバッグ", href: ecUrl("/items/167755630", "collection-gift-3") },
    ],
    href: ecUrl("/items/167758568", "collection-gift-2"),
  },
  {
    id: "soil",
    kind: "tokyoplantsプレミアム培養土",
    name: "I'm original SOIL",
    catchCopy: "特別な植物には、特別な土を。",
    // 写真はオーナー指定どおり2Lを主役にし、10Lに切り替えられる
    price: "¥1,200",
    image: "/images/home/soil-2l.jpg",
    alt: "I'm original SOIL 2Lのパッケージ",
    variantStyle: "size",
    variants: [
      { name: "2L", price: "¥1,200", image: "/images/home/soil-2l.jpg", alt: "I'm original SOIL 2Lのパッケージ" },
      { name: "10L", price: "¥4,800", image: "/images/home/soil-10l.jpg", alt: "I'm original SOIL 10Lのパッケージ" },
    ],
    href: ecUrl("/items/99620939", "collection-soil"),
  },
  {
    id: "hydro",
    kind: "溶岩石×ゼオライトの無機培地",
    name: "HYDRO MINERAL",
    catchCopy: "土を使わない、新しい植物の育て方。",
    price: "¥1,480",
    image: "/images/home/hydro-mineral.jpg",
    alt: "HYDRO MINERAL 2Lのパッケージ",
    href: ecUrl("/items/142692278", "collection-hydro"),
  },
  {
    id: "towel",
    kind: "希少植物のリーフタオル・全8種",
    name: "Daily Botanical Towel",
    catchCopy: "キッチンや洗面所に、植物がある。",
    price: "¥2,000",
    image: "/images/home/towel-monstera-variegata.jpg",
    alt: "Daily Botanical Towel モンステラ・デリシオーサ 斑入り",
    variantStyle: "color",
    variants: TOWEL_PATTERNS.map(({ name, file, color }) => ({
      name,
      image: `/images/home/towel-${file}.jpg`,
      color,
      alt: `Daily Botanical Towel ${name.replace("｜", " ")}`,
    })),
    href: ecUrl("/items/135803882", "collection-towel"),
  },
  {
    id: "socks",
    kind: "モンステラの靴下・ユニセックス",
    name: "Daily Botanical Socks",
    catchCopy: "ちょっとだけ気分が上がる靴下。",
    price: "¥2,000",
    image: "/images/home/socks.jpg",
    alt: "Daily Botanical Socks｜MONSTERA MONDAY 深いグリーンの地にモンステラの葉を編み込んだ靴下",
    href: ecUrl("/items/164953353", "collection-socks"),
  },
  {
    id: "sishicraft",
    kind: "SISHICRAFT × tokyoplants",
    name: "Leather Botanical",
    catchCopy: "台湾で出会った、ひとつの作品。",
    price: "¥19,800",
    image: "/images/home/sishicraft-monstera.jpg",
    alt: "SISHICRAFT 斑入りモンステラのレザー作品",
    href: ecUrl("/items/143263775", "collection-sishicraft"),
    // 鉢植えとキーホルダーは別の商品ページ。切り替えるとリンク先も変わる。
    // 色の丸は商品写真の葉の緑と斑の色（鉢植え＝緑／白、キーホルダー＝緑／黄色）を斜めに塗り分ける
    variantStyle: "color",
    variants: [
      {
        name: "鉢植え（緑／白）",
        color: "linear-gradient(135deg, #1f5c34 50%, #f0f2ea 50%)",
        price: "¥19,800",
        image: "/images/home/sishicraft-monstera.jpg",
        alt: "SISHICRAFT 斑入りモンステラのレザー作品",
        href: ecUrl("/items/143263775", "collection-sishicraft"),
      },
      {
        name: "キーホルダー（緑／黄色）",
        color: "linear-gradient(135deg, #1f6a2e 50%, #efe48e 50%)",
        price: "¥8,000",
        image: "/images/home/sishicraft-keyholder.jpg",
        alt: "SISHICRAFT 斑入りモンステラのレザーキーホルダー",
        href: ecUrl("/items/146918176", "collection-sishicraft-keyholder"),
      },
    ],
  },
];

/* ---------- 新入荷のバナー（2026-11-27 Hachiman-kasei Sen） ---------- */

/**
 * true: トップの先頭に新入荷のバナー（FeatureBanner.tsx）を出す。
 * false: バナーを消し、Sen を「オリジナル」の棚の先頭にカードで出す。
 * オーナー方針（2026-11-27）：バナーのクリックが乏しければ棚に戻す。判断は ec_click の placement
 * banner-sen / banner-sen-photo と、棚のカード（collection-*）の1枚あたりのクリック数を比べる。
 */
// 2026-12-07 false に（オーナー「Sen を前に出しすぎ」）。バナー後10日で、下の「オリジナル」の棚からのクリックが16→1回、
// 人気ランキングが15→1回に減り、バナー自体は3回だった（バナー前28日との比較）
export const SHOW_SEN_BANNER = false;

/** 「オリジナル」の棚の並び（2026-12-07 オーナー承認）。クリスマス前はギフトセットが先頭、売り切れの間の HYDRO は StoreHome で外す */
export const COLLECTION_ORDER = ["gift", "soil", "towel", "socks", "sishicraft", "sen", "hydro"];

/** 棚に戻すときの Sen のカード。価格は BASE（2026-11-27）。S・M は別の商品ページなので切り替えでリンク先も変わる */
export const SEN_COLLECTION_CARD: OwnProduct = {
  id: "sen",
  kind: "Hachiman-kaseiのスリット鉢・受け皿つき",
  name: "Sen ローリーポット",
  catchCopy: "光と風が通う、まるい鉢。",
  price: "¥2,600",
  image: "/images/home/sen/cutout-s-bk.png",
  alt: "Sen ローリーポット 丸 S ブラック",
  // 2026-12-07 オーナー指示で切り抜き（メーカー単品写真を Vision で切り抜き、S:M＝直径148:197の実寸比で同じ枠に置いた）
  variantStyle: "size",
  variants: [
    { name: "S", price: "¥2,600", image: "/images/home/sen/cutout-s-bk.png", alt: "Sen ローリーポット 丸 S ブラック", href: ecUrl("/items/166998845", "collection-sen-s") },
    { name: "M", price: "¥3,800", image: "/images/home/sen/cutout-m-gy.png", alt: "Sen ローリーポット 丸 M グレー", href: ecUrl("/items/166998875", "collection-sen-m") },
  ],
  href: ecUrl("/items/166998845", "collection-sen-s"),
};

/* ---------- 人気ランキング（Amazon） ---------- */

/**
 * よく読まれている記事で紹介している商品のランキング（2026-10-28 オーナーと決定）。
 * 「その商品を amazonProducts に載せている記事の、直近28日の閲覧数（GA4）の合計」で並べる。
 * データは scripts/update-popular.mjs が src/data/home-ranking.json に書き出す（月1回を目安に実行）。
 * 載せる商品・除外する商品とその理由もスクリプト側にまとめてある。
 * 価格は頻繁に変わるので持たない（2026-10-28 オーナー判断）。
 */
export interface RankingItem {
  asin: string;
  title: string;
  image: string;
  /** 並び順の根拠：この商品を紹介している記事の閲覧数の合計（表示はしない） */
  views: number;
}

export const RANKING_LIMIT = 15;

export const READER_RANKING: RankingItem[] = homeRanking.items;
