import { Post, PostMeta, resolveRelatedPosts, getSameCategoryPosts, getSpeciesByGenus, getPostsForHubIndex } from "@/lib/posts";
import { getCategoryBySlug } from "@/lib/categories";
import ArticleJsonLd from "./ArticleJsonLd";
import FaqJsonLd from "./FaqJsonLd";
import { extractFaqs } from "@/lib/faq";
import HowToJsonLd from "./HowToJsonLd";
import { extractHowTo } from "@/lib/howto";
import PostScroller from "./PostScroller";
import { getPopularPosts } from "@/lib/popular";
import BaseProductBlock from "./BaseProductBlock";
import InlineProductBanner, { hasInlineProduct, primaryInlineType } from "./InlineProductBanner";
import TowelCard from "./TowelCard";
import { pickTowel } from "@/lib/towelPatterns";
import CharacterNote from "./CharacterNote";
import ArticleBlock from "./ArticleBlocks";
import HubIndex from "./HubIndex";
import SiblingNav from "./SiblingNav";
import MobileToc from "./MobileToc";
import { BLOCK_NAMES, parseBlock, type BlockName, type ParsedBlock } from "@/lib/articleBlocks";
import ComparisonSummary, { ComparisonOption } from "./ComparisonSummary";
import AmazonAffiliateBlock from "./AmazonAffiliateBlock";
import ShopBanner from "./ShopBanner";
import ShopStockBlock from "./ShopStockBlock";
import { getShopStock } from "@/lib/shopStock";
import { HYDRO_SOLD_OUT } from "@/lib/hydroStock";
import ArticleAppCta from "./ArticleAppCta";
import AuthorCard from "./AuthorCard";
import { getAuthorForPost } from "@/lib/authors";
import Image from "next/image";
import Link from "@/components/Link";
import Script from "next/script";

type TocItem = {
  id: string;
  text: string;
  level: 2 | 3;
};

function stripHtml(text: string): string {
  return text.replace(/<[^>]*>/g, "").trim();
}

type ContentSegment =
  | { type: "html"; html: string }
  | { type: "note"; character: string; noteType: string; innerHtml: string }
  | { type: "banner"; placement?: "inline" | "contextual" }
  | { type: "block"; block: ParsedBlock }
  | { type: "comparison"; title: string; left: ComparisonOption; right: ComparisonOption }
  | { type: "towel" }
  | { type: "stock" };

function parseMarkerAttrs(raw: string): Record<string, string> {
  const attrs: Record<string, string> = {};
  const attrPattern = /([\w-]+)="([^"]*)"/g;
  let m: RegExpExecArray | null;
  while ((m = attrPattern.exec(raw)) !== null) {
    attrs[m[1]] = m[2];
  }
  return attrs;
}

function parseComparisonAttrs(raw: string): { title: string; left: ComparisonOption; right: ComparisonOption } {
  const attrs = parseMarkerAttrs(raw);
  const toItems = (value: string | undefined) =>
    (value ?? "")
      .split("|")
      .map((s) => s.trim())
      .filter(Boolean);
  return {
    title: attrs.title ?? "",
    left: { label: attrs.leftLabel ?? "", tagline: attrs.leftTagline ?? "", items: toItems(attrs.leftItems) },
    right: { label: attrs.rightLabel ?? "", tagline: attrs.rightTagline ?? "", items: toItems(attrs.rightItems) },
  };
}

/**
 * 本文HTML中の `<!-- character-note character="lum" type="point" -->...<!-- /character-note -->`
 * および `<!-- comparison-summary title="..." leftLabel="..." ... -->`（属性完結・閉じタグなし）
 * マーカーを検出し、素のHTML断片とコンポーネント挿入断片に分割する。
 * remark-html は sanitize:false のため、Markdown本文中に書かれたHTMLコメントはそのまま
 * contentHtml に残る（character-noteの内側テキストは通常のMarkdown段落として <p> 化される）。
 */
