"use client";

import Link from "next/link";
import { ArrowRight } from "reicon-react/icons/ArrowRight";

import { UiIcon } from "@/components/ui/icon";
import { toTagSlug } from "@/lib/tag-slug";

interface TagLinksFooterProps {
  allTags: string[];
  lang: string;
}

export function TagLinksFooter({ allTags, lang }: TagLinksFooterProps) {
  return (
    <footer className="border-t border-border/60 px-6 py-16 md:px-8 md:py-20">
      <div className="mx-auto w-full max-w-5xl space-y-8">
        <div className="space-y-2">
          <h3 className="text-lg font-semibold text-foreground">
            More great resources
          </h3>
          <p className="text-sm text-muted-foreground">
            Browse topic pages to find related articles.
          </p>
        </div>

        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          {allTags.map((tag) => (
            <Link
              key={tag}
              href={`/${lang}/tag/${encodeURIComponent(toTagSlug(tag))}/`}
              className="w-fit text-sm text-muted-foreground no-underline transition-colors hover:text-primary focus-visible:rounded-sm focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none"
            >
              Articles about {tag}
            </Link>
          ))}
        </div>

        <div className="pt-4">
          <Link
            href={`/${lang}/tag/`}
            className="inline-flex items-center gap-1 text-sm font-medium text-primary no-underline transition-opacity hover:opacity-80 focus-visible:rounded-sm focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none"
          >
            Browse all topics
            <UiIcon icon={ArrowRight} />
          </Link>
        </div>
      </div>
    </footer>
  );
}
