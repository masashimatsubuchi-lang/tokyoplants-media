"use client";

import { useEffect, useState } from "react";
import Link from "@/components/Link";
import { usePathname } from "next/navigation";
import { useAmazonSaleActive } from "@/components/AmazonSale";

const DISMISS_KEY = "app-promo-banner-dismissed";

export default function AppPromoBanner() {
  const [visible, setVisible] = useState(false);
  // アプリのLP（/app）では同じApp Store導線が主役なので、このバナーは邪魔にしかならない。
  // トップ（/）もページ中ほどにアプリの紹介欄（AppShowcase）があり二重になるので出さない（2026-10-28）。
  const pathname = usePathname();
  // Amazonのセール期間中は出さない（もとはセールの帯に譲るため。帯は 2026-11-28 に廃止。
  // アプリの帯も10/1〜11/28のクリックは5回と少なく、セール後に出し続けるかはオーナー確認中）
  const saleActive = useAmazonSaleActive();
  const hidden = pathname === "/app" || pathname === "/" || saleActive;

  useEffect(() => {
    try {
      if (localStorage.getItem(DISMISS_KEY) !== "1") {
        setVisible(true);
      }
    } catch {
      setVisible(true);
    }
  }, []);

  if (!visible || hidden) return null;

  const dismiss = () => {
    setVisible(false);
    try {
      localStorage.setItem(DISMISS_KEY, "1");
    } catch {
      // localStorage unavailable — banner will simply reappear next visit
    }
  };

  return (
    <div className="relative flex items-center justify-center gap-2 bg-emerald-800 px-3 py-2 text-white sm:gap-3 sm:px-4">
      <p className="min-w-0 truncate text-[12px] sm:text-[13px]">
        <span className="mr-1.5">🌱</span>
        <span className="sm:hidden">アプリで植物との毎日をもっと楽しく</span>
        <span className="hidden sm:inline">植物との毎日がちょっと楽しくなるアプリ、はじめました。</span>
      </p>
      {/* App Storeへ直リンクしないこと。アプリ内ブラウザではAppleが返す
          itms-appss:// のリダイレクトを処理できず、タップしても何も起きない。
          /app を経由させ、そこで対策済みのボタンを押してもらう。 */}
      <Link
        href="/app?ch=media_banner"
        className="shrink-0 whitespace-nowrap rounded-full bg-white px-3 py-1 text-[11px] font-semibold text-emerald-800 hover:bg-emerald-50 transition-colors"
      >
        無料ダウンロード
      </Link>
      <button
        type="button"
        onClick={dismiss}
        aria-label="バナーを閉じる"
        className="shrink-0 rounded-full p-1 text-white/70 hover:text-white transition-colors"
      >
        <svg className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth={2} viewBox="0 0 24 24" aria-hidden="true">
          <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
        </svg>
      </button>
    </div>
  );
}
