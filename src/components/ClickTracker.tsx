"use client";

import { useEffect } from "react";
import { usePathname } from "next/navigation";
import { trackEvent as send } from "@/lib/track";

// EC・Amazon・Green Collection への導線クリックと、キャラクター注釈の表示を
// GTM／サーバーサイドタグに依存せず、直接 gtag.js（layout.tsx で読み込む G-xxxx）へ送る。
//
// 背景: 2026-09-14 以降、sGTM エンドポイントの 503 で GTM 経由の click / scroll などの
// 拡張計測イベントだけが一律に欠損し、EC クリック率が判定不能になった。
// page_view は直接 gtag 経由で無傷だったため、KPI に使うイベントも同じ経路に載せる。
//
// イベント名と主なパラメータ:
//   ec_click            { placement, link_path, article_slug }   tokyoplants.com（media以外）への遷移
//   amazon_click        { asin, placement, article_slug }         amazon.co.jp への遷移
//   gc_lp_click         { channel, article_slug }                 /app への内部遷移（?ch= がチャネル）
//   character_note_view { character, note_type, article_slug }   注釈が画面に50%以上入った時に1回
//   home_variant_select { placement }                             トップの自社商品カードで色・容量を選んだ時（CollectionCard が送る）
//   contact_submit      { placement }                             問い合わせフォームの送信成功（ContactForm が送る。placement＝種別）
//   amazon_menu_open / amazon_middle_click / ec_menu_open / ec_middle_click
//                       { asin, link_path, placement, article_slug }
//                       Amazon・EC へのリンクを click 以外で開こうとした操作（2026-11-30 追加）。
//                       menu＝contextmenu（右クリック・Android の長押しメニュー）、middle＝中ボタンの auxclick。
//                       GA4 に新しいカスタムディメンションを足さずに集計できるよう、種類と開き方はイベント名で分ける。
//                       メニューを開いただけで開かなかった場合も数えるので「開いた回数」ではなく上限の目安。
//                       amazon_click が Amazon アソシエイトのクリック数の約4割しかない原因を切り分けるため、
//                       既存の ec_click / amazon_click とは別の名前にして数字を混ぜない。iOS Safari の長押しは
//                       contextmenu が出ないため、ここでも数えられない
//
// placement は各コンポーネントが URL に付ける utm_content（inline / bottom / shop-banner）を
// そのまま使う。付いていないリンク（本文中のテキストリンク等）は "text"。

const CHARACTER_NOTE_SELECTOR = "[data-character-note]";

function articleSlug(): string {
  return window.location.pathname.replace(/\/$/, "") || "/";
}

function handleClick(e: MouseEvent) {
  const target = e.target as Element | null;
  const anchor = target?.closest?.("a[href]") as HTMLAnchorElement | null;
  if (!anchor) return;

  let url: URL;
  try {
    url = new URL(anchor.href, window.location.href);
  } catch {
    return;
  }
  const host = url.hostname;

  // tokyoplants EC（media サブドメインは除く）
  if (host === "www.tokyoplants.com" || host === "tokyoplants.com") {
    send("ec_click", {
      placement: url.searchParams.get("utm_content") || "text",
      link_path: url.pathname,
      article_slug: articleSlug(),
    });
    return;
  }

  // Amazon
  if (host.endsWith("amazon.co.jp") || host.endsWith("amzn.to") || host.endsWith("amzn.asia")) {
    const asin = url.pathname.match(/\/dp\/([A-Z0-9]{10})/)?.[1] || "";
    // placement はトップページの棚など、リンク側が data-placement で名乗った掲載場所
    send("amazon_click", { asin, placement: anchor.dataset.placement || "text", article_slug: articleSlug() });
    return;
  }

  // Green Collection LP（内部リンク）。App Store 直リンクは AppStoreButton 側の app_store_click が担当
  if (host === window.location.hostname && url.pathname === "/app") {
    send("gc_lp_click", {
      channel: url.searchParams.get("ch") || "unknown",
      article_slug: articleSlug(),
    });
  }
}

function outboundInfo(anchor: HTMLAnchorElement) {
  let url: URL;
  try {
    url = new URL(anchor.href, window.location.href);
  } catch {
    return null;
  }
  const host = url.hostname;
  if (host === "www.tokyoplants.com" || host === "tokyoplants.com") {
    return { type: "ec", params: { asin: "", link_path: url.pathname, placement: url.searchParams.get("utm_content") || "text" } };
  }
  if (host.endsWith("amazon.co.jp") || host.endsWith("amzn.to") || host.endsWith("amzn.asia")) {
    const asin = url.pathname.match(/\/dp\/([A-Z0-9]{10})/)?.[1] || "";
    return { type: "amazon", params: { asin, link_path: url.pathname, placement: anchor.dataset.placement || "text" } };
  }
  return null;
}

function handleAltOpen(e: MouseEvent) {
  // auxclick は中ボタン（button 1）だけ。右ボタンの auxclick は contextmenu と重複するので数えない
  if (e.type === "auxclick" && e.button !== 1) return;
  const anchor = (e.target as Element | null)?.closest?.("a[href]") as HTMLAnchorElement | null;
  if (!anchor) return;
  const info = outboundInfo(anchor);
  if (!info) return;
  const how = e.type === "contextmenu" ? "menu_open" : "middle_click";
  send(`${info.type}_${how}`, { ...info.params, article_slug: articleSlug() });
}

export default function ClickTracker() {
  // App Router のクライアント遷移でも注釈を観測し直すため pathname に依存させる
  const pathname = usePathname();

  useEffect(() => {
    document.addEventListener("click", handleClick, true);
    document.addEventListener("auxclick", handleAltOpen, true);
    document.addEventListener("contextmenu", handleAltOpen, true);

    // キャラクター注釈の表示計測（要素ごとに1回だけ）
    let observer: IntersectionObserver | null = null;
    if ("IntersectionObserver" in window) {
      observer = new IntersectionObserver(
        (entries) => {
          for (const entry of entries) {
            if (!entry.isIntersecting) continue;
            const el = entry.target as HTMLElement;
            send("character_note_view", {
              character: el.dataset.character || "",
              note_type: el.dataset.noteType || "",
              article_slug: articleSlug(),
            });
            observer?.unobserve(el);
          }
        },
        { threshold: 0.5 }
      );
      document.querySelectorAll(CHARACTER_NOTE_SELECTOR).forEach((el) => observer?.observe(el));
    }

    return () => {
      document.removeEventListener("click", handleClick, true);
      document.removeEventListener("auxclick", handleAltOpen, true);
      document.removeEventListener("contextmenu", handleAltOpen, true);
      observer?.disconnect();
    };
  }, [pathname]);

  return null;
}
