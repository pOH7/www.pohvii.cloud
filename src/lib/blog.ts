import { getCollection, type CollectionEntry } from "astro:content";
import readingTime from "reading-time";

import type { SupportedLang } from "./i18n";
import { getCanonicalSlug, normalizePostId } from "./post-id";
import { matchesTagSlug, toTagSlug } from "./tag-slug";

export const BLOG_POSTS_PER_PAGE = 10;

export interface BlogPost {
  entry: CollectionEntry<"blog">;
  lang: SupportedLang;
  sourceSlug: string;
  slug: string;
  id: string;
  title: string;
  description: string;
  date: Date;
  isoDate: string;
  displayDate: string;
  lastModified?: Date;
  updatedLabel?: string;
  author: string;
  category: string;
  tags: string[];
  image: string;
  video?: string;
  readTime: string;
  rawBody: string;
}

export interface TagInfo {
  name: string;
  slug: string;
  count: number;
}

export interface TagCluster {
  id: string;
  title: { en: string; zh: string };
  tags: TagInfo[];
}

function normalizeLocalImage(value?: string): string {
  if (!value) return "";
  const trimmed = value.trim();
  return trimmed.startsWith("/") ? trimmed : "";
}

function formatIsoDate(date: Date): string {
  const year = date.getUTCFullYear();
  const month = String(date.getUTCMonth() + 1).padStart(2, "0");
  const day = String(date.getUTCDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

function formatReadableDate(date: Date, lang: SupportedLang): string {
  return date.toLocaleDateString(lang === "zh" ? "zh-CN" : "en-US", {
    year: "numeric",
    month: "short",
    day: "numeric",
    timeZone: "UTC",
  });
}

function toBlogPost(
  entry: CollectionEntry<"blog">,
  lang: SupportedLang
): BlogPost {
  const sourceSlug = entry.id
    .replace(new RegExp(`^${lang}/`), "")
    .replace(/\.(mdx?|MDX?)$/, "");
  const title = entry.data.title.trim() || sourceSlug;
  const id = normalizePostId(entry.data.id);
  const slug = getCanonicalSlug(title, id);
  const rawBody = entry.body ?? "";
  const isoDate = formatIsoDate(entry.data.date);
  const displayDate = formatReadableDate(entry.data.date, lang);
  const lastModified = entry.data.lastModified;
  const updatedLabel = lastModified
    ? lang === "zh"
      ? `更新于 ${formatReadableDate(lastModified, lang)}`
      : `Updated ${formatReadableDate(lastModified, lang)}`
    : undefined;

  return {
    entry,
    lang,
    sourceSlug,
    slug,
    id,
    title,
    description: entry.data.description.trim(),
    date: entry.data.date,
    isoDate,
    displayDate,
    ...(lastModified ? { lastModified } : {}),
    ...(updatedLabel ? { updatedLabel } : {}),
    author: entry.data.author || "Léon Zhang",
    category: entry.data.category || "Engineering",
    tags: entry.data.tags,
    image: normalizeLocalImage(entry.data.image),
    ...(entry.data.video ? { video: entry.data.video } : {}),
    readTime: readingTime(rawBody).text,
    rawBody,
  };
}

export async function getPostsByLang(lang: SupportedLang): Promise<BlogPost[]> {
  const entries = await getCollection("blog", (entry) =>
    entry.id.startsWith(`${lang}/`)
  );

  return entries
    .map((entry) => toBlogPost(entry, lang))
    .sort((a, b) => b.date.getTime() - a.date.getTime());
}

export async function getAllTags(lang: SupportedLang): Promise<TagInfo[]> {
  const posts = await getPostsByLang(lang);
  const counts = new Map<
    string,
    { name: string; slug: string; count: number }
  >();

  for (const post of posts) {
    for (const rawTag of post.tags) {
      const slug = toTagSlug(rawTag);
      if (!slug) continue;
      const key = slug.toLowerCase();
      const existing = counts.get(key);
      if (existing) {
        existing.count += 1;
      } else {
        counts.set(key, { name: rawTag, slug, count: 1 });
      }
    }
  }

  return Array.from(counts.values()).sort(
    (a, b) => b.count - a.count || a.name.localeCompare(b.name)
  );
}

const DOMAIN_MATCHERS: Array<{
  id: string;
  title: { en: string; zh: string };
  keywords: RegExp;
}> = [
  {
    id: "infra",
    title: { en: "Infrastructure & Cloud", zh: "基础设施与云原生" },
    keywords:
      /kubernetes|k3s|devops|proxmox|virtualization|network|home lab|docker|fluxcd|gitops|traefik|wireguard|vmware|linux|nginx|container|vpn|cloudflare|homelab/i,
  },
  {
    id: "web",
    title: { en: "Web & Architecture", zh: "Web 与架构设计" },
    keywords:
      /web|next\.js|react|typescript|javascript|seo|html|css|pwa|architecture|object storage|file upload|lenis|smooth|performance|image|imgproxy|hls|ffmpeg|plyr|video|url|favicon|theme|view transition/i,
  },
  {
    id: "systems",
    title: { en: "Systems, Security & JVM", zh: "系统、安全与 JVM" },
    keywords:
      /security|java|jvm|spring|auth|password|opaque|crypto|algorithm|data structure|database|postgres|mysql|fail2ban|iptables|concurrency|thread|gc|lifecycle|bean|classloader|computer science/i,
  },
];

export function groupTagsIntoClusters(tags: TagInfo[]): TagCluster[] {
  const buckets = new Map<string, TagInfo[]>([
    ["infra", []],
    ["web", []],
    ["systems", []],
    ["tooling", []],
  ]);

  for (const tag of tags) {
    const matched = DOMAIN_MATCHERS.find((domain) =>
      domain.keywords.test(tag.name)
    );
    const key = matched ? matched.id : "tooling";
    buckets.get(key)?.push(tag);
  }

  return [
    {
      id: "infra",
      title: { en: "Infrastructure & Cloud", zh: "基础设施与云原生" },
      tags: buckets.get("infra") ?? [],
    },
    {
      id: "web",
      title: { en: "Web & Architecture", zh: "Web 与架构设计" },
      tags: buckets.get("web") ?? [],
    },
    {
      id: "systems",
      title: { en: "Systems, Security & JVM", zh: "系统、安全与 JVM" },
      tags: buckets.get("systems") ?? [],
    },
    {
      id: "tooling",
      title: { en: "Tooling & Automation", zh: "工具链与自动化" },
      tags: buckets.get("tooling") ?? [],
    },
  ].filter((cluster) => cluster.tags.length > 0);
}

export function getPostsByTag(posts: BlogPost[], tagSlug: string): BlogPost[] {
  return posts.filter((post) =>
    post.tags.some((tag) => matchesTagSlug(tag, tagSlug))
  );
}

export function getAdjacentPosts(
  posts: BlogPost[],
  currentSlug: string
): { previous?: BlogPost; next?: BlogPost } {
  const idx = posts.findIndex((p) => p.slug === currentSlug);
  if (idx === -1) return {};
  return {
    ...(idx > 0 ? { previous: posts[idx - 1] } : {}),
    ...(idx < posts.length - 1 ? { next: posts[idx + 1] } : {}),
  };
}

export function getRelatedPosts(
  posts: BlogPost[],
  current: BlogPost,
  limit = 2
): BlogPost[] {
  const currentTags = new Set(current.tags.map((t) => t.toLowerCase()));
  return posts
    .filter((p) => p.slug !== current.slug)
    .map((p) => {
      const overlap = p.tags.reduce(
        (acc, t) => acc + (currentTags.has(t.toLowerCase()) ? 1 : 0),
        0
      );
      return { post: p, overlap };
    })
    .sort(
      (a, b) =>
        b.overlap - a.overlap || b.post.date.getTime() - a.post.date.getTime()
    )
    .slice(0, limit)
    .map((item) => item.post);
}
