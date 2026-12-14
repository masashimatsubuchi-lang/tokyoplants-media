import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  images: {
    // 2026-09-06: Vercel Image Optimizationの利用上限超過（402 OPTIMIZED_IMAGE_REQUEST_PAYMENT_REQUIRED）で
    // サイト全体の画像が表示不能になったための緊急停止措置。プランアップグレードまたは月次リセット後に解除を検討。
    unoptimized: true,
    remotePatterns: [
      { protocol: "https", hostname: "images.unsplash.com" },
      { protocol: "https", hostname: "plus.unsplash.com" },
      { protocol: "https", hostname: "images.pexels.com" },
      { protocol: "https", hostname: "baseec-img-mng.akamaized.net" },
    ],
  },
  async headers() {
    // 2026-11-15: public/ の画像は既定で max-age=0 になり、記事を開くたびにブラウザが
    // 1枚ずつサーバーへ確認しに来ていた（Vercelのリクエスト数に毎回加算される）。
    // ブラウザに7日間保存させる。同じファイル名のまま画像を差し替えると最大7日は古い画像が
    // 見えるので、差し替えるときはファイル名を変える。
    const weekCache = [{ key: "Cache-Control", value: "public, max-age=604800, stale-while-revalidate=86400" }];
    return [
      { source: "/images/:path*", headers: weekCache },
      { source: "/characters/:path*", headers: weekCache },
      { source: "/videos/:path*", headers: weekCache },
      // /shop/ は BASE ショップが読み込む pages.js があり、更新をすぐ反映させたいので対象外
      // iOSのUniversal Link（Green Collectionのともだち招待）で必須。
      // Appleのクローラは Content-Type: application/json 以外を受け付けず、
      // 拡張子なしファイルはNextの静的配信だと text/plain になってしまうため明示する。
      {
        source: "/.well-known/apple-app-site-association",
        headers: [{ key: "Content-Type", value: "application/json" }],
      },
    ];
  },
  async redirects() {
    return [
      // 2026-12-14 同じテーマの記事を統合（Googleが片方しか登録していなかったため）
      { source: "/species/monstera-deliciosa", destination: "/guide/monstera-care", permanent: true },
      { source: "/species/pothos-epipremnum-aureum", destination: "/guide/pothos-care", permanent: true },
      { source: "/guide/umbellata-care", destination: "/species/ficus-umbellata", permanent: true },
      { source: "/species/zamioculcas-raven", destination: "/research/zamioculcas-raven-color-science", permanent: true },
      { source: "/soil/hydroculture-vs-soil", destination: "/soil/hydroponics-vs-hydroculture", permanent: true },
      { source: "/guide/houseplant-fertilizer-calendar", destination: "/research/houseplant-fertilizer-guide", permanent: true },
      { source: "/soil/bugs-in-houseplant-soil", destination: "/guide/types-of-soil-bugs-comparison", permanent: true },
      { source: "/guide/moss-pole-usage-guide", destination: "/review/moss-pole-guide", permanent: true },
      // 2026-06-28 commit 3553f09 でカテゴリ移動した記事の旧URLリダイレクト
      { source: "/guide/grow-light-electricity-cost", destination: "/research/grow-light-electricity-cost", permanent: true },
      { source: "/guide/houseplant-fertilizer-guide", destination: "/research/houseplant-fertilizer-guide", permanent: true },
      { source: "/guide/houseplant-grow-light-guide", destination: "/research/houseplant-grow-light-guide", permanent: true },
      { source: "/guide/food-waste-processor-comparison", destination: "/review/food-waste-processor-comparison", permanent: true },
      { source: "/guide/houseplant-pest-control-tools", destination: "/review/houseplant-pest-control-tools", permanent: true },
      { source: "/guide/platycerium-mounting-board-cork", destination: "/review/platycerium-mounting-board-cork", permanent: true },
      // 2026-07-06 重複記事統合に伴う旧URLリダイレクト
      { source: "/soil/houseplant-soil-smell-causes", destination: "/soil/soil-smell-causes", permanent: true },
      { source: "/soil/how-to-dispose-soil", destination: "/soil/how-to-dispose-houseplant-soil", permanent: true },
      { source: "/soil/soilless-houseplant-growing", destination: "/soil/growing-houseplants-without-soil", permanent: true },
      { source: "/guide/root-rot-recovery-complete-guide", destination: "/guide/root-rot-causes-and-recovery", permanent: true },
      { source: "/guide/summer-houseplant-care", destination: "/guide/summer-houseplant-care-guide", permanent: true },
      { source: "/guide/houseplant-sunburn-causes-and-recovery", destination: "/guide/sunburn-houseplants", permanent: true },
      // 2026-10-22 アンスリウムのguide/species重複を統合。同じ植物に2記事あり、
      // 「アンスリウムレガレ」(species 5.5位) と「アンスリウム レガレ」(guide 9.9位)
      // のようにスペースの有無だけが違うクエリで別々に出ていた。
      // 統合先は実績で決めた（対称性より流入を失わないことを優先）
      { source: "/species/anthurium-warocqueanum", destination: "/guide/anthurium-warocqueanum-care-guide", permanent: true },
      { source: "/guide/anthurium-warocqueanum-humidity-setup", destination: "/guide/anthurium-warocqueanum-care-guide", permanent: true },
      { source: "/guide/anthurium-regale-care-guide", destination: "/species/anthurium-regale", permanent: true },
      { source: "/guide/anthurium-crystallinum-care-guide", destination: "/species/anthurium-crystallinum", permanent: true },
      // 2026-10-27 「観葉植物 葉が黒くなる」で2記事が7位台を取り合っていたため統合。
      // 90日の表示が3倍・内部リンクの多い古いURLを残し、本文は新しい記事を土台にした
      { source: "/guide/black-leaves-causes", destination: "/guide/black-spots-wilting-leaves-checklist", permanent: true },
      // 2026-10-17 Search Consoleで404として検出されていたURL。綴り違い・旧命名で
      // 外部から参照されており、本来の記事に寄せる（いずれも表示1回・クリック0の軽微なもの）
      { source: "/guide/how-to_trim-roots-when-repotting", destination: "/guide/how-to-trim-roots-when-repotting", permanent: true },
      { source: "/guide/monstera-light", destination: "/guide/monstera-grow-light-guide", permanent: true },
      { source: "/guide/plant-not-repotting", destination: "/guide/plant-not-recovering-after-repotting", permanent: true },
      // 公開前に消したテスト記事。実体は無いがGoogleが拾っているのでカテゴリ一覧へ逃がす
      { source: "/soil/new-article", destination: "/soil", permanent: true },
      // 2026-10-04 soil記事のカニバリ統合。「観葉植物の土 おすすめ」系クエリで
      // repotting-soil-guide が上位を取る一方、商品リストを持つこちらは11位台で
      // 機能していなかったため、比較表を統合先へ移して1本にまとめた
      { source: "/soil/recommended-soil-for-houseplants", destination: "/soil/repotting-soil-guide", permanent: true },
      // 2026-09-09 「おすすめアイテム」ページ新設に伴う統合リダイレクト（内容重複によるカニバリ回避）
      { source: "/review/houseplant-tools-complete-guide", destination: "/items", permanent: true },
      // 2026-09-18 薄い記事・未実施の検証記事の統合に伴う旧URLリダイレクト
      { source: "/soil/basic-soil-mix", destination: "/soil/how-to-mix-soil-for-houseplants", permanent: true },
      { source: "/research/pot-size-and-root-growth", destination: "/guide/choosing-pot-size-for-repotting", permanent: true },
      { source: "/research/soil-drying-speed-by-pot-material", destination: "/guide/soil-not-drying-causes", permanent: true },
      { source: "/research/grow-light-distance-and-growth-response", destination: "/research/houseplant-grow-light-guide", permanent: true },
      { source: "/guide/spring-pest-prevention-houseplants", destination: "/guide/march-houseplant-care-reset", permanent: true },
      { source: "/guide/spring-repotting-checklist-march-april", destination: "/guide/best-time-to-repot-houseplants", permanent: true },
    ];
  },
};

export default nextConfig;
