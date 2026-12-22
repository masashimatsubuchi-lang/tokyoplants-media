import products from "@/data/shop-search-products.json";
import type { BaseProduct } from "@/lib/posts";

/**
 * 図鑑記事などに「tokyoplants で販売中の株」を出すためのデータ。
 *
 * 商品は src/data/shop-search-products.json（scripts/build-shop-search-index.mjs が BASE API から作る。
 * 公開してよい項目だけ: ID・名前・価格・販売中か・代表画像）から取る。BASE の鍵はサイトに置かない。
 * 記事の baseProducts に品種カテゴリ（/categories/{ID}）があれば、その属の販売中の株を名前で探す。
 * BASE の商品データにはカテゴリが入っていないので、商品名の学名（属名）で照合する。
 */

interface IndexedProduct {
  id: number;
  name: string;
  price: number | null;
  available: boolean;
  image: string | null;
}

interface Genus {
  /** 表示用の和名 */
  label: string;
  /** 商品名の先頭付近に出る学名（属名）。どれかが単語として含まれれば対象 */
  latin: string[];
}

// ECの【品種】で探すカテゴリ（reference_ec_category_ids）。ブロメリア・その他は属が一定しないので出さない
const GENUS_BY_CATEGORY: Record<string, Genus> = {
  "6382096": { label: "アロカシア", latin: ["Alocasia"] },
  "6382097": { label: "アンスリウム", latin: ["Anthurium"] },
  "6382098": { label: "アグラオネマ", latin: ["Aglaonema"] },
  "6382099": { label: "ステファニア", latin: ["Stephania"] },
  "6382100": { label: "フィロデンドロン", latin: ["Philodendron"] },
  "6382102": { label: "モンステラ", latin: ["Monstera"] },
  "6382103": { label: "ビカクシダ", latin: ["Platycerium"] },
  "6382104": { label: "ジュエルオーキッド", latin: ["Macodes", "Ludisia", "Anoectochilus", "Goodyera", "Dossinia"] },
  "7114659": { label: "ベゴニア", latin: ["Begonia"] },
};

// ECでは「その他 / others」（6382105）にまとめられている属。カテゴリからは属が決まらないので、
// 図鑑記事のスラッグの属名（phyllanthus-…、saxifraga-…）でだけ使う（2026-12-07）
const OTHER_GENERA: Genus[] = [
  { label: "フィランサス", latin: ["Phyllanthus"] },
  { label: "ユキノシタ", latin: ["Saxifraga"] },
  // 2026-12-15 追加（12月の出品分）
  { label: "シジギウム", latin: ["Syzygium"] },
  { label: "ホヤ", latin: ["Hoya"] },
];
const OTHERS_CATEGORY = "https://www.tokyoplants.com/categories/6382105";

// 植物ではない商品（レザー作品・雑貨など）。名前に属名が入っていても株ではない
const NOT_A_PLANT = /SISHICRAFT|Leather|レザー|キーホルダー|しおり|Bookmark|Towel|タオル|Rug|ラグ|Socks|ソックス/i;

export interface StockItem {
  id: number;
  /** 学名の部分（例: Alocasia 'Holy Grail'） */
  latinName: string;
  /** 和名の部分（例: アロカシア・ホーリーグレイル③） */
  japaneseName: string;
  price: string;
  image: string | null;
  url: string;
}

export interface ShopStock {
  genusLabel: string;
  categoryUrl: string;
  items: StockItem[];
  /** 記事の品種と同じ株が1つも無い（別の品種だけを並べている）。属の解説記事（genus-）では常に false */
  otherVarietiesOnly: boolean;
}

function splitName(name: string): { latinName: string; japaneseName: string } {
  const parts = name
    .replace(/^<[^>]*>\s*/, "") // <SELECT STOCK> など
    .split(/[｜│|]/)
    .map((s) => s.trim())
    .filter(Boolean);
  return { latinName: parts[0] ?? name, japaneseName: parts[1] ?? "" };
}

/** BASE の画像は ?im=Resize で縮小できる（元画像は数百KBある） */
function smallImage(url: string | null): string | null {
  if (!url) return null;
  const base = url.replace(/\?.*$/, "");
  return `${base}?imformat=generic&q=85&im=Resize,width=360,type=normal`;
}

/**
 * 記事の baseProducts から品種カテゴリを見つけ（図鑑記事はスラッグの属名でも）、その属の販売中の株を返す。
 * 記事のスラッグに含まれる語（例: holy-grail）と名前が合う株を先に並べる。
 */