function splitContentMarkers(html: string): ContentSegment[] {
  const blockAlt = BLOCK_NAMES.join("|");
  const pattern = new RegExp(
    String.raw`<!--\s*character-note\s+character="([a-z]+)"\s+type="([a-z]+)"\s*-->([\s\S]*?)<!--\s*\/character-note\s*-->` +
      String.raw`|<!--\s*comparison-summary\s+([\s\S]*?)-->` +
      String.raw`|<!--\s*(product-banner)\s*-->` +
      String.raw`|<!--\s*(${blockAlt})(\s+[^>]*?)?\s*-->([\s\S]*?)<!--\s*\/\6\s*-->`,
    "g",
  );
  const segments: ContentSegment[] = [];
  let lastIndex = 0;
  let match: RegExpExecArray | null;
  while ((match = pattern.exec(html)) !== null) {
    if (match.index > lastIndex) {
      segments.push({ type: "html", html: html.slice(lastIndex, match.index) });
    }
    if (match[1] !== undefined) {
      segments.push({ type: "note", character: match[1], noteType: match[2], innerHtml: match[3] });
    } else if (match[5] !== undefined) {
      // `<!-- product-banner -->`: 記事側で商品バナーの位置を明示指定する（文脈に合う場所に置く）
      segments.push({ type: "banner", placement: "contextual" });
    } else if (match[6] !== undefined) {
      // 視覚ブロック（key-facts / stats / steps / callout / cards / calendar）→ src/lib/articleBlocks.ts
      segments.push({
        type: "block",
        block: parseBlock(match[6] as BlockName, parseMarkerAttrs(match[7] ?? ""), match[8] ?? ""),
      });
    } else {
      segments.push({ type: "comparison", ...parseComparisonAttrs(match[4]) });
    }
    lastIndex = match.index + match[0].length;
  }
  if (lastIndex < html.length) {
    segments.push({ type: "html", html: html.slice(lastIndex) });
  }
  return segments;
}

/** 最初のH2セクション（多くの記事では「結論」）の本文を読み終えた位置＝2つ目の <h2 の直前に
 * banner セグメントを挿入する。以前は最初の </h2> 直後（見出しと本文の間）に入れていたが、
 * 読者が結論本文を読む前に商品バナーが割り込む形になっていたため、2026-09-17に位置を変更。
 * H2が1つしかない記事は最初の </h2> 直後にフォールバックし、H2が無ければ末尾に追加する。 */
function insertBannerAfterFirstSection(segments: ContentSegment[]): ContentSegment[] {
  // 記事本文に `<!-- product-banner -->` がある場合は自動挿入しない（手動位置を優先）
  if (segments.some((s) => s.type === "banner")) return segments;
  const result: ContentSegment[] = [];
  let h2Count = 0;
  let inserted = false;
  for (const seg of segments) {
    if (!inserted && seg.type === "html") {
      const re = /<h2[\s>]/gi;
      let m: RegExpExecArray | null;
      let splitAt = -1;
      while ((m = re.exec(seg.html)) !== null) {
        h2Count++;
        if (h2Count === 2) { splitAt = m.index; break; }
      }
      if (splitAt >= 0) {
        result.push({ type: "html", html: seg.html.slice(0, splitAt) });
        result.push({ type: "banner" });
        result.push({ type: "html", html: seg.html.slice(splitAt) });
        inserted = true;
        continue;
      }
    }
    result.push(seg);
  }
  if (inserted) return result;
  // フォールバック: H2が1つ以下 → 最初の </h2> 直後、それも無ければ末尾
  const fallback: ContentSegment[] = [];
  let done = false;
  for (const seg of result) {
    if (!done && seg.type === "html") {
      const match = /<\/h2>/i.exec(seg.html);
      if (match) {
        const idx = match.index + match[0].length;
        fallback.push({ type: "html", html: seg.html.slice(0, idx) });
        fallback.push({ type: "banner" });
        fallback.push({ type: "html", html: seg.html.slice(idx) });
        done = true;
        continue;
      }
    }
    fallback.push(seg);
  }
  if (!done) fallback.push({ type: "banner" });
  return fallback;
}


