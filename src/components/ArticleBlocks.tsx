import type { ParsedBlock } from "@/lib/articleBlocks";
import type { AmazonProduct, BaseProduct } from "@/lib/posts";
import { OWN_PRODUCTS, findOwnInBaseProducts, ownProductUrl } from "@/lib/ownProducts";
import { amazonIsPrime, amazonPrice, amazonShortNote } from "@/lib/amazonDisplay";
import { HYDRO_SOLD_OUT } from "@/lib/hydroStock";
import PrimeBadge from "@/components/PrimeBadge";
import ShopCompare from "@/components/ShopCompare";
import ShopStockBlock from "@/components/ShopStockBlock";
import { getAnyShopStock } from "@/lib/shopStock";
import Illustration from "@/components/Illustration";
import { AmazonSaleNotice } from "@/components/AmazonSale";

/**
 * 記事本文に埋め込む視覚ブロック群（2026-09-22導入）。
 * Markdown側のマーカー記法は src/lib/articleBlocks.ts を参照。
 * すべて `not-prose` で prose のスタイルから切り離し、インラインstyleを使わない
 * （globals.css の `.prose div[style]` ルールに巻き込まれないため）。
 */

function BlockTitle({ eyebrow, title }: { eyebrow: string; title: string }) {
  if (!title) return null;
  return (
    <div className="mb-3 flex flex-wrap items-baseline gap-x-2 gap-y-0.5">
      <span className="shrink-0 whitespace-nowrap text-[10px] font-bold uppercase tracking-[0.2em] text-emerald-600">{eyebrow}</span>
      <span className="min-w-0 text-[15px] font-bold text-zinc-800">{title}</span>
    </div>
  );
}

/* ---------- key-facts: 記事冒頭の「30秒でわかる」要約 ----------
   2026-11-22 オーナー指摘「黒いデザインが馴染んでいない」で、黒地から
   ほかの視覚ブロック（stats・callout）と同じ淡いミント系に変更。 */
function KeyFacts({ block }: { block: Extract<ParsedBlock, { kind: "key-facts" }> }) {
  return (
    <section className="not-prose my-8 rounded-2xl border border-emerald-100 bg-emerald-50/50 px-4 py-4 sm:px-6 sm:py-5">
      <BlockTitle eyebrow="At a glance" title={block.title || "この記事の要点"} />
      <dl className="divide-y divide-emerald-100/80 sm:grid sm:grid-cols-2 sm:gap-x-8 sm:divide-y-0">
        {block.items.map((it, i) => {
          // 短いラベルは横並び、長いラベルは値の上に積む。
          // 固定幅(5.5em)の列に長い語を入れると2〜3文字ずつ折り返されて読めなくなる
          // （2026-09-27 オーナー指摘。モバイルで顕著だった）。
          const stacked = it.label.length > 6;
          return (
            <div
              key={i}
              className={`py-2.5 sm:border-t sm:border-emerald-100/80 ${stacked ? "flex flex-col gap-0.5" : "flex gap-3"}`}
            >
              <dt
                className={
                  stacked
                    ? "text-[12px] font-bold leading-snug text-emerald-700"
                    : "w-[5.5em] shrink-0 text-[12.5px] font-bold leading-6 text-emerald-700"
                }
              >
                {it.label}
              </dt>
              <dd
                className="text-[14.5px] leading-[1.7] text-zinc-800 [&_strong]:font-bold [&_strong]:text-zinc-900 [&_strong]:[background:linear-gradient(transparent_62%,#a7f3d0_62%)] [&_a]:text-teal-700 [&_a]:underline"
                dangerouslySetInnerHTML={{ __html: it.valueHtml }}
              />
            </div>
          );
        })}
      </dl>
    </section>
  );
}