export function getShopStock(
  baseProducts: BaseProduct[] | undefined,
  slug: string,
  category: string,
  limit = 4,
  title = "",
): ShopStock | null {
  let categoryUrl = baseProducts
    ?.map((p) => p.url)
    .find((u) => /\/categories\/\d+/.test(u) && GENUS_BY_CATEGORY[u.match(/\/categories\/(\d+)/)![1]]);
  // baseProducts が土や個別の株を指していることがあるので、スラッグの属名（alocasia-venom、genus-alocasia、monstera-care）でも判定する。
  // 2026-12-23 から図鑑以外（育て方・リサーチ等）にも広げた（オーナー「積極的に掲載していきたい」）。
  // 図鑑以外はタイトルの書き出し（「アロカシアの冬越し…」）でも判定する
  const head = slug.replace(/^genus-/, "").split("-")[0];
  const byHead = (g: Genus) => g.latin.some((l) => l.toLowerCase() === head);
  const byTitle = (g: Genus) => category !== "species" && !!title && title.startsWith(g.label);
  if (!categoryUrl) {
    const id =
      Object.keys(GENUS_BY_CATEGORY).find((k) => byHead(GENUS_BY_CATEGORY[k])) ??
      Object.keys(GENUS_BY_CATEGORY).find((k) => byTitle(GENUS_BY_CATEGORY[k]));
    if (id) categoryUrl = `https://www.tokyoplants.com/categories/${id}`;
  }
  let genus = categoryUrl ? GENUS_BY_CATEGORY[categoryUrl.match(/\/categories\/(\d+)/)![1]] : undefined;
  if (!genus) {
    genus = OTHER_GENERA.find(byHead) ?? OTHER_GENERA.find(byTitle);
    if (genus) categoryUrl = OTHERS_CATEGORY;
  }
  if (!categoryUrl || !genus) return null;
  const genusRe = new RegExp(`\\b(${genus.latin.join("|")})\\b`, "i");
  const words = slug
    .toLowerCase()
    .split("-")
    .filter((w) => w.length >= 3 && !genus.latin.some((l) => l.toLowerCase() === w) && !["genus", "care", "guide"].includes(w));

  const scored = (products.products as IndexedProduct[])
    .filter((p) => p.available && genusRe.test(p.name) && !NOT_A_PLANT.test(p.name))
    // 同じ名前の株（①②…の番号違いを含む）は1つだけ出す。4枠を同じ株で埋めないため（2026-12-07）
    .filter((p, i, all) => {
      const key = splitName(p.name).latinName.toLowerCase();
      // 同名が複数あるときは新しく出品した方（ID が大きい方）を残す
      return !all.some((q, j) => j !== i && splitName(q.name).latinName.toLowerCase() === key && q.id > p.id);
    })
    .map((p) => {
      const name = p.name.toLowerCase().replace(/[^a-z0-9]+/g, " ");
      // 交配種（×）は、記事の品種名と合っていても原種より後ろに置く
      const score = words.filter((w) => name.includes(w)).length - (words.length > 0 && p.name.includes("×") ? 0.5 : 0);
      return { p, score };
    })
    .sort((a, b) => b.score - a.score || (a.p.price ?? 0) - (b.p.price ?? 0) || b.p.id - a.p.id)
    .slice(0, limit);
  // 「紹介した品種ではない」の注記は図鑑の品種記事だけ。育て方などは属全体の話なので出さない
  const otherVarietiesOnly =
    category === "species" && !slug.startsWith("genus-") && words.length > 0 && scored.every((x) => x.score <= 0);
  const items = scored.map(({ p }) => {
      const u = new URL(`https://www.tokyoplants.com/items/${p.id}`);
      u.searchParams.set("utm_source", "media");
      u.searchParams.set("utm_medium", "article");
      u.searchParams.set("utm_campaign", "plant-stock");
      u.searchParams.set("utm_content", category === "species" ? "stock" : "stock-article");
      return {
        id: p.id,
        ...splitName(p.name),
        price: p.price ? `¥${p.price.toLocaleString("ja-JP")}` : "",
        image: smallImage(p.image),
        url: u.toString(),
      };
    });
  if (items.length === 0) return null;
  const cat = new URL(categoryUrl);
  cat.searchParams.set("utm_source", "media");
  cat.searchParams.set("utm_medium", "article");
  cat.searchParams.set("utm_campaign", "plant-stock");
  cat.searchParams.set("utm_content", category === "species" ? "stock" : "stock-article");
  return { genusLabel: genus.label, categoryUrl: cat.toString(), items, otherVarietiesOnly };
}

/**
 * 属を問わず、販売中の株を手頃な価格から返す（本文の <!-- shop-stock --> 用。2026-12-12）。
 * 100均・初心者向けなど、特定の属の記事ではないが株を見せたい記事に使う。商品名が「｜観葉植物」で終わる株だけ
 */
export function getAnyShopStock(limit = 4): ShopStock | null {
  const items = (products.products as IndexedProduct[])
    .filter((p) => p.available && p.price && /[｜|│]\s*観葉植物\s*$/.test(p.name) && !NOT_A_PLANT.test(p.name))
    .filter((p, i, all) => {
      const key = splitName(p.name).latinName.toLowerCase();
      return !all.some((q, j) => j !== i && splitName(q.name).latinName.toLowerCase() === key && q.id > p.id);
    })
    .sort((a, b) => (a.price ?? 0) - (b.price ?? 0) || b.id - a.id)
    .slice(0, limit)
    .map((p) => {
      const u = new URL(`https://www.tokyoplants.com/items/${p.id}`);
      u.searchParams.set("utm_source", "media");
      u.searchParams.set("utm_medium", "article");
      u.searchParams.set("utm_campaign", "plant-stock");
      u.searchParams.set("utm_content", "stock-any");
      return {
        id: p.id,
        ...splitName(p.name),
        price: `¥${(p.price ?? 0).toLocaleString("ja-JP")}`,
        image: smallImage(p.image),
        url: u.toString(),
      };
    });
  if (items.length === 0) return null;
  const cat = new URL("https://www.tokyoplants.com/categories/6382090");
  cat.searchParams.set("utm_source", "media");
  cat.searchParams.set("utm_medium", "article");
  cat.searchParams.set("utm_campaign", "plant-stock");
  cat.searchParams.set("utm_content", "stock-any");
  return { genusLabel: "株", categoryUrl: cat.toString(), items, otherVarietiesOnly: false };
}