/**
 * 販売中の株の欄を、最初の H2 の直前（導入文と「30秒でわかる」の後、「結論」の前）に入れる。
 * 以前は2つ目の H2 の前で、スマホでは上から2〜3画面目。手動の product-banner 位置を優先していた13本は記事の末尾近くだった。
 * 株の欄は記事の文脈より「この植物を買える」ことが大事なので、手動の位置は使わず常にここに置く（2026-12-23 オーナー指示）
 */
function insertStockBeforeFirstSection(segments: ContentSegment[]): ContentSegment[] {
  const result: ContentSegment[] = [];
  let inserted = false;
  for (const seg of segments) {
    if (seg.type === "banner") continue;
    if (!inserted && seg.type === "html") {
      const m = /<h2[\s>]/i.exec(seg.html);
      if (m) {
        if (m.index > 0) result.push({ type: "html", html: seg.html.slice(0, m.index) });
        result.push({ type: "banner" });
        result.push({ type: "html", html: seg.html.slice(m.index) });
        inserted = true;
        continue;
      }
    }
    result.push(seg);
  }
  if (!inserted) result.push({ type: "banner" });
  return result;
}

/** n 番目の H2 の直前に segment を入れる。H2 が足りなければ本文の末尾に足す */
function insertBeforeNthH2(segments: ContentSegment[], n: number, add: ContentSegment): ContentSegment[] {
  const result: ContentSegment[] = [];
  let count = 0;
  let inserted = false;
  for (const seg of segments) {
    if (!inserted && seg.type === "html") {
      const re = /<h2[\s>]/gi;
      let m: RegExpExecArray | null;
      let splitAt = -1;
      while ((m = re.exec(seg.html)) !== null) {
        count++;
        if (count === n) { splitAt = m.index; break; }
      }
      if (splitAt >= 0) {
        if (splitAt > 0) result.push({ type: "html", html: seg.html.slice(0, splitAt) });
        result.push(add);
        result.push({ type: "html", html: seg.html.slice(splitAt) });
        inserted = true;
        continue;
      }
    }
    result.push(seg);
  }
  if (!inserted) result.push(add);
  return result;
}

/** 最後の H2（多くの記事では「まとめ」）の直前に segment を入れる。H2 が3つ未満なら末尾に足す */
function insertBeforeLastSection(segments: ContentSegment[], seg: ContentSegment): ContentSegment[] {
  let total = 0;
  for (const s of segments) if (s.type === "html") total += (s.html.match(/<h2[\s>]/gi) ?? []).length;
  if (total < 3) return [...segments, seg];
  const result: ContentSegment[] = [];
  let count = 0;
  let done = false;
  for (const s of segments) {
    if (!done && s.type === "html") {
      const re = /<h2[\s>]/gi;
      let m: RegExpExecArray | null;
      let at = -1;
      while ((m = re.exec(s.html)) !== null) {
        count++;
        if (count === total) { at = m.index; break; }
      }
      if (at >= 0) {
        result.push({ type: "html", html: s.html.slice(0, at) }, seg, { type: "html", html: s.html.slice(at) });
        done = true;
        continue;
      }
    }
    result.push(s);
  }
  return result;
}

/**
 * 本文の表をスクロール用の div で包む。
 *
 * 以前は table 自身に `display:block; overflow-x:auto` を当てていたが、
 * それだと表が横スクロールせずコンテナ幅まで潰れ、狭い画面で
 * 「ヤシガラ（ココ／チップ）＋／日向石」のように1セルが何行にも折り返していた
 * （2026-09-26 オーナー指摘）。table は table のまま min-width を与え、
 * 外側の div でスクロールさせる。
 */