/* ---------- stats: 大きな数字タイル ---------- */
function Stats({ block }: { block: Extract<ParsedBlock, { kind: "stats" }> }) {
  const n = block.items.length;
  const cols = n >= 4 ? "grid-cols-2 sm:grid-cols-4" : n === 3 ? "grid-cols-3" : "grid-cols-2";
  return (
    <section className="not-prose my-8">
      <BlockTitle eyebrow="Numbers" title={block.title} />
      <div className={`grid ${cols} gap-2 sm:gap-3`}>
        {block.items.map((it, i) => (
          <div key={i} className="rounded-xl border border-emerald-100 bg-emerald-50/60 px-3 py-4 text-center">
            <div className="text-[26px] font-extrabold leading-none tracking-tight text-emerald-700 sm:text-[30px]">
              {it.value}
            </div>
            <div className="mt-2 text-[12px] font-bold leading-tight text-zinc-800">{it.label}</div>
            {it.note && <div className="mt-1 text-[11px] leading-snug text-zinc-500">{it.note}</div>}
          </div>
        ))}
      </div>
    </section>
  );
}

/* ---------- steps: 番号つき手順カード ---------- */
function Steps({ block }: { block: Extract<ParsedBlock, { kind: "steps" }> }) {
  return (
    <section className="not-prose my-8">
      <BlockTitle eyebrow="Steps" title={block.title} />
      {/* 番号バッジは絶対配置にせず、flexの独立した列にする。
          以前は負のleftとring-4で本文に3pxほど食い込み、狭い画面で
          見出しの1文字目に重なっていた（2026-09-26 オーナー指摘）。 */}
      <ol className="not-prose">
        {block.items.map((it, i) => (
          <li key={i} className="flex gap-3">
            <div className="flex w-8 shrink-0 flex-col items-center">
              <span className="flex h-8 w-8 items-center justify-center rounded-full bg-emerald-600 text-[13px] font-extrabold leading-none text-white">
                {i + 1}
              </span>
              {i < block.items.length - 1 && <span className="w-0.5 flex-1 bg-emerald-200" />}
            </div>
            <div className="min-w-0 flex-1 pb-6">
              {it.title && <div className="pt-1 text-[15px] font-bold leading-6 text-zinc-900">{it.title}</div>}
              <div
                className="mt-1 text-[14px] leading-[1.75] text-zinc-600 [&>p]:m-0 [&>p+p]:mt-2 [&_strong]:font-bold [&_strong]:text-zinc-800 [&_a]:text-teal-700 [&_a]:underline"
                dangerouslySetInnerHTML={{ __html: it.bodyHtml }}
              />
            </div>
          </li>
        ))}
      </ol>
    </section>
  );
}

/* ---------- callout: 注意・コツ・補足 ---------- */
const CALLOUT_STYLE = {
  warning: { box: "border-rose-200 bg-rose-50", eyebrow: "text-rose-600", label: "注意", icon: "!" },
  tip: { box: "border-amber-200 bg-amber-50", eyebrow: "text-amber-700", label: "コツ", icon: "★" },
  info: { box: "border-sky-200 bg-sky-50", eyebrow: "text-sky-700", label: "補足", icon: "i" },
} as const;

function Callout({ block }: { block: Extract<ParsedBlock, { kind: "callout" }> }) {
  const s = CALLOUT_STYLE[block.variant];
  return (
    <aside className={`not-prose my-6 rounded-xl border ${s.box} px-4 py-3.5 sm:px-5`}>
      <div className="mb-1.5 flex flex-wrap items-center gap-x-2 gap-y-1">
        <span
          className={`flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-white text-[11px] font-black ${s.eyebrow} ring-1 ring-current`}
        >
          {s.icon}
        </span>
        <span className={`shrink-0 whitespace-nowrap text-[11px] font-bold uppercase tracking-[0.15em] ${s.eyebrow}`}>
          {s.label}
        </span>
        {block.title && <span className="min-w-0 text-[14px] font-bold text-zinc-800">{block.title}</span>}
      </div>
      <div
        className="text-[14px] leading-[1.8] text-zinc-700 [&>p]:m-0 [&>p+p]:mt-2 [&_strong]:font-bold [&_strong]:text-zinc-900 [&_a]:text-teal-700 [&_a]:underline [&_ul]:mt-1 [&_ul]:list-disc [&_ul]:pl-5"
        dangerouslySetInnerHTML={{ __html: block.bodyHtml }}
      />
    </aside>
  );
}

