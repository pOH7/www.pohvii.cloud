"use client";

import Link from "next/link";
import { Tag } from "reicon-react/icons/Tag";

import { UiIcon } from "@/components/ui/icon";

interface TagData {
  name: string;
  count: number;
}

interface StatsFooterProps {
  tags: TagData[];
  lang: string;
}

export function StatsFooter({ tags, lang }: StatsFooterProps) {
  if (tags.length === 0) {
    return null;
  }

  const totalArticles = tags.reduce((sum, tag) => sum + tag.count, 0);
  const avgPerTag =
    tags.length > 0 ? Math.round(totalArticles / tags.length) : 0;

  return (
    <footer className="border-t border-border/60 px-6 py-16 md:px-8">
      <div className="mx-auto w-full max-w-5xl space-y-12">
        <div className="grid grid-cols-1 gap-8 text-sm md:grid-cols-3">
          <div className="space-y-1">
            <div className="text-3xl font-semibold text-foreground tabular-nums">
              {tags.length}
            </div>
            <p className="text-muted-foreground">Total Tags</p>
          </div>

          <div className="space-y-1">
            <div className="text-3xl font-semibold text-foreground tabular-nums">
              {totalArticles}
            </div>
            <p className="text-muted-foreground">Total Articles</p>
          </div>

          <div className="space-y-1">
            <div className="text-3xl font-semibold text-foreground tabular-nums">
              {avgPerTag}
            </div>
            <p className="text-muted-foreground">Avg per Tag</p>
          </div>
        </div>

        <Link
          href={`/${lang}/blog`}
          className="inline-flex items-center gap-2 text-sm font-medium text-primary no-underline transition-opacity hover:opacity-80"
        >
          Browse all articles
          <UiIcon icon={Tag} />
        </Link>
      </div>
    </footer>
  );
}
