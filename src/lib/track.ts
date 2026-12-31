// gtag.js（layout.tsx で読み込む G-xxxx）へ直接イベントを送る。
// GTM／サーバーサイドタグを通さないのは、sGTM の 503 で GTM 経由のイベントが欠損した経緯があるため
// （詳しくは ClickTracker.tsx の冒頭）。
//
// transport_type: "beacon" … ページを離れる直前のイベントが捨てられにくいように付けている（2026-12-23）。
// ⚠️ 効果は確認できていない。GA4 の自動計測（外部リンクの click）に対して記録できている割合は、
// スマホで Amazon 57→65%・ショップ 49→63%（12/16〜22 と 12/24〜30 の比較、件数が少なく誤差の範囲）、
// PC は改善なし。取りこぼしの原因は未特定。クリックの量は自動計測の click で見て、
// ec_click / amazon_click は記事や場所どうしの比較に使う。
export function trackEvent(name: string, params: Record<string, string>) {
  if (typeof window === "undefined") return;
  if (typeof window.gtag === "function") {
    window.gtag("event", name, { ...params, transport_type: "beacon" });
    return;
  }
  // gtag がまだ無い（読み込み前・ブロック時）場合は dataLayer に積んでおく
  window.dataLayer = window.dataLayer || [];
  window.dataLayer.push({ event: name, ...params });
}