/* ---------- cards: 品種・商品・症状などの横並びカード ---------- */
function Cards({ block }: { block: Extract<ParsedBlock, { kind: "cards" }> }) {
  const cols = block.cols === 2 ? "sm:grid-cols-2" : "sm:grid-cols-2 lg:grid-cols-3";
  return (
    <section className="not-prose my-8">
      <BlockTitle eyebrow="Compare" title={block.title} />
      <div className={`grid grid-cols-1 gap-3 ${cols}`}>
        {block.items.map((it, i) => (
          <article key={i} className="flex flex-col rounded-2xl border border-zinc-200 bg-white p-4 shadow-[0_1px_2px_rgba(0,0,0,0.04)]">
            <h4 className="mb-2 border-b border-emerald-100 pb-2 text-[15px] font-bold leading-snug text-zinc-900">
              {it.title}
            </h4>
            <div
              className="text-[13.5px] leading-[1.75] text-zinc-600 [&>p]:m-0 [&>p+p]:mt-2 [&_strong]:font-bold [&_strong]:text-emerald-700 [&_ul]:mt-1.5 [&_ul]:space-y-1 [&_li]:relative [&_li]:pl-4 [&_li]:before:absolute [&_li]:before:left-0 [&_li]:before:top-[0.55em] [&_li]:before:h-1.5 [&_li]:before:w-1.5 [&_li]:before:rounded-full [&_li]:before:bg-emerald-400 [&_a]:text-teal-700 [&_a]:underline"
              dangerouslySetInnerHTML={{ __html: it.bodyHtml }}
            />
          </article>
        ))}
      </div>
    </section>
  );
}

/* ---------- calendar: 12ヶ月ヒートストリップ ---------- */
const CAL_LEVEL: Record<string, { cls: string; title: string }> = {
  "◎": { cls: "bg-emerald-600", title: "最適・多め" },
  "○": { cls: "bg-emerald-400", title: "通常" },
  "△": { cls: "bg-emerald-200", title: "控えめ" },
  "×": { cls: "bg-zinc-200", title: "不要・避ける" },
  "-": { cls: "bg-transparent", title: "" },
  "": { cls: "bg-transparent", title: "" },
};

function Calendar({ block }: { block: Extract<ParsedBlock, { kind: "calendar" }> }) {
  return (
    <section className="not-prose my-8">
      <BlockTitle eyebrow="Calendar" title={block.title} />
      <div className="overflow-hidden rounded-2xl border border-zinc-200 bg-white">
        <div className="grid grid-cols-[minmax(4.5em,auto)_repeat(12,minmax(0,1fr))] items-center gap-y-1 px-2 py-2 text-[10px] sm:text-[11px]">
          <div />
          {block.months.map((m, i) => (
            <div key={i} className="pb-1 text-center font-semibold text-zinc-500">
              {m}
            </div>
          ))}
          {block.rows.map((row, r) => (
            <RowCells key={r} row={row} />
          ))}
        </div>
        <div className="flex flex-wrap items-center gap-x-3 gap-y-1 border-t border-zinc-100 bg-zinc-50 px-3 py-2 text-[10px] text-zinc-500">
          {(["◎", "○", "△", "×"] as const).map((k) => (
            <span key={k} className="inline-flex items-center gap-1">
              <span className={`inline-block h-2.5 w-2.5 rounded-sm ${CAL_LEVEL[k].cls}`} />
              {k} {CAL_LEVEL[k].title}
            </span>
          ))}
          {block.legend && <span className="ml-auto">{block.legend}</span>}
        </div>
      </div>
    </section>
  );
}

