import { NextRequest, NextResponse } from "next/server";
import { loadShopProducts, shopCorsHeaders } from "@/lib/shopProducts";

/**
 * ショップTOPの「NEW（入荷したばかりの、植物たち。）」用。GET /api/shop-new?limit=8
 * BASE のテーマがTOPに渡す商品は一部だけで、販売中の植物が6株しか出ず PC の4列で空きマスができていた（2026-12-14 オーナー指示）。
 * ルール: 在庫ありの植物だけ・新しい出品（商品IDが大きい方）から順に。
 */

const PLANT = /[｜|│]\s*観葉植物\s*$/;

function cleanName(name: string): string {
  return name.replace(/^\s*[【<][^】>]*[】>]\s*/, "").trim();
}

export async function GET(request: NextRequest) {
  const limit = Math.min(Number(request.nextUrl.searchParams.get("limit")) || 8, 12);
  const headers = { ...shopCorsHeaders(request.headers.get("origin")), "Cache-Control": "public, s-maxage=300, stale-while-revalidate=600" };
  const products = await loadShopProducts();
  const items = products
    .filter((p) => p.available && PLANT.test(p.name))
    .sort((a, b) => b.id - a.id)
    .slice(0, limit)
    .map((p) => ({ id: p.id, name: cleanName(p.name).split(/[｜|│]/)[0].trim(), price: p.price, image: p.image }));
  return NextResponse.json({ items }, { headers });
}
