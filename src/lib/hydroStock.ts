import shopIndex from "@/data/shop-search-products.json";

/**
 * HYDRO MINERAL（items/142692278）が売り切れの間だけ、記事での案内を切り替える（2026-12-31 オーナー指示、入荷未定）。
 *
 * - 記事の商品欄・バナー・ショップ欄・トップの棚から外す（土も載せている記事は、土が主役になる）
 * - 本文のリンクには「現在売り切れ」と添え、本文の商品カードは再入荷通知の案内に変える
 *
 * 在庫は毎朝更新の shop-search-products.json から読むので、入荷すれば翌朝の更新で自動的に元へ戻る。
 * ⚠️ public/llms.txt だけは手書き。入荷したら「現在売り切れ」の一文を消す。
 * ⚠️ JSON が大きいので、クライアントコンポーネントからは読み込まない。
 */
const HYDRO_ID = 142692278;
const HYDRO_PATH = `/items/${HYDRO_ID}`;

export const HYDRO_SOLD_OUT = (shopIndex.products as { id: number; available: boolean }[]).some(
  (p) => p.id === HYDRO_ID && !p.available,
);

/** 売り切れの間、商品の一覧から HYDRO MINERAL を外す */
export function withoutSoldOutHydro<T extends { url: string }>(products: T[]): T[] {
  return HYDRO_SOLD_OUT ? products.filter((p) => !p.url.includes(HYDRO_PATH)) : products;
}

/** 売り切れの間、本文の HYDRO MINERAL へのリンクの直後に「現在売り切れ」を添える */
export function annotateSoldOutHydro(html: string): string {
  if (!HYDRO_SOLD_OUT) return html;
  return html.replace(
    new RegExp(`<a\\b[^>]*href="https://www\\.tokyoplants\\.com${HYDRO_PATH}[^"]*"[^>]*>[\\s\\S]*?</a>`, "g"),
    (a) => `${a}<small>（現在売り切れ）</small>`,
  );
}
