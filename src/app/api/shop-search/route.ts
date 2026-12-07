import { NextRequest, NextResponse } from "next/server";
import { getAllPosts } from "@/lib/posts";
import { searchAll, SearchCategory } from "@/lib/shopSearch";
import { loadShopProducts, shopCorsHeaders } from "@/lib/shopProducts";
import aliases from "@/data/plant-name-aliases.json";

/**
 * ショップの検索窓（BASE テーマの JS）から呼ぶ横断検索。GET /api/shop-search?q=モンステラ
 * 商品は環境変数 BASE_API_TOKEN（items.read の PAT）があれば BASE から取り（10分キャッシュ）、
 * 無ければ scripts/build-shop-search-index.mjs で作った索引を使う。
 */

const CATEGORIES: SearchCategory[] = [
  { id: "6382097", name: "アンスリウム / Anthurium", keys: ["Anthurium", "アンスリウム", "アンスリューム"] },
  { id: "6382096", name: "アロカシア / Alocasia", keys: ["Alocasia", "アロカシア"] },
  { id: "6382102", name: "モンステラ / Monstera", keys: ["Monstera", "モンステラ"] },
  { id: "6382100", name: "フィロデンドロン / Philodendron", keys: ["Philodendron", "フィロデンドロン"] },
  { id: "6382099", name: "ステファニア / Stephania", keys: ["Stephania", "ステファニア", "ステファニヤ"] },
  { id: "6382103", name: "ビカクシダ / Platycerium", keys: ["Platycerium", "ビカクシダ", "コウモリラン"] },
  { id: "7114659", name: "ベゴニア / Begonia", keys: ["Begonia", "ベゴニア"] },
  { id: "6382098", name: "アグラオネマ / Aglaonema", keys: ["Aglaonema", "アグラオネマ"] },
  { id: "6382104", name: "ジュエルオーキッド / Jewel Orchid", keys: ["Jewel Orchid", "ジュエルオーキッド", "Macodes", "マコデス"] },
  { id: "6820321", name: "観葉植物の土", keys: ["土", "用土", "培養土", "SOIL", "ソイル", "HYDRO MINERAL", "ハイドロ"] },
  { id: "7318231", name: "SISHICRAFT｜Leather Botanical", keys: ["SISHICRAFT", "レザー", "革", "キーホルダー", "しおり"] },
];

export async function GET(request: NextRequest) {
  const q = (request.nextUrl.searchParams.get("q") || "").slice(0, 80);
  const includeSoldOut = request.nextUrl.searchParams.get("soldout") === "1";
  const articles = getAllPosts().map((p) => ({
    path: `/${p.category}/${p.slug}`,
    title: p.title,
    description: p.description,
    image: p.image,
  }));
  const result = searchAll(q, { products: await loadShopProducts(), categories: CATEGORIES, articles, aliases }, { includeSoldOut });
  return NextResponse.json(result, {
    headers: { ...shopCorsHeaders(request.headers.get("origin")), "Cache-Control": "public, s-maxage=300, stale-while-revalidate=600" },
  });
}
