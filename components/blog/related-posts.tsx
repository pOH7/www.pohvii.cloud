"use client";

import Image from "next/image";
import Link from "next/link";
import { ArrowRight } from "reicon-react/icons/ArrowRight";

import { UiIcon } from "@/components/ui/icon";

export interface BlogPost {
  slug: string;
  title: string;
  description: string;
  image: string;
  date: string;
  lastModified?: string;
  readTime: string;
  category: string;
  tags: string[];
}

export interface RelatedPostsProps {
  posts: BlogPost[];
  lang?: string;
  maxPosts?: number;
}

export function RelatedPosts({
  posts,
  lang = "en",
  maxPosts = 2,
}: RelatedPostsProps) {
  const displayPosts = posts.slice(0, maxPosts);

  if (displayPosts.length === 0) {
    return null;
  }

  return (
    <section className="mt-20 space-y-6">
      <h2 className="text-2xl font-semibold tracking-tight">Related Posts</h2>
      <div className="grid gap-6 md:grid-cols-2">
        {displayPosts.map((post) => {
          const displayDate = post.lastModified
            ? `Updated ${post.lastModified}`
            : post.date;

          return (
            <article
              key={post.slug}
              className="group flex flex-col overflow-hidden rounded-lg bg-card transition-colors hover:bg-accent/70"
            >
              {post.image ? (
                <div className="aspect-video overflow-hidden">
                  <Image
                    src={post.image}
                    alt={post.title}
                    width={400}
                    height={200}
                    className="size-full object-cover"
                    unoptimized
                  />
                </div>
              ) : null}
              <div className="flex flex-1 flex-col gap-3 p-6">
                <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-sm text-muted-foreground">
                  <span>{displayDate}</span>
                  <span>{post.readTime}</span>
                </div>

                <h3 className="text-lg/snug font-semibold text-foreground">
                  <Link
                    href={`/${lang}/blog/${post.slug}`}
                    className="no-underline transition-colors hover:text-primary focus-visible:rounded-sm focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none"
                  >
                    {post.title}
                  </Link>
                </h3>

                <p className="line-clamp-2 text-sm/6 text-muted-foreground">
                  {post.description}
                </p>

                <div className="mt-auto pt-2">
                  <Link
                    href={`/${lang}/blog/${post.slug}`}
                    className="inline-flex items-center gap-1 text-sm font-medium text-primary no-underline transition-opacity sm:opacity-0 sm:group-focus-within:opacity-100 sm:group-hover:opacity-100"
                  >
                    Read more
                    <UiIcon icon={ArrowRight} />
                  </Link>
                </div>
              </div>
            </article>
          );
        })}
      </div>
    </section>
  );
}
