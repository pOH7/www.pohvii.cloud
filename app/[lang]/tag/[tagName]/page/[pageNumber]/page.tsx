import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Tag } from "reicon-react/icons/Tag";

import { AnimatedSectionHeader } from "@/components/blog/animated-section-header";
import { BlogCard } from "@/components/blog/blog-card";
import { TagLinksFooter } from "@/components/footer";
import { Badge } from "@/components/ui/badge";
import { UiIcon } from "@/components/ui/icon";
import {
  Pagination,
  PaginationContent,
  PaginationItem,
  PaginationLink,
  PaginationNext,
  PaginationPrevious,
} from "@/components/ui/pagination";
import { supportedLangs } from "@/lib/i18n";
import { getAllPostsWithIds } from "@/lib/self-healing-blog";
import { buildLanguageAlternates, buildListingMetadata } from "@/lib/seo";
import {
  matchesTagSlug,
  resolveTagDisplayName,
  toTagSlug,
} from "@/lib/tag-slug";

const POSTS_PER_PAGE = 10;

export default async function TagPaginationPage(
  props: PageProps<"/[lang]/tag/[tagName]/page/[pageNumber]">
) {
  const { lang, tagName, pageNumber } = await props.params;
  const decodedTagParam = decodeURIComponent(tagName);
  const currentPage = parseInt(pageNumber, 10);

  if (isNaN(currentPage) || currentPage < 1) {
    notFound();
  }

  const allPosts = getAllPostsWithIds(lang);
  const taggedPosts = allPosts.filter((post) =>
    post.tags.some((tag) => matchesTagSlug(tag, decodedTagParam))
  );

  if (taggedPosts.length === 0) {
    notFound();
  }

  const totalPages = Math.ceil(taggedPosts.length / POSTS_PER_PAGE);

  if (currentPage > totalPages) {
    notFound();
  }

  const displayTagName = resolveTagDisplayName(
    taggedPosts.flatMap((post) => post.tags),
    decodedTagParam
  );
  const tagSlug = toTagSlug(displayTagName);

  const paginatedPosts = taggedPosts.slice(
    (currentPage - 1) * POSTS_PER_PAGE,
    currentPage * POSTS_PER_PAGE
  );

  const allTags = Array.from(new Set(allPosts.flatMap((post) => post.tags)))
    .filter(Boolean)
    .filter((tag) => !matchesTagSlug(tag, decodedTagParam))
    .slice(0, 10);

  return (
    <div className="min-h-screen bg-background text-foreground">
      <section className="mx-auto w-full max-w-5xl px-6 pt-20 pb-12 md:px-8 md:pt-28">
        <div className="mb-6 flex items-center gap-2">
          <UiIcon icon={Tag} className="text-primary" />
          <Badge variant="secondary">{displayTagName}</Badge>
        </div>
        <AnimatedSectionHeader
          title={`Articles about ${displayTagName} - Page ${currentPage}`}
          subtitle={`${taggedPosts.length} article${taggedPosts.length !== 1 ? "s" : ""}`}
        />
      </section>

      <section className="mx-auto w-full max-w-5xl px-6 pb-20 md:px-8">
        <div className="space-y-6">
          {paginatedPosts.map((post, index) => (
            <BlogCard
              key={`${post.slug}-${currentPage}`}
              slug={post.slug}
              title={post.title}
              description={post.description}
              image={post.image}
              date={post.date}
              {...(post.lastModified && { lastModified: post.lastModified })}
              readTime={post.readTime}
              tags={post.tags.slice(0, 4)}
              lang={lang}
              index={index}
              layout="list"
            />
          ))}
        </div>

        {totalPages > 1 && (
          <div className="mt-16 flex justify-center">
            <Pagination>
              <PaginationContent>
                <PaginationItem>
                  <PaginationPrevious
                    href={
                      currentPage > 1
                        ? currentPage === 2
                          ? `/${lang}/tag/${encodeURIComponent(tagSlug)}`
                          : `/${lang}/tag/${encodeURIComponent(tagSlug)}/page/${currentPage - 1}`
                        : "#"
                    }
                    className={
                      currentPage === 1 ? "pointer-events-none opacity-50" : ""
                    }
                  />
                </PaginationItem>

                {Array.from({ length: Math.min(totalPages, 5) }, (_, i) => {
                  let pageNum;
                  if (totalPages <= 5) {
                    pageNum = i + 1;
                  } else if (currentPage <= 3) {
                    pageNum = i + 1;
                  } else if (currentPage >= totalPages - 2) {
                    pageNum = totalPages - 4 + i;
                  } else {
                    pageNum = currentPage - 2 + i;
                  }

                  return (
                    <PaginationItem key={pageNum}>
                      <PaginationLink
                        href={
                          pageNum === 1
                            ? `/${lang}/tag/${encodeURIComponent(tagSlug)}`
                            : `/${lang}/tag/${encodeURIComponent(tagSlug)}/page/${pageNum}`
                        }
                        isActive={currentPage === pageNum}
                      >
                        {pageNum}
                      </PaginationLink>
                    </PaginationItem>
                  );
                })}

                <PaginationItem>
                  <PaginationNext
                    href={
                      currentPage < totalPages
                        ? `/${lang}/tag/${encodeURIComponent(tagSlug)}/page/${currentPage + 1}`
                        : "#"
                    }
                    className={
                      currentPage === totalPages
                        ? "pointer-events-none opacity-50"
                        : ""
                    }
                  />
                </PaginationItem>
              </PaginationContent>
            </Pagination>
          </div>
        )}
      </section>

      <TagLinksFooter allTags={allTags} lang={lang} />
    </div>
  );
}

