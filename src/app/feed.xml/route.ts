import { getAllPosts, PostMeta } from "@/lib/posts";
import { categories } from "@/lib/categories";

// 新着・更新記事のフィード（RSS 2.0）。2026-12-23追加。
// Googleはサイトマップに加えてRSS/Atomも新しいURLの発見に使う。サイトマップは全件で大きいのに対し、
// フィードは新しい記事だけなので取りに来る間隔が短くなりやすい。公開・更新のたびに WebSub のハブにも知らせる（.github/workflows/indexnow.yml）
export const dynamic = "force-static";

const siteUrl = "https://media.tokyoplants.com";
const HUB = "https://pubsubhubbub.appspot.com/";
const LIMIT = 50;

const esc = (s: string) =>
  s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;").replace(/'/g, "&apos;");

const time = (p: PostMeta) => {
  const t = new Date(p.updated ?? p.date).getTime();
  return Number.isNaN(t) ? 0 : t;
};

export function GET() {
  const posts = [...getAllPosts()].sort((a, b) => time(b) - time(a)).slice(0, LIMIT);
  const categoryName = (slug: string) => categories.find((c) => c.slug === slug)?.name ?? slug;
  const lastBuild = posts.length ? new Date(time(posts[0])).toUTCString() : new Date(0).toUTCString();

  const items = posts
    .map((p) => {
      const url = `${siteUrl}/${p.category}/${p.slug}`;
      return [
        "    <item>",
        `      <title>${esc(p.title)}</title>`,
        `      <link>${url}</link>`,
        `      <guid isPermaLink="true">${url}</guid>`,
        `      <description>${esc(p.description ?? "")}</description>`,
        `      <category>${esc(categoryName(p.category))}</category>`,
        // 更新した記事も拾われるよう、pubDate は更新日（なければ公開日）
        `      <pubDate>${new Date(time(p)).toUTCString()}</pubDate>`,
        "    </item>",
      ].join("\n");
    })
    .join("\n");

  const xml = `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom">
  <channel>
    <title>tokyoplants media</title>
    <link>${siteUrl}/</link>
    <description>観葉植物の育て方、土・用土の選び方、植物図鑑、用品レビュー。新着と更新した記事</description>
    <language>ja</language>
    <lastBuildDate>${lastBuild}</lastBuildDate>
    <atom:link href="${siteUrl}/feed.xml" rel="self" type="application/rss+xml" />
    <atom:link href="${HUB}" rel="hub" />
${items}
  </channel>
</rss>
`;
  return new Response(xml, {
    headers: { "Content-Type": "application/rss+xml; charset=utf-8" },
  });
}
