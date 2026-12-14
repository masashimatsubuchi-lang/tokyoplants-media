import { Post } from "@/lib/posts";
import { getAuthorForPost } from "@/lib/authors";
import { getCategoryBySlug } from "@/lib/categories";

export default function ArticleJsonLd({ post, siteUrl = "https://media.tokyoplants.com" }: { post: Post; siteUrl?: string }) {
  const author = getAuthorForPost(post);
  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "Article",
    headline: post.title,
    description: post.description,
    author: {
      "@type": "Person",
      name: author.name,
      url: `${siteUrl}/author/${author.slug}`,
    },
    datePublished: post.date,
    dateModified: post.updated ?? post.date,
    image: post.image
      ? post.image.startsWith("http")
        ? post.image
        : `${siteUrl}${post.image}`
      : undefined,
    publisher: {
      "@type": "Organization",
      name: "tokyoplants",
      logo: { "@type": "ImageObject", url: `${siteUrl}/images/tokyoplants-logo.png`, width: 600, height: 600 },
    },
    mainEntityOfPage: {
      "@type": "WebPage",
      "@id": `${siteUrl}/${post.category}/${post.slug}`,
    },
  };

  // 検索結果にサイト内の階層（トップ › カテゴリ › 記事）を出すためのパンくず（2026-12-14）。
  // 画面上のパンくず（ArticleDetail）と同じ3段にそろえる。
  const category = getCategoryBySlug(post.category);
  const breadcrumb = {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: [
      { "@type": "ListItem", position: 1, name: "トップ", item: `${siteUrl}/` },
      { "@type": "ListItem", position: 2, name: category?.name ?? post.category, item: `${siteUrl}/${post.category}` },
      { "@type": "ListItem", position: 3, name: post.title, item: `${siteUrl}/${post.category}/${post.slug}` },
    ],
  };

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
      />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(breadcrumb) }}
      />
    </>
  );
}
