import { MetadataRoute } from "next";
import { getAllPosts, PostMeta } from "@/lib/posts";
import { getAllAuthors, DEFAULT_AUTHOR_SLUG } from "@/lib/authors";

const siteUrl = "https://media.tokyoplants.com";

const CATEGORY_PATHS = ["guide", "soil", "research", "review", "species"] as const;
// 更新日が記事から決められないページ。lastmod は付けない（毎回「今」を申告すると、Googleがサイトマップの日付全体を信用しなくなるため。2026-12-23）
const OTHER_PATHS = ["/app", "/about", "/contact", "/items", "/journal"] as const;

function parseDate(value: string): Date | undefined {
  const d = new Date(value);
  return Number.isNaN(d.getTime()) ? undefined : d;
}

const modified = (post: PostMeta) => parseDate(post.updated ?? post.date);

function latest(posts: PostMeta[]): Date | undefined {
  let max: Date | undefined;
  for (const p of posts) {
    const d = modified(p);
    if (d && (!max || d > max)) max = d;
  }
  return max;
}

export default function sitemap(): MetadataRoute.Sitemap {
  const posts = getAllPosts();

  // トップと一覧ページは、載っている記事のうち最も新しい公開日・更新日を lastmod にする
  const homeEntry: MetadataRoute.Sitemap = [
    { url: `${siteUrl}/`, lastModified: latest(posts), changeFrequency: "daily", priority: 1 },
  ];
  const categoryEntries: MetadataRoute.Sitemap = CATEGORY_PATHS.map((c) => ({
    url: `${siteUrl}/${c}`,
    lastModified: latest(posts.filter((p) => p.category === c)),
    changeFrequency: "daily",
    priority: 0.85,
  }));
  const otherEntries: MetadataRoute.Sitemap = OTHER_PATHS.map((path) => ({
    url: `${siteUrl}${path}`,
    changeFrequency: "weekly",
    priority: 0.85,
  }));

  const postEntries: MetadataRoute.Sitemap = posts.map((post) => ({
    url: `${siteUrl}/${post.category}/${post.slug}`,
    lastModified: modified(post),
    changeFrequency: "monthly",
    priority: ["soil", "species"].includes(post.category) ? 0.8 : 0.7,
  }));

  const authorEntries: MetadataRoute.Sitemap = getAllAuthors().map((author) => ({
    url: `${siteUrl}/author/${author.slug}`,
    lastModified: latest(posts.filter((p) => (p.authorId ?? DEFAULT_AUTHOR_SLUG) === author.slug)),
    changeFrequency: "weekly",
    priority: 0.6,
  }));

  return [...homeEntry, ...categoryEntries, ...otherEntries, ...postEntries, ...authorEntries];
}
