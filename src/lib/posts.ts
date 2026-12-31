import fs from "fs";
import path from "path";
import matter from "gray-matter";
import { remark } from "remark";
import remarkGfm from "remark-gfm";
// CommonMarkの強調判定はCJKと相性が悪く、`札幌が**-6.4℃**` のように
// `**` の直後が約物だと太字にならず `**` が本文に出てしまう（2026-09-27発見、124記事246箇所）。
// 強調が誤ってネストされて別の語が太字になるケースもあったため、CJK対応の拡張を通す。
import remarkCjkFriendly from "remark-cjk-friendly";
import html from "remark-html";
import { CategorySlug } from "./categories";
import { annotateSoldOutHydro, withoutSoldOutHydro } from "./hydroStock";

const contentDirectory = path.join(process.cwd(), "content");

export interface BaseProduct {
  title: string;
  url: string;
  image?: string;
  price?: string;
}

export interface AmazonProduct {
  title: string;
  asin?: string;
  url?: string;
  image?: string;
  price?: string;
  note?: string;
}

export interface PostMeta {
  slug: string;
  category: CategorySlug;
  title: string;
  description: string;
  date: string;
  updated?: string;
  author: string;
  /** src/lib/authors.tsのキー。未指定なら既定の著者にフォールバックする */
  authorId?: string;
  image?: string;
  genus?: string;
  tags?: string[];
  relatedSlugs?: string[]; // "category/slug" 形式
  baseProducts?: BaseProduct[];
  amazonProducts?: AmazonProduct[];
  hideAmazonBlock?: boolean;
  /** 記事下のアプリCTAに出す、その記事の文脈に沿った一言。未設定の記事にはCTAを出さない */
  appCta?: string;
  /**
   * まとめ（ハブ）記事が、配下の記事を自動で一覧表示するための設定。
   * 記事が増えても手でリンクを足す必要がないようにする。
   */
  hubIndex?: HubIndexConfig;
  /**
   * 同じ検索意図を奪い合いやすい姉妹記事。冒頭に「読み分け」ナビを出す。
   * 自分自身を含めてもよい（現在地として太字表示される）。
   */
  siblings?: SiblingRef[];
}

export interface HubIndexConfig {
  /** 見出し。未指定なら「この記事から探せる関連記事」 */
  title?: string;
  /** 表示するグループ。match は slug（"category/slug"）に対する正規表現 */
  groups: { label: string; match: string; exclude?: string[] }[];
}

export interface SiblingRef {
  slug: string;
  /** その記事の役割（「育て方の実務」「品種の基本情報」など） */
  role: string;
}

export interface Post extends PostMeta {
  contentHtml: string;
}

/**
 * カテゴリ別の記事メタのキャッシュ。
 *
 * ⚠️ これを外すとVercelのビルドが落ちる（2026-10-15）。
 * タグ一覧ページは `getAllTags()` + タグ数ぶんの `getPostsByTag()` を呼ぶため、
 * 1ページ描画するだけで全記事スキャンが681回・gray-matterのパースが38万回走っていた。
 * ローカルは11ワーカーで通っていたが、Vercelのビルドは1ワーカーで、
 * `/tags` と `/tag/[tag]` が「60秒を超えた」として3回リトライのうえ失敗していた。
 *
 * content配下はビルド時にもランタイムにも書き換わらないので、プロセス内で使い回してよい。
 */
const postsByCategoryCache = new Map<CategorySlug, PostMeta[]>();

export function getPostsByCategory(category: CategorySlug): PostMeta[] {
  const cached = postsByCategoryCache.get(category);
  if (cached) return cached;

  const dir = path.join(contentDirectory, category);
  if (!fs.existsSync(dir)) return [];

  const filenames = fs.readdirSync(dir).filter((f) => f.endsWith(".md"));

  const posts = filenames.map((filename) => {
    const slug = filename.replace(/\.md$/, "");
    const filePath = path.join(dir, filename);
    const fileContents = fs.readFileSync(filePath, "utf8");
    const { data } = matter(fileContents);

    return {
      slug,
      category,
      title: data.title ?? slug,
      description: data.description ?? "",
      date: data.date ?? "",
      updated: data.updated,
      author: data.author ?? "",
      authorId: data.authorId,
      image: data.image,
      genus: data.genus,
      hubIndex: data.hubIndex,
      siblings: data.siblings,
      tags: data.tags,
      relatedSlugs: data.relatedSlugs,
      baseProducts: data.baseProducts && withoutSoldOutHydro(data.baseProducts as BaseProduct[]),
      amazonProducts: data.amazonProducts,
      hideAmazonBlock: data.hideAmazonBlock,
      appCta: data.appCta,
    } satisfies PostMeta;
  });

  const sorted = posts.sort((a, b) => (a.date > b.date ? -1 : 1));
  postsByCategoryCache.set(category, sorted);
  return sorted;
}

const ALL_CATEGORIES: CategorySlug[] = ["guide", "soil", "research", "review", "species"];

