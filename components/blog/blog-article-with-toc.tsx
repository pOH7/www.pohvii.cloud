"use client";

import { useLenis } from "lenis/react";
import Link from "next/link";
import { useRef, memo, type RefObject } from "react";
import { ArrowLeft } from "reicon-react/icons/ArrowLeft";

import { Button } from "@/components/ui/button";
import { UiIcon } from "@/components/ui/icon";
import { useReadingProgress } from "@/hooks/use-reading-progress";

import { ArticleHeader } from "./article-header";
import { type BlogArticleProps } from "./blog-article";
import { GiscusComments } from "./giscus-comments";
import { RelatedPosts } from "./related-posts";
import { TableOfContents } from "./table-of-contents";

export function BlogArticleWithTOC({
  post,
  relatedPosts = [],
  lang = "en",
  children,
}: BlogArticleProps) {
  const contentRef = useRef<HTMLDivElement>(null);
  const lenis = useLenis();

  const scrollToComments = () => {
    const commentsSection = document.getElementById("comments");
    if (commentsSection) {
      const computed = window.getComputedStyle(commentsSection);
      const parsed = parseFloat(
        (computed.scrollMarginTop as unknown as string) || "0"
      );
      const headerOffset = Number.isFinite(parsed) && parsed >= 0 ? parsed : 96;
      const targetTop = Math.max(
        0,
        window.scrollY +
          commentsSection.getBoundingClientRect().top -
          headerOffset
      );

      if (lenis) {
        lenis.scrollTo(targetTop, {
          duration: 1.2,
        });
        return;
      }

      window.scrollTo({ top: targetTop });
    }
  };

  return (
    <div className="min-h-screen overflow-x-clip bg-background text-foreground">
      <div className="mx-auto w-full max-w-6xl px-6 pt-12 pb-6 md:px-8 md:pt-16">
        <Button asChild variant="ghost" size="sm" className="-ml-3">
          <Link href={`/${lang}/blog`}>
            <UiIcon icon={ArrowLeft} />
            Back to Blog
          </Link>
        </Button>
      </div>

      <div className="mx-auto mb-8 w-full max-w-6xl px-6 md:px-8">
        <ArticleHeader
          title={post.title}
          description={post.description}
          image={post.image}
          {...(post.video && { video: post.video })}
          date={post.date}
          {...(post.lastModified && { lastModified: post.lastModified })}
          readTime={post.readTime}
          author={post.author}
          category={post.category}
          tags={post.tags}
          lang={lang}
          onScrollToComments={scrollToComments}
        />
      </div>

      <div className="mx-auto flex w-full max-w-6xl items-start gap-12 px-6 md:px-8">
        <MemoizedBlogArticle contentRef={contentRef}>
          {children}
        </MemoizedBlogArticle>

        <MemoizedArticleTOC contentRef={contentRef} />
      </div>

      <div className="mx-auto w-full max-w-6xl px-6 md:px-8">
        <div id="comments" className="scroll-mt-24">
          <GiscusComments term={post.id} />
        </div>
      </div>

      <div className="mx-auto w-full max-w-6xl px-6 pb-28 md:px-8">
        <RelatedPosts posts={relatedPosts} lang={lang} maxPosts={2} />
      </div>
    </div>
  );
}

interface BlogArticleContentProps {
  contentRef: RefObject<HTMLDivElement | null>;
  children?: BlogArticleProps["children"];
}

function BlogArticleContent({ contentRef, children }: BlogArticleContentProps) {
  return (
    <article className="max-w-[72ch] min-w-0 flex-1">
      <div ref={contentRef} className="blog-article-content mb-16">
        {children}
      </div>
    </article>
  );
}

interface ArticleTOCProps {
  contentRef: RefObject<HTMLDivElement | null>;
}

function ArticleTOC({ contentRef }: ArticleTOCProps) {
  const { activeSection, tocItems, scrollToSection } =
    useReadingProgress(contentRef);

  return (
    <TableOfContents
      items={tocItems}
      activeSection={activeSection}
      onItemClick={scrollToSection}
    />
  );
}

const MemoizedBlogArticle = memo(BlogArticleContent);
const MemoizedArticleTOC = memo(ArticleTOC);

export const MemoizedBlogArticleWithTOC = memo(BlogArticleWithTOC);
