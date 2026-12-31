import { AmazonSaleNotice } from "@/components/AmazonSale";
import { Metadata } from "next";
import Link from "@/components/Link";
import {
  RECOMMENDED_OWN_ITEMS,
  RECOMMENDED_SECTIONS,
  RecommendedItem,
} from "@/lib/recommendedItems";
import { resolveRelatedPosts } from "@/lib/posts";
import { amazonPrice } from "@/lib/amazonDisplay";
import { FaqItem } from "@/lib/faq";
import FaqJsonLd from "@/components/FaqJsonLd";
import shopIndex from "@/data/shop-search-products.json";

// 在庫は毎日の在庫索引（scripts の shop-search、毎朝更新）から読む。売り切れの商品は「売り切れ」と出し、構造化データも OutOfStock にする
const SOLD_OUT_IDS = new Set(
  (shopIndex.products as { id: number; available: boolean }[]).filter((p) => !p.available).map((p) => String(p.id)),
);
function isSoldOut(url?: string): boolean {
  const id = url?.match(/\/items\/(\d+)/)?.[1];
  return !!id && SOLD_OUT_IDS.has(id);
}

const PAGE_TITLE = "tokyoplantsのおすすめアイテム｜記事で紹介した道具まとめ";
const PAGE_DESCRIPTION =
  "tokyoplants MEDIAの記事で紹介している観葉植物の道具を、植え替える・育てる・環境を測る・害虫対策・置き場所を整えるの用途別にまとめました。tokyoplants公式商品とAmazonアソシエイト商品を掲載しています。";

export const metadata: Metadata = {
  title: PAGE_TITLE,
  description: PAGE_DESCRIPTION,
  alternates: { canonical: "/items" },
  openGraph: {
    type: "website",
    url: "/items",
    title: PAGE_TITLE,
    description: PAGE_DESCRIPTION,
  },
};

const ASSOCIATE_TAG = process.env.AMAZON_ASSOCIATE_TAG || "tokyoplants0f-22";