let allPostsCache: PostMeta[] | null = null;

export function getAllPosts(): PostMeta[] {
  if (allPostsCache) return allPostsCache;
  allPostsCache = ALL_CATEGORIES.flatMap((c) => getPostsByCategory(c)).sort((a, b) =>
    a.date > b.date ? -1 : 1
  );
  return allPostsCache;
}

/** authorId未指定の記事はDEFAULT_AUTHOR_SLUGの記事として扱う（src/lib/authors.ts参照） */
export function getPostsByAuthor(authorSlug: string, defaultAuthorSlug: string): PostMeta[] {
  return getAllPosts().filter((post) => (post.authorId ?? defaultAuthorSlug) === authorSlug);
}

export async function getPostBySlug(category: CategorySlug, slug: string): Promise<Post | null> {
  const filePath = path.join(contentDirectory, category, `${slug}.md`);
  if (!fs.existsSync(filePath)) return null;

  const fileContents = fs.readFileSync(filePath, "utf8");
  const { data, content } = matter(fileContents);

  const processedContent = await remark().use(remarkGfm).use(remarkCjkFriendly).use(html, { sanitize: false }).process(content);
  const contentHtml = annotateSoldOutHydro(processedContent.toString());

  return {
    slug,
    category,
    title: data.title ?? slug,
    description: data.description ?? "",
    date: data.date ?? "",
    updated: data.updated,
    author: data.author ?? "",
    authorId: data.authorId,
    image: data.image,
    genus: data.genus,
    hubIndex: data.hubIndex,
    siblings: data.siblings,
    tags: data.tags,
    relatedSlugs: data.relatedSlugs,
    baseProducts: data.baseProducts && withoutSoldOutHydro(data.baseProducts as BaseProduct[]),
    amazonProducts: data.amazonProducts,
    hideAmazonBlock: data.hideAmazonBlock,
    appCta: data.appCta,
    contentHtml,
  };
}

/**
 * relatedSlugs ("category/slug" 形式) から PostMeta を解決する
 */
export function resolveRelatedPosts(relatedSlugs: string[]): PostMeta[] {
  const allPosts = getAllPosts();
  return relatedSlugs
    .map((ref) => {
      const [cat, slug] = ref.split("/");
      return allPosts.find((p) => p.category === cat && p.slug === slug);
    })
    .filter((p): p is PostMeta => p !== undefined);
}

/**
 * 同カテゴリの他の記事を取得（自身を除く、最大4件）
 */
export function getSameCategoryPosts(category: CategorySlug, excludeSlug: string, limit = 4): PostMeta[] {
  return getPostsByCategory(category)
    .filter((p) => p.slug !== excludeSlug)
    .slice(0, limit);
}

/**
 * タグから記事一覧を取得
 */
/** タグ→記事の索引。タグ一覧ページがタグ数ぶん全記事を走査しないよう一度だけ作る */
let postsByTagCache: Map<string, PostMeta[]> | null = null;

function getPostsByTagIndex(): Map<string, PostMeta[]> {
  if (postsByTagCache) return postsByTagCache;
  const index = new Map<string, PostMeta[]>();
  for (const post of getAllPosts()) {
    for (const tag of post.tags ?? []) {
      const bucket = index.get(tag);
      if (bucket) bucket.push(post);
      else index.set(tag, [post]);
    }
  }
  postsByTagCache = index;
  return index;
}

export function getPostsByTag(tag: string): PostMeta[] {
  return getPostsByTagIndex().get(tag) ?? [];
}

/**
 * 全記事からユニークなタグ一覧を取得
 */
export function getAllTags(): string[] {
  return Array.from(getPostsByTagIndex().keys()).sort();
}

/**
 * 属ページの slug から、その属に属する品種記事を取得
 * 例: "genus-anthurium" → genus "anthurium" を持つ種ページ一覧
 */
export function getSpeciesByGenus(genusSlug: string): PostMeta[] {
  const genusKey = genusSlug.replace("genus-", "");
  return getPostsByCategory("species")
    .filter((p) => !p.slug.startsWith("genus-") && p.genus === genusKey);
}


/**
 * hubIndex の match（slug に対する正規表現）にあてはまる記事を返す。
 * 記事を追加しただけでハブ側の一覧に載るようにするための関数。
 */
export function getPostsForHubIndex(
  config: HubIndexConfig,
  selfSlug: string,
): { label: string; posts: PostMeta[] }[] {
  const all = ALL_CATEGORIES.flatMap((c) => getPostsByCategory(c));
  const used = new Set<string>([selfSlug]);
  return config.groups.map((g) => {
    const re = new RegExp(g.match);
    const posts = all
      .filter((p) => {
        const key = `${p.category}/${p.slug}`;
        if (used.has(key)) return false;
        if (g.exclude?.includes(key)) return false;
        return re.test(key);
      })
      .sort((a, b) => a.title.localeCompare(b.title, "ja"));
    for (const p of posts) used.add(`${p.category}/${p.slug}`);
    return { label: g.label, posts };
  });
}
