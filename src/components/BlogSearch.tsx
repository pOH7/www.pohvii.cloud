import { useEffect, useMemo, useRef, useState } from "react";

export interface SearchablePost {
  slug: string;
  title: string;
  description: string;
  isoDate: string;
  updatedLabel?: string;
  readTime: string;
  category: string;
  tags: string[];
  image: string;
}

export interface SearchableTag {
  name: string;
  slug: string;
  count: number;
}

interface BlogSearchProps {
  lang: "en" | "zh";
  posts: SearchablePost[];
  tags: SearchableTag[];
  categories: string[];
  staticSummary: string;
}

const TAG_SUGGESTION_LIMIT = 6;
const POST_SUGGESTION_LIMIT = 3;

function toTagSlug(tag: string): string {
  return tag
    .trim()
    .replace(/[./\s]+/g, "-")
    .replace(/-+/g, "-")
    .replace(/^-|-$/g, "");
}

function dedupeTagTokens(tokens: string[]): string[] {
  const seen = new Set<string>();
  return tokens.filter((token) => {
    if (!token.startsWith("#")) return true;
    const key = token.toLowerCase();
    if (seen.has(key)) return false;
    seen.add(key);
    return true;
  });
}

export default function BlogSearch({
  lang,
  posts,
  tags,
  categories,
  staticSummary,
}: BlogSearchProps) {
  const [query, setQuery] = useState("");
  const [activeCategory, setActiveCategory] = useState("All");
  const [isSuggestionOpen, setIsSuggestionOpen] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);

  const trimmedQuery = query.trim();
  const normalizedQuery = trimmedQuery.toLowerCase();
  const queryTokens = normalizedQuery.split(/\s+/).filter(Boolean);
  const tagTerms = queryTokens
    .filter((token) => token.startsWith("#"))
    .map((token) => token.slice(1))
    .filter(Boolean);
  const textTerms = queryTokens.filter((token) => !token.startsWith("#"));
  const lastToken = queryTokens.at(-1) ?? "";
  const activeTagTerm = lastToken.startsWith("#") ? lastToken.slice(1) : "";
  const activeTextTerm = lastToken.startsWith("#") ? "" : lastToken;
  const isTagMode = tagTerms.length > 0;
  const shouldSuggestTags =
    activeTagTerm.length > 0 || trimmedQuery === "#" || !isTagMode;

  const tagSuggestions = useMemo(() => {
    if (!shouldSuggestTags) return [];
    if (activeTagTerm || trimmedQuery === "#") {
      return tags
        .filter((tag) =>
          activeTagTerm ? tag.name.toLowerCase().includes(activeTagTerm) : true
        )
        .slice(0, TAG_SUGGESTION_LIMIT);
    }
    if (!activeTextTerm) return [];
    return tags
      .filter((tag) => tag.name.toLowerCase().includes(activeTextTerm))
      .slice(0, TAG_SUGGESTION_LIMIT);
  }, [activeTagTerm, activeTextTerm, shouldSuggestTags, tags, trimmedQuery]);

  const filteredPosts = useMemo(() => {
    return posts.filter((post) => {
      if (activeCategory !== "All" && post.category !== activeCategory) {
        return false;
      }
      if (tagTerms.length === 0 && textTerms.length === 0) return true;

      const haystack = [
        post.title,
        post.description,
        post.category,
        ...post.tags,
      ]
        .join(" ")
        .toLowerCase();

      const matchesTags =
        tagTerms.length === 0 ||
        tagTerms.every((term) =>
          post.tags.some((tag) => tag.toLowerCase().includes(term))
        );
      const matchesText =
        textTerms.length === 0 ||
        textTerms.every((term) => haystack.includes(term));

      return matchesTags && matchesText;
    });
  }, [activeCategory, posts, tagTerms, textTerms]);

  const postSuggestions = useMemo(() => {
    if (textTerms.length === 0) return [];
    return filteredPosts.slice(0, POST_SUGGESTION_LIMIT);
  }, [filteredPosts, textTerms.length]);

  const isFiltering = trimmedQuery.length > 0 || activeCategory !== "All";
  const showSuggestions =
    isSuggestionOpen &&
    trimmedQuery.length > 0 &&
    (tagSuggestions.length > 0 || postSuggestions.length > 0);

  useEffect(() => {
    const staticContainer = document.querySelector<HTMLElement>(
      "[data-blog-static-list]"
    );
    if (staticContainer) {
      staticContainer.hidden = isFiltering;
    }
  }, [isFiltering]);

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (
        event.key === "/" &&
        !event.metaKey &&
        !event.ctrlKey &&
        !event.altKey &&
        document.activeElement?.tagName !== "INPUT" &&
        document.activeElement?.tagName !== "TEXTAREA"
      ) {
        event.preventDefault();
        inputRef.current?.focus();
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, []);

  const applyTagQuery = (tagName: string) => {
    const nextTagToken = `#${tagName}`;
    const tokens = query.split(/\s+/).filter(Boolean);
    let nextValue = nextTagToken;

    if (tokens.length > 0) {
      if (/\s$/.test(query)) {
        nextValue = dedupeTagTokens([...tokens, nextTagToken]).join(" ");
      } else {
        const nextTokens = [...tokens];
        const lastIndex = nextTokens.length - 1;
        if (nextTokens[lastIndex]?.startsWith("#")) {
          nextTokens[lastIndex] = nextTagToken;
        } else {
          nextTokens.push(nextTagToken);
        }
        nextValue = dedupeTagTokens(nextTokens).join(" ");
      }
    }

    setQuery(nextValue);
    setIsSuggestionOpen(false);
    window.requestAnimationFrame(() => {
      const input = inputRef.current;
      if (!input) return;
      input.focus();
      input.setSelectionRange(nextValue.length, nextValue.length);
    });
  };

  const resetFilters = () => {
    setQuery("");
    setActiveCategory("All");
    setIsSuggestionOpen(false);
  };

  const placeholder =
    lang === "zh" ? "搜索文章或 #标签" : "Search articles or #tag";

  return (
    <div className="space-y-6">
      <div className="relative">
        <label htmlFor="blog-index-search" className="relative block">
          <span className="sr-only">Search posts</span>
          <span
            aria-hidden="true"
            className="pointer-events-none absolute top-1/2 left-4 -translate-y-1/2 text-ink-muted"
          >
            <svg viewBox="0 0 24 24" fill="none" className="size-[18px]">
              <circle
                cx="11"
                cy="11"
                r="7"
                stroke="currentColor"
                strokeWidth="1.75"
              />
              <path
                d="M20 20L16.2 16.2"
                stroke="currentColor"
                strokeWidth="1.75"
                strokeLinecap="round"
              />
            </svg>
          </span>
          <input
            ref={inputRef}
            id="blog-index-search"
            type="search"
            value={query}
            onFocus={() => {
              if (trimmedQuery) setIsSuggestionOpen(true);
            }}
            onBlur={() => {
              window.setTimeout(() => setIsSuggestionOpen(false), 140);
            }}
            onChange={(event) => {
              const next = event.target.value;
              setQuery(next);
              setIsSuggestionOpen(next.trim().length > 0);
            }}
            placeholder={placeholder}
            aria-label="Search articles"
            className="w-full rounded-md border border-border bg-surface py-3.5 pr-28 pl-11 text-base text-ink transition-colors duration-150 placeholder:text-ink-muted focus:border-accent-text focus:outline-none"
          />
        </label>

        {trimmedQuery ? (
          <button
            type="button"
            onMouseDown={(event) => {
              event.preventDefault();
              resetFilters();
            }}
            className="absolute top-1/2 right-4 -translate-y-1/2 cursor-pointer text-sm font-medium text-ink-secondary transition-colors hover:text-ink"
          >
            {lang === "zh" ? "清除" : "Clear"}
          </button>
        ) : (
          <span
            aria-hidden="true"
            className="pointer-events-none absolute top-1/2 right-4 hidden -translate-y-1/2 font-mono text-sm text-ink-muted sm:inline"
          >
            Press / to search
          </span>
        )}

        {showSuggestions && (
          <div
            // oxlint-disable-next-line jsx-a11y/prefer-tag-over-role -- combobox suggestions mix tag buttons and post links
            role="listbox"
            aria-label="Search suggestions"
            className="absolute z-20 mt-2 w-full rounded-lg border border-border-strong bg-elevated p-2"
          >
            {tagSuggestions.length > 0 && (
              <div className={postSuggestions.length > 0 ? "mb-2" : ""}>
                {tagSuggestions.map((tag, index) => (
                  <button
                    key={tag.slug}
                    type="button"
                    aria-label={tag.name}
                    onMouseDown={(event) => {
                      event.preventDefault();
                      applyTagQuery(tag.name);
                    }}
                    className={`flex w-full cursor-pointer items-center justify-between rounded-md px-3 py-2 text-left font-mono text-sm transition-colors ${
                      index === 0
                        ? "bg-accent-subtle text-accent-text"
                        : "text-ink hover:bg-surface"
                    }`}
                  >
                    <span>#{tag.name}</span>
                    <span
                      aria-hidden="true"
                      className="text-ink-secondary tabular-nums"
                    >
                      {tag.count} {tag.count === 1 ? "article" : "articles"}
                    </span>
                  </button>
                ))}
              </div>
            )}

            {tagSuggestions.length > 0 && postSuggestions.length > 0 && (
              <div className="my-2 h-px w-full bg-border" />
            )}

            {postSuggestions.length > 0 && (
              <div className="space-y-0.5">
                {postSuggestions.map((post) => (
                  <a
                    key={post.slug}
                    href={`/${lang}/blog/${post.slug}/`}
                    className="flex items-center justify-between gap-4 rounded-md px-3 py-2 text-sm text-ink no-underline transition-colors hover:bg-surface"
                  >
                    <span className="truncate">{post.title}</span>
                    <span className="shrink-0 font-mono text-ink-muted tabular-nums">
                      {post.isoDate}
                    </span>
                  </a>
                ))}
              </div>
            )}
          </div>
        )}
      </div>

      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div
          role="tablist"
          aria-label={lang === "zh" ? "文章分类" : "Article categories"}
          className="flex items-center gap-6 overflow-x-auto pb-1"
        >
          {["All", ...categories].map((category) => {
            const isActive = activeCategory === category;
            const label =
              category === "All" && lang === "zh" ? "全部" : category;
            return (
              <button
                key={category}
                type="button"
                role="tab"
                aria-selected={isActive}
                onClick={() => setActiveCategory(category)}
                className={`relative shrink-0 cursor-pointer pb-1.5 text-sm font-medium transition-colors duration-150 ${
                  isActive ? "text-ink" : "text-ink-secondary hover:text-ink"
                }`}
              >
                {label}
                {isActive && (
                  <span
                    aria-hidden="true"
                    className="absolute inset-x-0 bottom-0 h-[2px] bg-accent-text"
                  />
                )}
              </button>
            );
          })}
        </div>

        <p className="shrink-0 font-mono text-sm text-ink-muted tabular-nums">
          {isFiltering
            ? `${filteredPosts.length} ${
                filteredPosts.length === 1 ? "article" : "articles"
              } shown`
            : staticSummary}
        </p>
      </div>

      {isFiltering && (
        <div className="pt-2">
          {filteredPosts.length === 0 ? (
            <div className="border-t border-border py-16 text-center">
              <p className="text-base font-semibold text-ink">
                {lang === "zh"
                  ? "没有匹配的文章。"
                  : "No articles match your filters."}
              </p>
              <button
                type="button"
                onClick={resetFilters}
                className="mt-5 inline-flex cursor-pointer items-center rounded-md border border-border-strong bg-surface px-4 py-2 text-sm font-medium text-ink transition-colors hover:bg-elevated"
              >
                {lang === "zh" ? "重置筛选" : "Reset filters"}
              </button>
            </div>
          ) : (
            <div>
              {filteredPosts.map((post, index) => {
                const postHref = `/${lang}/blog/${post.slug}/`;
                return (
                  <article
                    key={post.slug}
                    data-index={index}
                    className="group border-t border-border py-7"
                  >
                    <div className="flex flex-col gap-3 md:flex-row md:items-start md:gap-10">
                      <div className="flex shrink-0 flex-wrap items-center gap-x-3 gap-y-1 md:w-[168px] md:flex-col md:items-start md:pt-1">
                        <time
                          dateTime={post.isoDate}
                          className="font-mono text-sm text-ink-secondary tabular-nums"
                        >
                          {post.updatedLabel ?? post.isoDate}
                        </time>
                        <span className="text-sm text-ink-muted">
                          {post.readTime} · {post.category}
                        </span>
                      </div>

                      <div className="min-w-0 flex-1 space-y-2.5">
                        <h2 className="text-2xl leading-snug font-semibold tracking-[-0.02em] text-ink">
                          <a
                            href={postHref}
                            className="text-inherit no-underline transition-colors duration-150 group-hover:text-accent-text"
                          >
                            {post.title}
                          </a>
                        </h2>
                        {post.description && (
                          <p className="line-clamp-2 max-w-[65ch] text-base leading-relaxed text-ink-secondary">
                            {post.description}
                          </p>
                        )}
                        <div className="flex flex-wrap gap-x-4 gap-y-1 pt-1 font-mono text-sm text-ink-muted">
                          {post.tags.slice(0, 5).map((tag) => (
                            <a
                              key={tag}
                              href={`/${lang}/tag/${encodeURIComponent(toTagSlug(tag))}/`}
                              className="text-inherit no-underline transition-colors hover:text-ink"
                            >
                              #{tag}
                            </a>
                          ))}
                        </div>
                      </div>

                      <span
                        aria-hidden="true"
                        className="hidden shrink-0 pt-1.5 text-ink-muted transition-colors group-hover:text-accent-text md:inline-flex"
                      >
                        <svg
                          aria-hidden="true"
                          viewBox="0 0 24 24"
                          fill="none"
                          className="size-[18px]"
                        >
                          <path
                            d="M7 17L17 7M17 7H8M17 7V16"
                            stroke="currentColor"
                            strokeWidth="1.75"
                            strokeLinecap="round"
                            strokeLinejoin="round"
                          />
                        </svg>
                      </span>
                    </div>
                  </article>
                );
              })}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
