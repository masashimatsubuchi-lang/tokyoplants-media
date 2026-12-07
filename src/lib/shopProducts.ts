import type { SearchProduct } from "@/lib/shopSearch";
import staticProducts from "@/data/shop-search-products.json";

/**
 * ショップ（BASE）の商品一覧。環境変数 BASE_API_TOKEN（items.read の PAT）があれば BASE から取り（10分キャッシュ）、
 * 無ければ scripts/build-shop-search-index.mjs で作った索引（毎日自動更新）を使う。
 */
export async function loadShopProducts(): Promise<SearchProduct[]> {
  const token = process.env.BASE_API_TOKEN;
  if (!token) return staticProducts.products as SearchProduct[];
  try {
    const all: SearchProduct[] = [];
    for (let offset = 0; offset < 2000; offset += 100) {
      const res = await fetch(`https://apiv2.thebase.com/api/items?limit=100&offset=${offset}&visible=true`, {
        headers: { Authorization: `Bearer ${token}` },
        next: { revalidate: 600 },
      });
      if (!res.ok) throw new Error(String(res.status));
      const page: { id: number; name: string; price: number | null; stock: number; sales_status: string; images?: { url: string }[] }[] = await res.json();
      all.push(...page.map((i) => ({
        id: i.id,
        name: i.name,
        price: i.price,
        available: i.sales_status === "item_now_on_sale" && i.stock > 0,
        image: i.images?.[0]?.url ?? null,
      })));
      if (page.length < 100) break;
    }
    return all;
  } catch {
    return staticProducts.products as SearchProduct[];
  }
}

// ショップの本番とプレビュー（HTML編集App）からだけ呼べるようにする
export const SHOP_ORIGINS = ["https://www.tokyoplants.com", "https://tokyoplants.com", "https://admin.thebase.com"];

export function shopCorsHeaders(origin: string | null): Record<string, string> {
  if (!origin || !SHOP_ORIGINS.includes(origin)) return {};
  return { "Access-Control-Allow-Origin": origin, Vary: "Origin" };
}
