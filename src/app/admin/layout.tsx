import type { Metadata } from "next";

// 手元の開発サーバーでだけ使う管理画面。本番では中身が出ないので検索結果に載せない（2026-12-23）
export const metadata: Metadata = { robots: { index: false, follow: false } };

export default function AdminLayout({ children }: { children: React.ReactNode }) {
  return children;
}
