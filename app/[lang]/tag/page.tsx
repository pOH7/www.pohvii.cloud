import type { Metadata } from "next";

import Tag from "@/components/blog/tag";
import { getAllTags } from "@/lib/blog";
import { supportedLangs } from "@/lib/i18n";
import { buildLanguageAlternates, buildListingMetadata } from "@/lib/seo";
import { toTagSlug } from "@/lib/tag-slug";

export default async function TagsPage(props: PageProps<"/[lang]/tag">) {
  const { lang } = await props.params;
  const tags = getAllTags(lang);

  return (
    <section
      className="mx-auto flex max-w-5xl flex-col gap-12 px-6 py-20 md:px-8 md:py-28"
      aria-labelledby="tags-page-title"
    >
      <h1
        id="tags-page-title"
        className="max-w-3xl text-4xl/tight font-semibold tracking-tight md:text-5xl/tight"
      >
        All <span className="text-muted-foreground">#</span>tags used on
        articles across the site
      </h1>

      {tags.length === 0 ? (
        <div className="py-12 text-center">
          <p className="text-base text-muted-foreground">
            No tags found. Check back later!
          </p>
        </div>
      ) : (
        <div className="flex flex-wrap gap-3">
          {tags.map((tag) => (
            <Tag
              key={`tag-cloud-${tag.name}`}
              href={`/${lang}/tag/${encodeURIComponent(toTagSlug(tag.name))}/`}
              count={tag.count}
            >
              {tag.name}
            </Tag>
          ))}
        </div>
      )}
    </section>
  );
}

export async function generateMetadata(
  props: PageProps<"/[lang]/tag">
): Promise<Metadata> {
  const { lang } = await props.params;
  const description =
    "Browse all topics and categories. Discover articles organized by tags and explore content that interests you.";

  return buildListingMetadata({
    title: "All Tags",
    description,
    canonicalPath: `/${lang}/tag/`,
    alternates: buildLanguageAlternates(
      supportedLangs,
      (supportedLang) => `/${supportedLang}/tag/`
    ),
    image: "/og-blog.svg",
    twitterImage: "/twitter-blog.svg",
  });
}

export function generateStaticParams() {
  return supportedLangs.map((lang) => ({ lang }));
}