function RowCells({ row }: { row: { label: string; cells: string[] } }) {
  return (
    <>
      <div className="pr-2 text-[11px] font-bold leading-tight text-zinc-700 sm:text-[12px]">{row.label}</div>
      {Array.from({ length: 12 }, (_, i) => {
        const raw = (row.cells[i] ?? "").trim();
        const lv = CAL_LEVEL[raw];
        return (
          <div key={i} className="px-[1px] py-[2px]">
            {lv ? (
              <div className={`h-6 w-full rounded-[4px] ${lv.cls}`} title={lv.title} />
            ) : (
              <div className="flex h-6 w-full items-center justify-center rounded-[4px] bg-emerald-50 text-[9px] font-bold text-emerald-800">
                {raw}
              </div>
            )}
          </div>
        );
      })}
    </>
  );
}


/* ---------- mix: 配合レシピの帯グラフ ---------- */
const MIX_COLORS = ["bg-stone-400", "bg-stone-600", "bg-amber-700", "bg-yellow-500", "bg-emerald-600", "bg-sky-600"];

function Mix({ block }: { block: Extract<ParsedBlock, { kind: "mix" }> }) {
  const total = block.items.reduce((n, i) => n + i.ratio, 0) || 1;
  return (
    <section className="not-prose my-6">
      {block.title && (
        <p className="mb-2 text-[13px] font-bold text-zinc-800">{block.title}</p>
      )}
      <div className="flex h-7 w-full overflow-hidden rounded-lg">
        {block.items.map((it, i) => (
          <div
            key={i}
            className={`${MIX_COLORS[i % MIX_COLORS.length]} flex items-center justify-center`}
            style={{ flexGrow: it.ratio, flexBasis: 0 }}
            title={`${it.label} ${Math.round((it.ratio / total) * 100)}%`}
          >
            <span className="text-[10px] font-bold text-white/90">{Math.round((it.ratio / total) * 100)}%</span>
          </div>
        ))}
      </div>
      <ul className="mt-2 flex flex-wrap gap-x-4 gap-y-1">
        {block.items.map((it, i) => (
          <li key={i} className="flex items-center gap-1.5 text-[12px] text-zinc-600">
            <span className={`inline-block h-2.5 w-2.5 shrink-0 rounded-sm ${MIX_COLORS[i % MIX_COLORS.length]}`} />
            {it.label}
          </li>
        ))}
      </ul>
    </section>
  );
}

