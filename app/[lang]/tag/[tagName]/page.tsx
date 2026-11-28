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

export default async function TagPage(
  props: PageProps<"/[lang]/tag/[tagName]">
) {
  const { lang, tagName } = await props.params;
  const decodedTagParam = decodeURIComponent(tagName);

  const allPosts = getAllPostsWithIds(lang);
  const taggedPosts = allPosts.filter((post) =>
    post.tags.some((tag) => matchesTagSlug(tag, decodedTagParam))
  );

  if (taggedPosts.length === 0) {
    notFound();
  }

  const displayTagName = resolveTagDisplayName(
    taggedPosts.flatMap((post) => post.tags),
    decodedTagParam
  );
  const tagSlug = toTagSlug(displayTagName);

  const totalPages = Math.ceil(taggedPosts.length / POSTS_PER_PAGE);
  const currentPage = 1;
  const paginatedPosts = taggedPosts.slice(0, POSTS_PER_PAGE);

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
          title={`Articles about ${displayTagName}`}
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
                    href="#"
                    className="pointer-events-none opacity-50"
                  />
                </PaginationItem>

                {Array.from({ length: Math.min(totalPages, 5) }, (_, i) => {
                  const pageNumber = i + 1;
                  return (
                    <PaginationItem key={pageNumber}>
                      <PaginationLink
                        href={
                          pageNumber === 1
                            ? `/${lang}/tag/${encodeURIComponent(tagSlug)}`
                            : `/${lang}/tag/${encodeURIComponent(tagSlug)}/page/${pageNumber}`
                        }
                        isActive={currentPage === pageNumber}
                      >
                        {pageNumber}
                      </PaginationLink>
                    </PaginationItem>
                  );
                })}

                <PaginationItem>
                  <PaginationNext
                    href={
                      currentPage < totalPages
                        ? `/${lang}/tag/${encodeURIComponent(tagSlug)}/page/2`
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
  props: PageProps<"/[lang]/tag/[tagName]">
): Promise<Metadata> {
  const { lang, tagName } = await props.params;
  const decodedTagParam = decodeURIComponent(tagName);
  const allPosts = getAllPostsWithIds(lang);
  const displayTagName = resolveTagDisplayName(
    allPosts.flatMap((post) => post.tags),
    decodedTagParam
  );
  const encodedTagSlug = encodeURIComponent(toTagSlug(displayTagName));
  const description = `Discover all articles about ${displayTagName}. Learn about web development, programming, and more.`;

  return buildListingMetadata({
    title: `${displayTagName} Articles`,
    description,
    canonicalPath: `/${lang}/tag/${encodedTagSlug}/`,
    alternates: buildLanguageAlternates(
      supportedLangs,
      (supportedLang) => `/${supportedLang}/tag/${encodedTagSlug}/`
    ),
    image: "/og-blog.svg",
    twitterImage: "/twitter-blog.svg",
  });
}

export function generateStaticParams() {
  const params: { lang: string; tagName: string }[] = [];
  for (const lang of supportedLangs) {
    const allPosts = getAllPostsWithIds(lang);
    const seenSlugs = new Set<string>();
    for (const post of allPosts) {
      for (const tag of post.tags) {
        const slug = toTagSlug(tag);
        if (!slug || seenSlugs.has(slug.toLowerCase())) continue;
        seenSlugs.add(slug.toLowerCase());
        params.push({ lang, tagName: slug });
      }
    }
  }
  return params;
}
