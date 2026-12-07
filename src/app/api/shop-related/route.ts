import { NextRequest, NextResponse } from "next/server";
import { loadShopProducts, shopCorsHeaders } from "@/lib/shopProducts";

/**
 * ショップの植物ページの「RELATED ITEMS」を差し替えるためのおすすめ。GET /api/shop-related?id=168265343
 * BASE の関連商品は選び方を指定できず、植物のページに鉢やギフトが混ざるため（2026-12-08 オーナー指示）。
 * ルール: 在庫ありの植物だけ・見ている株は除く・同じ属を優先し、その中は価格が近い順。
 * 同じ属が足りなければ、次に土（I'm original SOIL）を入れる（2026-12-08 オーナー指示）。それでも足りなければ他の属の株を価格が近い順で埋める。
 */

const PLANT = /[｜|│]\s*観葉植物\s*$/;
const SOIL_ID = 99620939;

function cleanName(name: string): string {
  return name.replace(/^\s*[【<][^】>]*[】>]\s*/, "").trim();
}

function genusOf(name: string): string {
  return (cleanName(name).split(/[\s｜|│]/)[0] || "").toLowerCase();
}

export async function GET(request: NextRequest) {
  const id = Number(request.nextUrl.searchParams.get("id"));
  const limit = Math.min(Number(request.nextUrl.searchParams.get("limit")) || 3, 6);
  const headers = { ...shopCorsHeaders(request.headers.get("origin")), "Cache-Control": "public, s-maxage=300, stale-while-revalidate=600" };
  const products = await loadShopProducts();
  const self = products.find((p) => p.id === id);
  if (!self || !PLANT.test(self.name)) return NextResponse.json({ items: [] }, { headers });

  const genus = genusOf(self.name);
  const price = self.price ?? 0;
  const ranked = products
    .filter((p) => p.id !== id && p.available && PLANT.test(p.name))
    .map((p) => ({ p, same: genusOf(p.name) === genus, gap: Math.abs((p.price ?? 0) - price) }))
    .sort((a, b) => Number(b.same) - Number(a.same) || a.gap - b.gap || b.p.id - a.p.id);
  const soil = products.find((p) => p.id === SOIL_ID && p.available);
  const picks = [
    ...ranked.filter((r) => r.same).map((r) => ({ p: r.p, from: false })),
    ...(soil ? [{ p: soil, from: true }] : []),
    ...ranked.filter((r) => !r.same).map((r) => ({ p: r.p, from: false })),
  ];
  const items = picks.slice(0, limit).map(({ p, from }) => ({
    id: p.id,
    name: cleanName(p.name).split(/[｜|│]/)[0].trim(),
    price: p.price,
    from,
    image: p.image,
  }));
  return NextResponse.json({ items }, { headers });
}