// 自社商品の構造化データ（AI検索・検索エンジンが商品として読めるように）。事実は BASE の商品説明（2026-11-04 時点）
// 価格を変えたら public/llms.txt と recommendedItems.ts も直す
const SITE = "https://media.tokyoplants.com";
const OWN_PRODUCTS: { name: string; url: string; image: string; description: string; low: number; high?: number; availability?: string; brand?: string }[] = [
  {
    name: "I'm original SOIL（tokyoplantsプレミアム培養土）",
    url: "https://www.tokyoplants.com/items/99620939",
    image: "/images/products/im-original-soil-main.jpg",
    description:
      "観葉植物用の培養土。天然ヤシの繊維30%・日向石20%・蘭の発酵樹皮20%・ミミズ堆肥10%・ピートモス10%・パーライト10%。粗めの粒で通気性と水はけがよく、アンスリウム・モンステラなどサトイモ科の熱帯植物向け。2L・10L。",
    low: 1200,
    high: 4800,
  },
  {
    name: "HYDRO MINERAL 2L",
    url: "https://www.tokyoplants.com/items/142692278",
    image: "/images/products/hydro-mineral-main.jpg",
    description:
      "土を使わない無機用土。富士山の溶岩石75%・島根県産ゼオライト25%に緩効性肥料0.5%配合で、約8〜9ヶ月は水だけで育てられる。ハイドロカルチャー・底面給水鉢向け。",
    low: 1480,
  },
  {
    name: "Daily Botanical Towel",
    url: "https://www.tokyoplants.com/items/135803882",
    image: "/images/products/botanical-towel-door.jpg",
    description:
      "モンステラ・アンスリウム・アロカシアの葉の形をしたマイクロファイバーのタオル（約30×20cm、全8種）。植物好きへのギフトに。",
    low: 2000,
  },
  {
    name: "Daily Botanical Socks（MONSTERA MONDAY）",
    url: "https://www.tokyoplants.com/items/164953353",
    image: "/images/products/botanical-socks-main.jpg",
    description:
      "モンステラの葉を編み込んだグリーンのソックス。ユニセックス2サイズ（S/M 22〜25cm、M/L 25〜28cm）、コーマコットン使用、紙製パッケージ入り。",
    low: 2000,
  },
  {
    name: "Leather Botanical Collection（SISHICRAFT × tokyoplants）",
    url: "https://www.tokyoplants.com/categories/7318231",
    image: "/images/products/leather-botanical-monstera-pot.jpg",
    description:
      "台湾のレザーアーティストSISHICRAFTによる、植物タンニン鞣しレザーの「革の植物」。斑入りモンステラ（3枚葉・高さ約15cm）と、気根まで革で表現したタイコンステレーション。予約販売。",
    low: 19800,
    high: 29800,
    availability: "PreOrder",
  },
  {
    name: "モンステラ好きに贈るギフト 2点セット（タオル・靴下）",
    url: "https://www.tokyoplants.com/items/167758568",
    image: "/images/products/gift/set2.jpg",
    description: "Daily Botanical Towel のモンステラ柄（斑入り／緑）と、モンステラ柄の靴下 MONSTERA MONDAY（S/M・M/L）をギフトバッグに包んだセット。単品合計より500円お得。ゆうパケット送料500円。",
    low: 3800,
  },
  {
    name: "モンステラ好きに贈るギフト 3点セット（キーホルダー・タオル・靴下）",
    url: "https://www.tokyoplants.com/items/167755630",
    image: "/images/products/gift/set3.jpg",
    description: "SISHICRAFT の斑入りモンステラのレザーキーホルダーに、モンステラ柄のタオルと靴下を添えたギフトセット。赤い不織布にゴールドのリボンのギフトバッグ付き、送料無料。単品合計より1,300円お得。数量限定。",
    low: 11000,
  },
  {
    name: "MOCHI POT（モチポット）3号",
    url: "https://www.tokyoplants.com/items/140571906",
    image: "/images/products/mochi-pot-main.jpg",
    description: "3Dプリントでつくる観葉植物の鉢（PETG）。内側にメッシュ構造、高さのある受け皿つき。OLIVE／GRAY。",
    low: 1500,
  },
  {
    name: "Sen ローリーポット 丸（鉢と受け皿のセット）",
    url: "https://www.tokyoplants.com/categories/7903585",
    image: "/images/products/sen/pot-s-bk.jpg",
    description:
      "Hachiman-kasei（八幡化成）の植木鉢と同色の受け皿のセット。S（直径14.8cm・1.2L）¥2,600／M（直径19.7cm・2.9L）¥3,800、ブラック／グレー。側面と底にスリット、セルロースファイバー複合樹脂。iF DESIGN AWARD 2026・Red Dot Design Award 2026 受賞。室内向け。",
    low: 2600,
    high: 3800,
    brand: "Hachiman-kasei",
  },
];

const ITEMS_FAQ: FaqItem[] = [
  {
    question: "観葉植物の土は、I'm original SOIL と HYDRO MINERAL のどちらを選べばいいですか？",
    answer:
      "ふつうの鉢でアンスリウム・モンステラなどを育てるなら I'm original SOIL（有機質と軽石をブレンドした培養土）、ハイドロカルチャーや底面給水鉢で育てたい・虫を避けたいなら HYDRO MINERAL（溶岩石とゼオライトの無機用土、肥料入り）が向いています。" +
      (isSoldOut("https://www.tokyoplants.com/items/142692278") ? "HYDRO MINERAL は現在売り切れで、商品ページから再入荷通知を受け取れます。" : ""),
  },
  {
    question: "I'm original SOIL のサイズと価格は？",
    answer: "2L が1,200円、10L が4,800円（いずれも税込）です。10L は2L×5袋分が4袋分の価格です。",
  },
  {
    question: "観葉植物が好きな人へのプレゼントには何がいいですか？",
    answer:
      "モンステラ柄のタオルと靴下をギフトバッグに包んだ「ギフト2点セット」（3,800円）と、SISHICRAFTのレザーキーホルダーを加えた「3点セット」（11,000円・送料無料）があります。単品では、葉の形をしたタオル「Daily Botanical Towel」（2,000円〜、3枚・6枚・全8種のセットあり）、モンステラ柄のソックス「Daily Botanical Socks」（2,000円）、革で作られた植物「Leather Botanical Collection」（19,800円〜）があります。ギフトバッグ（1袋300円）でお包みできます。",
  },
  {
    question: "tokyoplants で鉢は買えますか？",
    answer:
      "オリジナルの3Dプリント鉢「MOCHI POT」（3号・1,500円）と、Hachiman-kasei（八幡化成）の「Sen ローリーポット 丸」（鉢と同色の受け皿のセット、S 2,600円・M 3,800円）を扱っています。Sen には専用のスタンド（S用）と吊り鉢用のロープ（各1,000円）もあります。",
  },
  {
    question: "どこで買えますか？",
    answer: "tokyoplants オンラインストア（https://www.tokyoplants.com）で購入できます。",
  },
];

