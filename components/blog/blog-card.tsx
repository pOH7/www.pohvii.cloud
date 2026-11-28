"use client";

import Image from "next/image";
import Link from "next/link";
import { ArrowRight } from "reicon-react/icons/ArrowRight";

import { UiIcon } from "@/components/ui/icon";
import { toTagSlug } from "@/lib/tag-slug";

interface BlogCardProps {
  slug: string;
  title: string;
  description: string;
  image: string;
  date: string;
  lastModified?: string;
  readTime?: string;
  tags: string[];
  lang: string;
  index?: number;
  layout?: "grid" | "list";
}

export function BlogCard({
  slug,
  title,
  description,
  image,
  date,
  lastModified,
  readTime,
  tags,
  lang,
  index = 0,
  layout = "grid",
}: BlogCardProps) {
  const isListLayout = layout === "list";
  const displayDate = lastModified ? `Updated ${lastModified}` : date;
  const hasImage = Boolean(image);

  return (
    <article
      data-index={index}
      className={`group flex h-full flex-col gap-6 rounded-lg bg-card p-6 transition-colors hover:bg-accent/60 md:p-8 ${
        isListLayout && hasImage ? "md:flex-row md:items-start" : ""
      }`}
    >
      {image ? (
        <div
          className={`shrink-0 overflow-hidden rounded-md ${
            isListLayout
              ? "aspect-video md:aspect-square md:w-48"
              : "aspect-video"
          }`}
        >
          <Image
            src={image}
            alt={title}
            width={isListLayout ? 400 : 800}
            height={isListLayout ? 400 : 400}
            className="size-full object-cover"
            unoptimized
          />
        </div>
      ) : null}

      <div className="flex min-w-0 flex-1 flex-col gap-4">
        <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-sm text-muted-foreground">
          <span>{displayDate}</span>
          {readTime ? <span>{readTime}</span> : null}
        </div>

        <h2 className="text-xl/snug font-semibold tracking-tight text-foreground">
          <Link
            href={`/${lang}/blog/${slug}`}
            className="no-underline transition-colors hover:text-primary focus-visible:rounded-sm focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none"
          >
            {title}
          </Link>
        </h2>

        <p className="line-clamp-3 text-sm/6 text-muted-foreground">
          {description}
        </p>

        <div className="mt-auto flex flex-wrap items-center justify-between gap-4 pt-2">
          <div className="flex flex-wrap gap-3">
            {tags.map((tag) => (
              <Link
                key={tag}
                href={`/${lang}/tag/${encodeURIComponent(toTagSlug(tag))}`}
                className="text-sm text-muted-foreground no-underline transition-colors hover:text-foreground focus-visible:rounded-sm focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none"
              >
                #{tag}
              </Link>
            ))}
          </div>

          <Link
            href={`/${lang}/blog/${slug}`}
            className="inline-flex items-center gap-1 text-sm font-medium text-primary no-underline transition-opacity sm:opacity-0 sm:group-focus-within:opacity-100 sm:group-hover:opacity-100"
          >
            Read article
            <UiIcon icon={ArrowRight} />
          </Link>
        </div>
      </div>
    </article>
  );
}