/* ---------- amazon-cards: frontmatter の amazonProducts を本文中に表示 ---------- */
function AmazonCards({
  block,
  products,
}: {
  block: Extract<ParsedBlock, { kind: "amazon-cards" }>;
  products: AmazonProduct[];
}) {
  // asins が指定されていれば、その商品だけを指定の順で出す（1記事に2か所置くときの重複防止）
  if (block.asins.length > 0) {
    products = block.asins
      .map((a) => products.find((p) => p.asin === a))
      .filter((p): p is AmazonProduct => !!p);
  }
  if (products.length === 0) return null;
  const tag = "tokyoplants0f-22";
  return (
    <section className="not-prose my-8 rounded-2xl border border-amber-200 bg-amber-50/50 p-4 sm:p-5">
      <div className="mb-3 flex items-baseline gap-2">
        <span className="text-[10px] font-bold uppercase tracking-[0.2em] text-amber-700">Amazon</span>
        <span className="text-[15px] font-bold text-zinc-800">{block.title || "Amazonで買えるサイズ"}</span>
      </div>
      <AmazonSaleNotice />
      <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
        {products.map((p) => (
          <a
            key={p.asin ?? p.url}
            href={p.asin ? `https://www.amazon.co.jp/dp/${p.asin}?tag=${tag}` : p.url}
            target="_blank"
            rel="sponsored noopener noreferrer"
            className="flex items-center gap-3 rounded-xl border border-amber-200 bg-white p-3 transition-colors hover:border-amber-400 hover:bg-amber-50/60"
          >
            {(p.image || p.asin) && (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                // 画像は frontmatter の image を優先する。
                // 従来の images/P/{ASIN} 形式は商品によって1x1の空画像しか返さないため、
                // 商品ページから取得した images/I/{ID} を image に入れておくこと。
                src={p.image || `https://m.media-amazon.com/images/P/${p.asin}.01._SL200_.jpg`}
                alt={p.title}
                className="h-[72px] w-[72px] shrink-0 rounded-lg bg-white object-contain"
                loading="lazy"
              />
            )}
            <div className="min-w-0">
              <p className="text-[13.5px] font-bold leading-snug text-zinc-800 line-clamp-2">{p.title}</p>
              {/* 価格は表示の段階で外している（SHOW_AMAZON_PRICES、データは frontmatter に残す） */}
              {amazonPrice(p.price) && <p className="mt-0.5 text-[13px] font-bold text-amber-800">{amazonPrice(p.price)}</p>}
              {/* 説明は最初の一文だけ。評価・確認日などの記録は frontmatter に残し、表示しない */}
              {amazonShortNote(p.note) && <p className="mt-1 text-[12px] leading-snug text-zinc-600 line-clamp-1">{amazonShortNote(p.note)}</p>}
              {amazonIsPrime(p.note) && <PrimeBadge className="mt-1.5" />}
            </div>
          </a>
        ))}
      </div>
      <p className="mt-2.5 text-[11px] text-zinc-500">
        {block.note || "Amazonアソシエイトリンクを含みます"}
      </p>
    </section>
  );
}


/* ---------- product-cards: 自社商品を写真つきの商品カードで（良い点・注意点つき） ----------
 * 以前は自社商品を「Pick Up」の小さなバナー1つで案内していたが、同じ記事のAmazonの商品カードの
 * 約8分の1しか押されていなかった（2026-10-08〜11-04）。広告枠ではなく、選択肢の1つとして
 * 写真・名前・価格・合う理由・弱点を並べる。amazon="true" なら他社の選択肢も同じ枠に並べる。 */
/* ---------- ギフトセット：写真が主役のカード（2026-12-03 オーナー「情緒的な商品なので無理に説明しない。写真を見たら興味を持つ」）
 * 2点・3点の写真を並べ、名前と価格だけを添える。本文の箇条書き（向いている・注意）は出さない。価格は BASE（2026-12-03）。 */
const GIFT_SET_CARDS = [
  { id: "167758568", label: "2点セット", items: "タオル・靴下", price: "¥3,800", image: "/images/products/gift/set2.jpg", alt: "モンステラ柄のタオルと靴下、ギフトバッグ" },
  { id: "167755630", label: "3点セット", items: "キーホルダー・タオル・靴下", price: "¥11,000", image: "/images/products/gift/set3.jpg", alt: "斑入りモンステラのレザーキーホルダー、タオル、靴下、ギフトバッグ" },
];

function GiftSetCards({ title }: { title: string }) {
  const href = (id: string, label: string) => {
    const u = new URL(`https://www.tokyoplants.com/items/${id}`);
    u.searchParams.set("utm_source", "media");
    u.searchParams.set("utm_medium", "article");
    u.searchParams.set("utm_campaign", "gift-set");
    u.searchParams.set("utm_content", label === "2点セット" ? "gift-card-2" : "gift-card-3");
    return u.toString();
  };
  return (
    <section className="not-prose my-8">
      <p className="mb-3 text-[15px] font-bold text-zinc-800">{title || "モンステラ好きに贈るギフトセット"}</p>
      <div className="grid grid-cols-2 gap-3">
        {GIFT_SET_CARDS.map((g) => (
          <a
            key={g.id}
            href={href(g.id, g.label)}
            target="_blank"
            rel="noopener noreferrer"
            className="group block overflow-hidden rounded-2xl bg-[#f5f5f7] transition-shadow hover:shadow-md"
          >
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={g.image} alt={g.alt} className="aspect-square w-full object-cover transition-transform duration-500 group-hover:scale-[1.03]" loading="lazy" />
            <div className="px-3 pb-3 pt-2.5">
              <p className="text-[13px] font-bold text-zinc-900">GIFT {g.label}</p>
              <p className="mt-0.5 text-[11.5px] leading-snug text-zinc-500">{g.items}</p>
              <p className="mt-1 text-[14px] font-semibold text-zinc-900">{g.price}</p>
            </div>
          </a>
        ))}
      </div>
    </section>
  );
}