function wrapTables(html: string): string {
  return html.replace(/<table>([\s\S]*?)<\/table>/g, (m) => `<div class="table-scroll">${labelTableCells(m)}</div>`);
}

/**
 * スマホでは表を横スクロールではなく「行ごとのカード」で見せる（2026-11-22）。
 * 幅375pxの画面に34rem（約540px）の表を出すと、右の列が隠れたまま読み飛ばされていた。
 * CSSだけで縦積みにできるよう、各セルに見出し列の名前を data-label として持たせる。
 * 見出しが無い表・セルの結合がある表は従来どおり横スクロールにする（globals.css 側で判定）。
 */
function labelTableCells(table: string): string {
  const thead = /<thead>([\s\S]*?)<\/thead>/.exec(table);
  if (!thead) return table;
  const labels = [...thead[1].matchAll(/<th[^>]*>([\s\S]*?)<\/th>/g)].map((m) =>
    stripHtml(m[1]).replace(/"/g, "&quot;"),
  );
  if (labels.length < 2 || /colspan|rowspan/.test(table)) return table;
  const body = table.replace(/<tbody>([\s\S]*?)<\/tbody>/, (_, rows: string) => {
    const labeled = rows.replace(/<tr>([\s\S]*?)<\/tr>/g, (_r, cells: string) => {
      let i = 0;
      const withLabels = cells.replace(/<td(\s[^>]*)?>/g, (_t, attrs: string | undefined) => {
        const label = labels[i++] ?? "";
        return `<td${attrs ?? ""} data-label="${label}">`;
      });
      return `<tr>${withLabels}</tr>`;
    });
    return `<tbody>${labeled}</tbody>`;
  });
  // 2列の表（項目と内容）は行ごとのカードにすると縦に長くなりすぎるので、詰めた一覧にする
  const cls = labels.length === 2 ? "table-stack table-pair" : "table-stack";
  return body.replace("<table>", `<table class="${cls}">`);
}

/** 最初の <h1>...</h1> を除去（frontmatter の title と重複するため） */
function stripFirstH1(html: string): string {
  return html.replace(/<h1[^>]*>[\s\S]*?<\/h1>/, "");
}

function withHeadingIds(contentHtml: string): { html: string; toc: TocItem[] } {
  const toc: TocItem[] = [];
  let index = 0;
  const html = contentHtml.replace(/<h([23])>([\s\S]*?)<\/h\1>/g, (_, levelRaw: string, inner: string) => {
    const level = Number(levelRaw) as 2 | 3;
    const text = stripHtml(inner);
    const id = `section-${++index}`;
    toc.push({ id, text, level });
    return `<h${level} id="${id}">${inner}</h${level}>`;
  });
  return { html, toc };
}

export default function ArticleDetail({ post }: { post: Post }) {
  const category = getCategoryBySlug(post.category);
  const author = getAuthorForPost(post);
  const relatedPosts: PostMeta[] = post.relatedSlugs ? resolveRelatedPosts(post.relatedSlugs) : [];
  const sameCategoryPosts = getSameCategoryPosts(post.category, post.slug);
  const isGenusPage = post.slug.startsWith("genus-");
  const speciesPosts = isGenusPage ? getSpeciesByGenus(post.slug) : [];
  const hubGroups = post.hubIndex ? getPostsForHubIndex(post.hubIndex, `${post.category}/${post.slug}`) : [];
  const siblingMeta = post.siblings ? resolveRelatedPosts(post.siblings.map((s) => s.slug)) : [];
  const siblingItems = (post.siblings ?? []).map((s) => ({
    slug: s.slug,
    role: s.role,
    post: siblingMeta.find((m) => `${m.category}/${m.slug}` === s.slug) ?? null,
  }));
  const { html: contentWithIds, toc } = withHeadingIds(wrapTables(stripFirstH1(post.contentHtml)));
  const faqs = extractFaqs(post.contentHtml);
  const howTo = extractHowTo(post.contentHtml);
  // 本文に `<!-- amazon-cards -->` がある記事は、そのブロックが同じ amazonProducts を
  // 表示するため、記事末尾の AmazonAffiliateBlock を自動で抑止する（二重表示の防止）。
  // frontmatter の hideAmazonBlock を書き忘れても崩れないよう、実装側で担保する。
  // product-cards に amazon="true" を付けた記事も、同じ amazonProducts を本文で出している
  const hasInlineAmazonCards =
    /<!--\s*amazon-cards[\s>]/.test(post.contentHtml) || /<!--\s*product-cards\b[^>]*\bamazon="true"/.test(post.contentHtml);
  // 本文の product-cards で自社商品をカードで出している記事は、自動の商品バナーを入れない（二重表示になる）
  // Sen（仕入れ品の鉢）のカードは、自動バナーの主役が Sen のときだけ抑止する（土の記事に鉢のカードを足しても土のバナーは残す）
  const ownCardTypes = [...post.contentHtml.matchAll(/<!--\s*product-cards\b[^>]*\bown="(\w+)"/g)].map((m) => m[1]);
  const hasOwnProductCards = ownCardTypes.some(
    (t) =>
      t === "soil" || t === "hydro" || t === "pot" ||
      ((t === "sen" || t === "gift") && primaryInlineType(post.baseProducts) === t),
  );
  const hasAmazonProducts =
    !post.hideAmazonBlock && !hasInlineAmazonCards && post.amazonProducts && post.amazonProducts.length > 0;
  const hasBaseProducts = post.baseProducts && post.baseProducts.length > 0;
  // 品種カテゴリにリンクしている記事と、扱いのある属の図鑑記事は、その属の販売中の株を出す。
  // 図鑑記事と、自社商品のバナーが無い記事は本文の最初の見出しの前に出す（2026-12-23。それまでは最初の節の後）。図鑑の読者には
  // 土より株のほうが文脈に合うため、図鑑記事では土のバナーの代わりに出す。それ以外は3つ目の見出しの前（下の stockSegments）
  const shopStock = getShopStock(post.baseProducts, post.slug, post.category, 4, post.title);
  const stockInBody =
    !!shopStock && !hasOwnProductCards && (post.category === "species" || !hasInlineProduct(post.baseProducts));
  const showInlineBanner =
    ["soil", "guide", "species", "research", "review"].includes(post.category) &&
    hasInlineProduct(post.baseProducts) &&
    !hasOwnProductCards &&
    !stockInBody &&
    // ハイドロの記事で HYDRO MINERAL が売り切れの間は、代わりに土を主役にしない（育て方が違うため）
    !(HYDRO_SOLD_OUT && /hydro/.test(post.slug) && primaryInlineType(post.baseProducts) === "soil");
  // 売り切れの商品を外して空になった記事でも、ショップ欄は残す
  const showShopBanner = !!post.baseProducts || !hasAmazonProducts;
  const noteSegments = splitContentMarkers(contentWithIds);
  const bannerSegments = stockInBody
    ? insertStockBeforeFirstSection(noteSegments)
    : showInlineBanner
      ? insertBannerAfterFirstSection(noteSegments)
      : noteSegments;
  // 土などの商品バナーがある記事（育て方など）は、株の欄を3つ目の見出しの前に出す。
  // 商品バナー（2つ目の見出しの前）と1節あけて並べ、記事末尾まで読まれなくても目に入るようにする（2026-12-23。それまでは記事末尾の商品欄の上）
  const stockSegments =
    shopStock && !stockInBody ? insertBeforeNthH2(bannerSegments, 3, { type: "stock" }) : bannerSegments;
  // タオルのカード（2026-11-10）。タオルの柄の植物の記事は後半に柄のカード、ギフト記事は全8種。
  // ギフト記事で本文の商品バナーがタオルなら、そのバナーを全8種のカードに置き換える（同じ商品を2回出さない）
  const towel = /botanical-towel/.test(post.slug) ? null : pickTowel(post.slug, post.title, post.tags ?? []);
  const towelReplacesBanner = !!towel && showInlineBanner && primaryInlineType(post.baseProducts) === "towel";
  const contentSegments =
    towel && !towelReplacesBanner ? insertBeforeLastSection(stockSegments, { type: "towel" }) : stockSegments;
  const nextReads = [...relatedPosts, ...sameCategoryPosts].filter(
    (p, idx, arr) => idx === arr.findIndex((item) => item.category === p.category && item.slug === p.slug),
  ).slice(0, 3);
  // よく読まれている記事。この記事自身と、ページ内で既に出しているものは外す。
  // 同じカードが並ぶと回遊の選択肢が増えないため（2026-09-27）。
  const shownKeys = [
    `${post.category}/${post.slug}`,
    ...[...nextReads, ...relatedPosts, ...sameCategoryPosts].map((p) => `${p.category}/${p.slug}`),
  ];
  const popularPosts = getPopularPosts(shownKeys, 6);

  return (
    <>
      <ArticleJsonLd post={post} />
      <FaqJsonLd faqs={faqs} />
      <HowToJsonLd howTo={howTo} />

      {/* Hero Image */}
      {post.image && (
        // スマホでは写真を低めにして、最初の1画面にタイトルと本文の冒頭が入るようにする（2026-11-22）
        <div className="relative h-48 sm:h-64 md:h-96 w-full bg-gray-100">
          <Image
            src={post.image}
            alt={post.title}
            fill
            priority
            sizes="100vw"
            className="object-cover"
          />
        </div>
      )}

      <article className="mx-auto max-w-6xl px-4 pt-5 pb-12 md:py-16">
        {/* Breadcrumb */}
        <nav className="mb-4 md:mb-8 text-[13px] text-zinc-400 flex flex-wrap items-center gap-y-1">
          <Link href="/" className="hover:text-zinc-900 transition-colors">トップ</Link>
          <span className="mx-2">/</span>
          <Link href={`/${post.category}`} className="hover:text-zinc-900 transition-colors">{category?.name}</Link>
          {/* 記事タイトルは直下の見出しと同じなので、スマホでは省いて1行に収める */}
          <span className="mx-2 hidden md:inline">/</span>
          <span className="hidden md:inline text-zinc-600 break-all">{post.title}</span>
        </nav>

        <div className="grid gap-10 lg:grid-cols-[1fr_280px] lg:items-start">
          <div>
            {/* Header */}
            <header>
              <span className="text-[11px] font-semibold uppercase tracking-[0.15em] text-teal-700">{category?.name}</span>
              <h1 className="mt-2 md:mt-3 text-[22px] md:text-4xl font-extrabold tracking-tight text-zinc-900 leading-snug md:leading-tight">{post.title}</h1>
              <div className="mt-3 md:mt-4 flex flex-wrap items-center gap-x-4 gap-y-1 text-[12px] md:text-[13px] text-zinc-500">
                <time dateTime={post.date}>{post.date}</time>
                {post.updated && (
                  <span className="flex items-center gap-1">
                    <span className="text-zinc-400">更新</span>
                    <time dateTime={post.updated}>{post.updated}</time>
                  </span>
                )}
                <span>
                  by{" "}
                  <Link href={`/author/${author.slug}`} className="font-medium text-zinc-700 hover:text-teal-700 hover:underline">
                    {author.name}
                  </Link>
                </span>
              </div>
              {post.tags && post.tags.length > 0 && (
                // タグはスマホでは記事の最後に回す（冒頭で2行を使い、本文が2画面目に押し出されていたため）
                <div className="mt-4 hidden md:flex flex-wrap gap-2">
                  {post.tags.map((tag) => (
                    <Link
                      key={tag}
                      href={`/tag/${encodeURIComponent(tag)}`}
                      className="inline-flex items-center gap-0.5 rounded-full border border-gray-200 bg-gray-50 px-3 py-1 text-[12px] font-medium text-gray-600 transition-all hover:border-teal-400 hover:bg-teal-50 hover:text-teal-800"
                    >
                      <span className="text-teal-500">#</span>{tag}
                    </Link>
                  ))}
                </div>
              )}
            </header>

            {/* Species Pills for Genus Pages */}
            {isGenusPage && speciesPosts.length > 0 && (
              <nav className="mt-8 rounded-xl border border-teal-100 bg-teal-50/30 px-4 py-3">
                <p className="text-[11px] font-semibold uppercase tracking-[0.15em] text-teal-700 mb-2">品種別の図鑑</p>
                <div className="flex flex-wrap gap-2">
                  {speciesPosts.map((sp) => (
                    <Link
                      key={`${sp.category}-${sp.slug}`}
                      href={`/${sp.category}/${sp.slug}`}
                      className="rounded-full border border-teal-200 bg-white px-3 py-1.5 text-[13px] font-medium text-zinc-700 transition-colors hover:border-teal-400 hover:bg-teal-50 hover:text-teal-800"
                    >
                      {sp.title.replace(/[｜|][\s\S]*/, "").replace(/図鑑$/, "").trim()}
                    </Link>
                  ))}
                </div>
              </nav>
            )}

            <MobileToc items={toc} />

            {siblingItems.length > 0 && (
              <SiblingNav items={siblingItems} currentSlug={`${post.category}/${post.slug}`} />
            )}

            {/* Content */}
            <div className="prose prose-zinc mt-6 md:mt-10 max-w-none prose-headings:scroll-mt-28 prose-headings:tracking-tight prose-headings:font-bold prose-p:leading-[1.85] prose-p:text-zinc-700 prose-a:text-teal-700 prose-a:no-underline prose-a:hover:underline prose-strong:text-zinc-800 prose-li:text-zinc-700 prose-li:leading-[1.85]">
              {contentSegments.map((seg, i) => {
                if (seg.type === "html") {
                  return seg.html ? <div key={i} dangerouslySetInnerHTML={{ __html: seg.html }} /> : null;
                }
                if (seg.type === "banner") {
                  if (stockInBody && shopStock) return <ShopStockBlock key={i} stock={shopStock} />;
                  if (towelReplacesBanner && towel) return <TowelCard key={i} choice={towel} />;
                  return post.baseProducts && !hasOwnProductCards ? (
                    <InlineProductBanner key={i} products={post.baseProducts} placement={seg.placement ?? "inline"} />
                  ) : null;
                }
                if (seg.type === "stock") {
                  return shopStock ? <ShopStockBlock key={i} stock={shopStock} /> : null;
                }
                if (seg.type === "towel") {
                  return towel ? <TowelCard key={i} choice={towel} /> : null;
                }
                if (seg.type === "comparison") {
                  return <ComparisonSummary key={i} title={seg.title} left={seg.left} right={seg.right} />;
                }
                if (seg.type === "block") {
                  return (
                    <ArticleBlock key={i} block={seg.block} amazonProducts={post.amazonProducts ?? []} baseProducts={post.baseProducts ?? []} />
                  );
                }
                return (
                  <CharacterNote key={i} character={seg.character} type={seg.noteType} html={seg.innerHtml} />
                );
              })}
            </div>

            {hubGroups.length > 0 && <HubIndex title={post.hubIndex?.title} groups={hubGroups} />}

            {post.tags && post.tags.length > 0 && (
              <div className="mt-10 flex flex-wrap gap-2 md:hidden">
                {post.tags.map((tag) => (
                  <Link
                    key={tag}
                    href={`/tag/${encodeURIComponent(tag)}`}
                    className="inline-flex items-center gap-0.5 rounded-full border border-gray-200 bg-gray-50 px-3 py-1.5 text-[13px] font-medium text-gray-600"
                  >
                    <span className="text-teal-500">#</span>{tag}
                  </Link>
                ))}
              </div>
            )}

            <AuthorCard author={author} />

            {/* Amazon Affiliate Block */}
            {hasAmazonProducts && (
              <AmazonAffiliateBlock products={post.amazonProducts!} />
            )}


            {/* BASE Products (tokyoplants shop) */}
            {post.baseProducts && post.baseProducts.length > 0 && (
              <BaseProductBlock products={post.baseProducts} />
            )}

            {/* おすすめアイテムページへの導線（商品を紹介している記事のみ） */}
            {(hasAmazonProducts || hasBaseProducts) && (
              <div className="mt-4 text-center">
                <Link
                  href="/items"
                  className="text-sm font-semibold text-teal-700 hover:text-teal-900 hover:underline"
                >
                  他のおすすめアイテムも見る →
                </Link>
              </div>
            )}

            {/* Next Reads */}
            <PostScroller
              posts={nextReads}
              eyebrow="Next Read"
              title="読了後におすすめの記事"
              tone="surface"
            />

            {/* Shop Banner */}
            {showShopBanner && <ShopBanner />}

            {/* App CTA（frontmatterでappCtaを設定した記事のみ） */}
            {post.appCta && <ArticleAppCta message={post.appCta} />}

            {/* Instagram CTA */}
            <div className="mt-12 rounded-xl border border-gray-100 bg-gray-50/60 p-5">
              <div className="mb-4 flex items-center justify-between">
                <div>
                  <p className="text-sm font-bold text-gray-900">Instagram で最新情報をチェック</p>
                  <p className="mt-0.5 text-xs text-gray-500">入荷情報・育て方のコツを発信中</p>
                </div>
                <a
                  href="https://www.instagram.com/tokyoplants.jp"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="shrink-0 rounded-full bg-gray-900 px-5 py-2.5 text-xs font-semibold text-white hover:bg-gray-700 transition-colors"
                >
                  @tokyoplants.jp
                </a>
              </div>
              <Script src="https://cdn.lightwidget.com/widgets/lightwidget.js" strategy="afterInteractive" />
              <iframe src="https://cdn.lightwidget.com/widgets/0fafb7e258bd5178895ab034d0d46332.html" scrolling="no" className="lightwidget-widget" style={{width:"100%",minHeight:"320px",border:0,overflow:"hidden",display:"block"}}></iframe>
            </div>

            {/* Related Posts */}
            <PostScroller posts={relatedPosts} title="関連記事" cols={2} />

            {/* 読者に選ばれている記事（2026-11-22〜。閲覧数ではなく、ショップへのクリックが多い記事を主に並べる。
                並べ方は scripts/update-popular.mjs の冒頭を参照） */}
            <PostScroller
              posts={popularPosts}
              eyebrow="Pick up"
              title="読者に選ばれている記事"
              description="土や道具を選ぶときによく参考にされている記事です。"
              rank
            />

            {/* Same Category Posts */}
            <PostScroller posts={sameCategoryPosts} title={`${category?.name}の他の記事`} cols={2} />
          </div>

          {toc.length > 0 && (
            <aside className="hidden lg:block lg:sticky lg:top-24">
              <div className="rounded-2xl border border-gray-200 bg-white p-4">
                <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-teal-700">Contents</p>
                <ul className="mt-3 space-y-2 text-sm">
                  {toc.map((item) => (
                    <li key={item.id}>
                      <a
                        href={`#${item.id}`}
                        className={`block rounded-md px-2 py-1 text-gray-600 transition-colors hover:bg-teal-50 hover:text-teal-800 ${
                          item.level === 3 ? "pl-5 text-[13px]" : ""
                        }`}
                      >
                        {item.text}
                      </a>
                    </li>
                  ))}
                </ul>
              </div>
            </aside>
          )}
        </div>
      </article>
    </>
  );
}