function availabilityOf(p: { url: string; availability?: string }): string {
  if (isSoldOut(p.url)) return "OutOfStock";
  return p.availability ?? "InStock";
}

const itemsJsonLd = {
  "@context": "https://schema.org",
  "@type": "ItemList",
  name: "tokyoplantsのアイテム",
  itemListElement: OWN_PRODUCTS.map((p, i) => ({
    "@type": "ListItem",
    position: i + 1,
    item: {
      "@type": "Product",
      name: p.name,
      url: p.url,
      image: SITE + p.image,
      description: p.description,
      brand: { "@type": "Brand", name: p.brand ?? "tokyoplants" },
      offers: p.high
        ? { "@type": "AggregateOffer", priceCurrency: "JPY", lowPrice: p.low, highPrice: p.high, availability: `https://schema.org/${availabilityOf(p)}`, url: p.url }
        : { "@type": "Offer", priceCurrency: "JPY", price: p.low, availability: `https://schema.org/${availabilityOf(p)}`, url: p.url },
    },
  })),
};

function getAmazonImageUrl(asin: string): string {
  return `https://m.media-amazon.com/images/P/${asin}.01._SL160_.jpg`;
}

function getAmazonUrl(asin: string): string {
  return `https://www.amazon.co.jp/dp/${asin}?tag=${ASSOCIATE_TAG}`;
}

function getTokyoplantsUrl(url: string): string {
  const u = new URL(url);
  u.searchParams.set("utm_source", "media");
  u.searchParams.set("utm_medium", "items-page");
  u.searchParams.set("utm_campaign", "recommended-items");
  return u.toString();
}

function firstRelatedTitle(slugs: string[]): { title: string; href: string } | null {
  const [post] = resolveRelatedPosts(slugs);
  if (!post) return null;
  return { title: post.title, href: `/${post.category}/${post.slug}` };
}

function ItemCard({ item }: { item: RecommendedItem }) {
  const isOwn = item.source === "tokyoplants";
  const price = isOwn ? item.price : amazonPrice(item.price);
  const href = isOwn ? getTokyoplantsUrl(item.url!) : getAmazonUrl(item.asin!);
  const imageUrl = item.image ?? (isOwn ? undefined : getAmazonImageUrl(item.asin!));
  const related = firstRelatedTitle(item.relatedSlugs);
  const soldOut = isOwn && isSoldOut(item.url);

  return (
    <div
      className={`flex w-72 shrink-0 snap-start flex-col overflow-hidden rounded-2xl border ${
        isOwn ? "border-emerald-200 bg-white" : "border-amber-200 bg-white"
      }`}
    >
      <div className={`relative h-44 w-full ${isOwn ? "bg-emerald-50" : "bg-amber-50"}`}>
        {imageUrl ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={imageUrl}
            alt={item.title}
            className={`h-full w-full ${isOwn ? "object-cover" : "object-contain p-4"}`}
            loading="lazy"
          />
        ) : (
          <div className="flex h-full w-full items-center justify-center text-3xl">🌿</div>
        )}
        <span
          className={`absolute left-3 top-3 rounded-full px-2 py-0.5 text-[10px] font-bold text-white ${
            isOwn ? "bg-emerald-600" : "bg-amber-500"
          }`}
        >
          {item.badge ?? (isOwn ? "tokyoplants公式" : "Amazon")}
        </span>
        {soldOut && (
          <span className="absolute right-3 top-3 rounded-full bg-zinc-700 px-2 py-0.5 text-[10px] font-bold text-white">売り切れ</span>
        )}
      </div>

      <div className="flex flex-1 flex-col p-4">
        <p className="text-[15px] font-bold leading-snug text-gray-900">{item.title}</p>
        {/* Amazon商品の価格は表示しない（SHOW_AMAZON_PRICES）。自社商品は出す */}
        {price && <p className="mt-0.5 text-sm font-bold text-gray-700">{price}{soldOut && <span className="ml-2 text-xs font-semibold text-zinc-500">現在売り切れ</span>}</p>}
        <p className="mt-2 text-[13px] leading-relaxed text-gray-600">{item.reason}</p>

        {related && (
          <Link
            href={related.href}
            className="mt-2 text-xs text-teal-700 hover:text-teal-900 hover:underline"
          >
            {related.title} →
          </Link>
        )}

        <a
          href={href}
          target="_blank"
          rel={isOwn ? "noopener noreferrer" : "sponsored noopener noreferrer"}
          className={`mt-auto pt-4 inline-flex items-center justify-center rounded-full px-4 py-2 text-xs font-bold text-white transition-colors ${
            isOwn ? "bg-emerald-700 hover:bg-emerald-800" : "bg-amber-600 hover:bg-amber-700"
          }`}
        >
          {isOwn ? "tokyoplantsで見る →" : "Amazonで見る →"}
        </a>
      </div>
    </div>
  );
}

