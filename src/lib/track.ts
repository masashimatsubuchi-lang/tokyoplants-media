// gtag.js（layout.tsx で読み込む G-xxxx）へ直接イベントを送る。
// GTM／サーバーサイドタグを通さないのは、sGTM の 503 で GTM 経由のイベントが欠損した経緯があるため
// （詳しくは ClickTracker.tsx の冒頭）。
//
// transport_type: "beacon" … リンクを押した直後に同じタブでページが切り替わると、通常の送信は
// 途中で捨てられる。2026-11-25〜12-22 は GA4 の自動計測（外部リンクの click）と比べて、
// スマホで約4割（PCで約1.5割）の ec_click / amazon_click が記録されていなかった。
// beacon で送るとページを離れても送信が続く（Google の外部リンク計測の例と同じ指定）。
// ⚠️ 2026-12-23 以降はクリック数が跳ね上がるので、前後比較は GA4 の自動計測 click で行う。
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