function ProductCards({
  block,
  baseProducts,
  amazonProducts,
}: {
  block: Extract<ParsedBlock, { kind: "product-cards" }>;
  baseProducts: BaseProduct[];
  amazonProducts: AmazonProduct[];
}) {
  if (!block.own) return null;
  if (block.own === "gift") return <GiftSetCards title={block.title} />;
  const own = OWN_PRODUCTS[block.own];
  const price = findOwnInBaseProducts(block.own, baseProducts)?.price || own.price;
  const others = block.showAmazon ? amazonProducts : [];
  const soldOut = block.own === "hydro" && HYDRO_SOLD_OUT;
  const tag = "tokyoplants0f-22";
  return (
    <section className="not-prose my-8 rounded-2xl border border-emerald-200 bg-emerald-50/40 p-4 sm:p-5">
      {block.title && <p className="mb-3 text-[15px] font-bold text-zinc-800">{block.title}</p>}
      <a
        href={ownProductUrl(block.own, "cards")}
        target="_blank"
        rel="noopener noreferrer"
        className="group block rounded-xl border border-emerald-200 bg-white p-4 transition-all hover:-translate-y-0.5 hover:border-emerald-400 hover:shadow-md"
      >
        <div className="flex gap-4">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={own.image}
            alt={own.name}
            className="h-24 w-24 shrink-0 rounded-lg border border-emerald-100 object-cover sm:h-28 sm:w-28"
            loading="lazy"
          />
          <div className="min-w-0 flex-1">
            <p className="text-[11px] font-semibold text-emerald-700">{own.badge ?? "tokyoplants オリジナル"}</p>
            <p className="mt-0.5 text-[15px] font-bold leading-snug text-zinc-900">{own.name}</p>
            <p className="mt-1 text-[12px] leading-snug text-zinc-500">{own.spec}</p>
            <p className="mt-1.5 text-[15px] font-extrabold text-emerald-700">
              {price}
              {soldOut && <span className="ml-2 text-[12px] font-bold text-zinc-500">現在売り切れ</span>}
            </p>
          </div>
        </div>
        {block.points.length > 0 && (
          <dl className="mt-3 space-y-1.5 border-t border-emerald-100 pt-3">
            {block.points.map((pt, i) => (
              <div key={i} className="flex gap-2 text-[13px] leading-relaxed">
                {/* カード全体がリンクなので、中のリンクは外して文字だけにする（a の入れ子は不正） */}
                {pt.label && (
                  <dt
                    className={`w-[4.75rem] shrink-0 self-start rounded px-1.5 py-0.5 text-center text-[11px] font-bold leading-[1.6] ${
                      /注意|弱点|苦手/.test(pt.label) ? "bg-amber-50 text-amber-800" : "bg-emerald-50 text-emerald-800"
                    }`}
                  >
                    {pt.label}
                  </dt>
                )}
                <dd className="text-zinc-700 [&_a]:text-teal-700" dangerouslySetInnerHTML={{ __html: pt.valueHtml.replace(/<\/?a\b[^>]*>/g, "") }} />
              </div>
            ))}
          </dl>
        )}
        <p className="mt-3 text-right">
          <span className="inline-block rounded-full bg-emerald-600 px-4 py-2 text-[12px] font-bold text-white transition-colors group-hover:bg-emerald-700">
            {soldOut ? "再入荷通知を受け取る →" : "ショップで詳しく見る →"}
          </span>
        </p>
      </a>

      {others.length > 0 && (
        <>
          <p className="mb-2 mt-4 text-[12px] font-bold text-zinc-600">Amazonで買える他の選択肢</p>
          <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
            {others.map((p) => (
              <a
                key={p.asin ?? p.url}
                href={p.asin ? `https://www.amazon.co.jp/dp/${p.asin}?tag=${tag}` : p.url}
                target="_blank"
                rel="sponsored noopener noreferrer"
                className="flex items-center gap-3 rounded-xl border border-zinc-200 bg-white p-3 transition-colors hover:border-amber-400 hover:bg-amber-50/60"
              >
                {(p.image || p.asin) && (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={p.image || `https://m.media-amazon.com/images/P/${p.asin}.01._SL200_.jpg`}
                    alt={p.title}
                    className="h-[64px] w-[64px] shrink-0 rounded-lg bg-white object-contain"
                    loading="lazy"
                  />
                )}
                <div className="min-w-0">
                  <p className="text-[13px] font-bold leading-snug text-zinc-800 line-clamp-2">{p.title}</p>
                  {amazonPrice(p.price) && <p className="mt-0.5 text-[13px] font-bold text-amber-800">{amazonPrice(p.price)}</p>}
                  {amazonShortNote(p.note) && <p className="mt-1 text-[12px] leading-snug text-zinc-600 line-clamp-1">{amazonShortNote(p.note)}</p>}
                  {amazonIsPrime(p.note) && <PrimeBadge className="mt-1.5" />}
                </div>
              </a>
            ))}
          </div>
          <p className="mt-2.5 text-[11px] text-zinc-500">Amazonアソシエイトリンクを含みます</p>
        </>
      )}
    </section>
  );
}