export default function RecommendedItemsPage() {
  return (
    <div className="mx-auto max-w-6xl px-4 py-12 md:py-16">
      <nav className="mb-6 text-[13px] text-zinc-400">
        <Link href="/" className="hover:text-zinc-900 transition-colors">トップ</Link>
        <span className="mx-2">/</span>
        <span className="text-zinc-600">おすすめアイテム</span>
      </nav>

      <p className="text-[11px] font-semibold uppercase tracking-[0.15em] text-teal-700">Recommended Items</p>
      <h1 className="mt-2 text-2xl md:text-4xl font-extrabold tracking-tight text-zinc-900 leading-tight">
        tokyoplantsのおすすめアイテム
      </h1>
      <p className="mt-4 max-w-2xl text-[15px] leading-relaxed text-zinc-600">
        記事の中で紹介している道具から、選定基準を満たすものを集めました。植え替える・育てる・環境を整えるなど、用途別にまとめています。気になったら紹介記事もあわせてチェックしてみてください。
      </p>
      <div className="mt-6 max-w-2xl">
        <AmazonSaleNotice />
      </div>

      {/* tokyoplants公式アイテム */}
      <section className="mt-10">
        <h2 className="text-xl font-extrabold tracking-tight text-gray-900">tokyoplantsのアイテム</h2>
        <p className="mt-1 text-[13px] text-gray-500">tokyoplantsのオリジナル商品と、tokyoplantsで販売しているセレクト商品</p>
        <div className="mt-5 -mx-4 flex snap-x snap-mandatory gap-4 overflow-x-auto px-4 pb-2">
          {RECOMMENDED_OWN_ITEMS.map((item) => (
            <ItemCard key={item.title} item={item} />
          ))}
        </div>
      </section>

      {/* 用途別セクション */}
      {RECOMMENDED_SECTIONS.map((section) => (
        <section key={section.id} id={section.id} className="mt-14 scroll-mt-24">
          <h2 className="text-xl font-extrabold tracking-tight text-gray-900">{section.title}</h2>
          <p className="mt-1 text-[13px] text-gray-500">{section.description}</p>
          <div className="mt-5 -mx-4 flex snap-x snap-mandatory gap-4 overflow-x-auto px-4 pb-2">
            {section.items.map((item) => (
              <ItemCard key={item.title} item={item} />
            ))}
          </div>
        </section>
      ))}

      <section className="mt-16">
        <h2 className="text-xl font-extrabold tracking-tight text-gray-900">よくある質問</h2>
        <div className="mt-4 divide-y divide-gray-100 rounded-2xl border border-gray-100 bg-white">
          {ITEMS_FAQ.map((f) => (
            <details key={f.question} className="group p-5">
              <summary className="cursor-pointer list-none text-[15px] font-bold text-gray-900">{f.question}</summary>
              <p className="mt-2 text-[14px] leading-relaxed text-gray-600">{f.answer}</p>
            </details>
          ))}
        </div>
      </section>

      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(itemsJsonLd) }} />
      <FaqJsonLd faqs={ITEMS_FAQ} />

      <div className="mt-16 rounded-xl border border-gray-100 bg-gray-50/60 p-5 text-xs leading-relaxed text-gray-500">
        掲載商品は、tokyoplants MEDIAの商品選定基準（評価★3.2以上・レビュー10件以上・在庫あり等）を満たすものの中から編集部が選んでいます。最終更新日: 2026-11-27
        <br />
        ※本ページにはAmazonアソシエイトリンクを含みます。
      </div>
    </div>
  );
}