export async function generateMetadata(
  props: PageProps<"/[lang]/tag/[tagName]/page/[pageNumber]">
): Promise<Metadata> {
  const { lang, tagName, pageNumber: pageNumberStr } = await props.params;
  const decodedTagParam = decodeURIComponent(tagName);
  const allPosts = getAllPostsWithIds(lang);
  const displayTagName = resolveTagDisplayName(
    allPosts.flatMap((post) => post.tags),
    decodedTagParam
  );
  const encodedTagSlug = encodeURIComponent(toTagSlug(displayTagName));
  const pageNumber = parseInt(pageNumberStr, 10);
  const description = `Discover articles about ${displayTagName} - Page ${pageNumber}. Learn about web development, programming, and more.`;

  return buildListingMetadata({
    title: `${displayTagName} Articles - Page ${pageNumber}`,
    description,
    canonicalPath: `/${lang}/tag/${encodedTagSlug}/page/${pageNumber}/`,
    alternates: buildLanguageAlternates(
      supportedLangs,
      (supportedLang) =>
        `/${supportedLang}/tag/${encodedTagSlug}/page/${pageNumber}/`
    ),
    image: "/og-blog.svg",
    twitterImage: "/twitter-blog.svg",
  });
}

export function generateStaticParams() {
  const params: { lang: string; tagName: string; pageNumber: string }[] = [];
  for (const lang of supportedLangs) {
    const allPosts = getAllPostsWithIds(lang);
    const slugCounts = new Map<string, { slug: string; count: number }>();
    for (const post of allPosts) {
      for (const tag of post.tags) {
        const slug = toTagSlug(tag);
        if (!slug) continue;
        const key = slug.toLowerCase();
        const existing = slugCounts.get(key);
        if (existing) {
          existing.count += 1;
        } else {
          slugCounts.set(key, { slug, count: 1 });
        }
      }
    }
    for (const { slug, count } of slugCounts.values()) {
      const totalPages = Math.ceil(count / POSTS_PER_PAGE) || 1;
      for (let page = 2; page <= totalPages; page++) {
        params.push({
          lang,
          tagName: slug,
          pageNumber: String(page),
        });
      }
    }
  }
  if (params.length === 0) {
    const firstLang = supportedLangs[0];
    const firstTag = getAllPostsWithIds(firstLang)[0]?.tags[0];
    if (firstTag) {
      params.push({
        lang: firstLang,
        tagName: toTagSlug(firstTag),
        pageNumber: "1",
      });
    }
  }
  return params;
}
