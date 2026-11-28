"use client";

import Image from "next/image";
import Link from "next/link";
import { ChatRound } from "reicon-react/icons/ChatRound";
import { Play } from "reicon-react/icons/Play";

import { Button } from "@/components/ui/button";
import { UiIcon } from "@/components/ui/icon";
import { toTagSlug } from "@/lib/tag-slug";

import { MemoizedCopyMarkdownButton } from "./copy-markdown-button";

export interface ArticleHeaderProps {
  title: string;
  description: string;
  image: string;
  video?: string;
  date: string;
  lastModified?: string;
  readTime: string;
  author: string;
  category: string;
  tags: string[];
  lang?: string;
  onScrollToComments?: () => void;
  onCopyMarkdown?: () => Promise<boolean>;
}

export function ArticleHeader({
  title,
  description,
  image,
  video,
  date,
  lastModified,
  readTime,
  author,
  category,
  tags,
  lang = "en",
  onScrollToComments,
  onCopyMarkdown,
}: ArticleHeaderProps) {
  const hasMedia = Boolean(video || image);

  return (
    <>
      <header className="space-y-6 pb-8">
        <div className="flex flex-wrap items-center gap-x-4 gap-y-2 text-sm text-muted-foreground">
          <span>{category}</span>
          <span>{date}</span>
          {lastModified ? <span>{`Updated ${lastModified}`}</span> : null}
          <span>{readTime}</span>
          <span>{author}</span>
        </div>

        <h1 className="max-w-4xl text-3xl/tight font-semibold tracking-tight md:text-4xl/tight">
          {title}
        </h1>

        <p className="max-w-3xl text-base/7 text-muted-foreground md:text-lg/8">
          {description}
        </p>

        <div className="flex flex-wrap items-center justify-between gap-4 pt-2">
          <div className="flex flex-wrap gap-2">
            {tags.map((tag) => (
              <Link
                key={tag}
                href={`/${lang}/tag/${encodeURIComponent(toTagSlug(tag))}`}
                className="rounded-sm bg-card px-3 py-1 text-sm text-muted-foreground no-underline transition-colors hover:bg-accent hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none"
              >
                #{tag}
              </Link>
            ))}
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <Button variant="secondary" size="sm" onClick={onScrollToComments}>
              <UiIcon icon={ChatRound} />
              Comments
            </Button>
            <MemoizedCopyMarkdownButton
              {...(onCopyMarkdown ? { onCopy: onCopyMarkdown } : {})}
            />
          </div>
        </div>
      </header>

      {hasMedia && (
        <div className="group relative mb-12 aspect-video overflow-hidden rounded-lg border border-border">
          {video ? (
            <div className="relative size-full">
              <video
                src={video}
                {...(image ? { poster: image } : {})}
                controls
                muted
                className="size-full object-cover"
                preload="metadata"
              >
                <track kind="captions" />
                Your browser does not support the video tag.
              </video>
              <div className="pointer-events-none absolute inset-0 flex items-center justify-center bg-black/15 opacity-0 transition-opacity group-hover:opacity-100">
                <span className="inline-flex size-12 items-center justify-center rounded-full bg-background/80 text-foreground backdrop-blur-sm">
                  <UiIcon icon={Play} />
                </span>
              </div>
            </div>
          ) : image ? (
            <Image
              src={image}
              alt={title}
              width={1200}
              height={600}
              className="size-full object-cover"
              priority
              unoptimized
            />
          ) : null}
        </div>
      )}
    </>
  );
}