/* ---------- figure: 本文中の写真（キャプション付き） ---------- */
function Figure({ block }: { block: Extract<ParsedBlock, { kind: "figure" }> }) {
  if (!block.src) return null;
  return (
    <figure className={`not-prose my-8 ${block.align === "wide" ? "sm:-mx-6 lg:-mx-10" : ""}`}>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src={block.src}
        alt={block.caption}
        className="w-full rounded-2xl object-cover"
        loading="lazy"
      />
      {(block.caption || block.credit) && (
        <figcaption className="mt-2 flex flex-wrap items-baseline gap-x-2 px-1 text-[12px] leading-snug text-zinc-500">
          {block.caption && <span className="text-zinc-600">{block.caption}</span>}
          {block.credit && <span className="ml-auto shrink-0 text-[11px] text-zinc-400">{block.credit}</span>}
        </figcaption>
      )}
    </figure>
  );
}

export default function ArticleBlock({
  block,
  amazonProducts = [],
  baseProducts = [],
}: {
  block: ParsedBlock;
  amazonProducts?: AmazonProduct[];
  baseProducts?: BaseProduct[];
}) {
  switch (block.kind) {
    case "key-facts":
      return <KeyFacts block={block} />;
    case "stats":
      return <Stats block={block} />;
    case "steps":
      return <Steps block={block} />;
    case "callout":
      return <Callout block={block} />;
    case "cards":
      return <Cards block={block} />;
    case "calendar":
      return <Calendar block={block} />;
    case "mix":
      return <Mix block={block} />;
    case "amazon-cards":
      return <AmazonCards block={block} products={amazonProducts} />;
    case "figure":
      return <Figure block={block} />;
    case "shop-compare":
      return <ShopCompare id={block.id} title={block.title} />;
    case "shop-stock": {
      const stock = getAnyShopStock();
      return stock ? <ShopStockBlock stock={stock} heading={block.title || undefined} /> : null;
    }
    case "illust":
      return <Illustration block={block} />;
    case "product-cards":
      return <ProductCards block={block} baseProducts={baseProducts} amazonProducts={amazonProducts} />;
  }
}
