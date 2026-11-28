"use client";

import Link from "next/link";
import type { ReactNode } from "react";
import { ArrowLeft } from "reicon-react/icons/ArrowLeft";
import { ArrowRight } from "reicon-react/icons/ArrowRight";

import { UiIcon } from "@/components/ui/icon";

export interface KeepReadingPost {
  slug: string;
  title: string;
  description: string;
}

export interface KeepReadingProps {
  previous?: KeepReadingPost;
  next?: KeepReadingPost;
  lang?: string;
}

function KeepReadingCard({
  post,
  label,
  icon,
  lang,
}: {
  post: KeepReadingPost;
  label: string;
  icon: ReactNode;
  lang: string;
}) {
  return (
    <Link
      href={`/${lang}/blog/${post.slug}`}
      className="group flex h-full flex-col gap-3 rounded-lg bg-card p-6 no-underline transition-colors hover:bg-accent/70 focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none"
    >
      <div className="flex items-center gap-1 text-sm font-medium text-muted-foreground">
        {icon}
        <span>{label}</span>
      </div>
      <h3 className="line-clamp-2 text-lg/snug font-semibold text-foreground transition-colors group-hover:text-primary">
        {post.title}
      </h3>
      <p className="line-clamp-2 text-sm/6 text-muted-foreground">
        {post.description}
      </p>
    </Link>
  );
}

export function KeepReading({ previous, next, lang = "en" }: KeepReadingProps) {
  if (!previous && !next) {
    return null;
  }

  return (
    <section className="mt-20 space-y-6">
      <h2 className="text-2xl font-semibold tracking-tight">Keep Reading</h2>
      <div className="grid gap-6 md:grid-cols-2">
        {previous ? (
          <KeepReadingCard
            post={previous}
            label="Previous"
            icon={<UiIcon icon={ArrowLeft} />}
            lang={lang}
          />
        ) : null}
        {next ? (
          <KeepReadingCard
            post={next}
            label="Next"
            icon={<UiIcon icon={ArrowRight} />}
            lang={lang}
          />
        ) : null}
      </div>
    </section>
  );
}
