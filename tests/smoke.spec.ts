import { expect, test, type Page } from "@playwright/test";

const SCROLL_OFFSET_TOLERANCE_PX = 8;
const MERMAID_FIT_RATIO = 0.9;

async function stallRoutePayload(page: Page, path: string) {
  await page.route(`**${path}index.txt`, () => {
    // Leave the client-side navigation request pending.
  });
}

async function expectLenisReady(page: Page) {
  await expect
    .poll(() =>
      page.evaluate(() => document.documentElement.classList.contains("lenis"))
    )
    .toBe(true);
}

async function expectLenisSmooth(page: Page) {
  await expect
    .poll(() =>
      page.evaluate(() =>
        document.documentElement.classList.contains("lenis-smooth")
      )
    )
    .toBe(true);
}

async function expectTargetNearHeaderOffset(page: Page, id: string) {
  const banner = page.getByRole("banner").first();
  await expect(banner).toBeVisible();

  const headerBottom = await banner.evaluate(
    (header) => header.getBoundingClientRect().bottom
  );
  expect(
    headerBottom,
    "Expected a banner landmark to be present"
  ).toBeGreaterThan(0);

  const scrollMargin = await page.evaluate((elementId) => {
    const element = document.getElementById(elementId);
    if (!element) return 0;

    const style = window.getComputedStyle(element);
    const blockStart = Number.parseFloat(style.scrollMarginBlockStart);
    const top = Number.parseFloat(style.scrollMarginTop);

    return Math.max(
      Number.isFinite(blockStart) ? blockStart : 0,
      Number.isFinite(top) ? top : 0
    );
  }, id);

  expect(
    scrollMargin,
    `Expected #${id} to define non-zero scroll-margin-top/scroll-margin-block-start`
  ).toBeGreaterThan(0);

  await expect
    .poll(
      async () => {
        return page.evaluate(
          ({ elementId, margin }) => {
            const target = document.getElementById(elementId);
            if (!target) return Number.POSITIVE_INFINITY;

            const targetTop = target.getBoundingClientRect().top;
            const targetDocumentTop = window.scrollY + targetTop;
            const maxScrollY =
              document.documentElement.scrollHeight - window.innerHeight;
            const expectedScrollY = Math.min(
              Math.max(0, targetDocumentTop - margin),
              maxScrollY
            );
            const expectedTop = targetDocumentTop - expectedScrollY;

            return Math.abs(targetTop - expectedTop);
          },
          { elementId: id, margin: scrollMargin }
        );
      },
      { timeout: 5_000 }
    )
    .toBeLessThanOrEqual(SCROLL_OFFSET_TOLERANCE_PX);
}

async function typeIntoBlogSearch(page: Page, value: string) {
  const search = page.getByRole("searchbox", { name: "Search articles" });
  await search.click();
  await search.pressSequentially(value);
  return search;
}

function getSitemapUrlEntry(xml: string, loc: string): string {
  const entries = xml.match(/<url>[\s\S]*?<\/url>/g) ?? [];
  const entry = entries.find((candidate) =>
    candidate.includes(`<loc>${loc}</loc>`)
  );

  expect(entry, `Expected sitemap entry for ${loc}`).toBeTruthy();
  return entry ?? "";
}

async function getMermaidVisibleWidthRatio(page: Page): Promise<number> {
  return page.evaluate(() => {
    const svg = document.querySelector('svg[id^="mermaid-"]');
    const wrapper = svg?.closest(".react-transform-wrapper");

    if (!svg || !wrapper) {
      return 0;
    }

    const svgRect = svg.getBoundingClientRect();
    const wrapperRect = wrapper.getBoundingClientRect();

    return svgRect.width / wrapperRect.width;
  });
}

test("English homepage renders the monograph introduction", async ({
  page,
}) => {
  await page.goto("/en");

  await expect(page).toHaveURL(/\/en\/?$/);
  await expect(page.locator("html")).toHaveAttribute("lang", "en");
  await expect(
    page.getByRole("heading", {
      name: "I build systems that should stay understandable after the first launch.",
      level: 1,
    })
  ).toBeVisible();
  await expect(page.getByText("Clarity over theatre")).toBeVisible();
  await expect(page.getByText("Writing as engineering")).toBeVisible();
  await expect(
    page.getByText(
      "No launch story and no conversion funnel. Just the working assumptions behind the software and the writing that survives implementation details."
    )
  ).toBeVisible();
  await expect(page.getByRole("link", { name: "Notes" })).toHaveCount(0);
  await expect(page.getByRole("link", { name: "English" })).toHaveCount(0);
});

test("Chinese homepage renders the monograph introduction", async ({
  page,
}) => {
  await page.goto("/zh");

  await expect(page).toHaveURL(/\/zh\/?$/);
  await expect(page.locator("html")).toHaveAttribute("lang", "zh");
  await expect(
    page.getByRole("heading", {
      name: "我更在意系统在第一次上线之后，是否仍然容易理解和修改。",
      level: 1,
    })
  ).toBeVisible();
  await expect(page.getByText("清晰胜过表演")).toBeVisible();
  await expect(page.getByText("写作也是工程的一部分")).toBeVisible();
  await expect(
    page.getByText(
      "这里没有包装过的个人叙事，也没有转化导向的页面结构。只有我在做软件时反复验证的一些前提，以及那些在实现细节变化之后仍然值得保留的文字。"
    )
  ).toBeVisible();
  await expect(page.getByRole("link", { name: "笔记" })).toHaveCount(0);
  await expect(page.getByRole("link", { name: "中文" })).toHaveCount(0);
});

test("Language switcher changes to Chinese while the route payload stalls", async ({
  page,
}) => {
  await stallRoutePayload(page, "/zh/");
  await page.goto("/en");
  await expectLenisReady(page);

  const languageTrigger = page
    .locator('header [data-slot="dropdown-menu-trigger"][data-state="closed"]')
    .filter({ hasText: "Select language" })
    .first();

  await expect(languageTrigger).toBeVisible();
  const chineseOption = page.getByRole("menuitemcheckbox", { name: "中文" });

  await languageTrigger.click();
  await expect(chineseOption).toBeVisible();
  await chineseOption.click();

  await expect(page).toHaveURL(/\/zh\/?$/);
  await expect(page.locator("html")).toHaveAttribute("lang", "zh");
  await expect(
    page.getByRole("heading", {
      name: "我更在意系统在第一次上线之后，是否仍然容易理解和修改。",
      level: 1,
    })
  ).toBeVisible();
});

test("Language switcher avoids a missing translated blog detail page", async ({
  page,
}) => {
  await page.goto("/zh/blog/java-class-lifecycle-a3f7abef");
  await expect(
    page.getByRole("heading", { name: "Java Class Lifecycle", level: 1 })
  ).toBeVisible();

  const languageTrigger = page
    .locator('header [data-slot="dropdown-menu-trigger"][data-state="closed"]')
    .filter({ hasText: "Select language" })
    .first();

  await expect(languageTrigger).toBeVisible();
  const englishOption = page.getByRole("menuitemcheckbox", {
    name: "English",
  });

  for (let attempt = 0; attempt < 4; attempt += 1) {
    await languageTrigger.click();
    if (await englishOption.isVisible().catch(() => false)) break;
    await page.waitForTimeout(250);
  }

  await expect(englishOption).toBeVisible();
  await englishOption.click();

  await expect(page).toHaveURL(/\/en\/blog\/?$/);
  await expect(page.locator("html")).toHaveAttribute("lang", "en");
  await expect(
    page.getByRole("heading", { name: "Blog", level: 1 }).first()
  ).toBeVisible();
  await expect(page.getByText("Post Not Found")).toHaveCount(0);
});

test("Nested ordered lists in blog markdown keep marker spacing intact", async ({
  page,
}) => {
  await page.goto("/zh/blog/java-class-lifecycle-a3f7abef");

  const executionOrderItem = page
    .locator(".blog-article-content ul > li", { hasText: "执行顺序" })
    .first();
  const nestedOrderedList = executionOrderItem.locator("ol").first();
  await expect(nestedOrderedList).toBeVisible();

  const indentation = await nestedOrderedList.evaluate((list) => {
    const firstItem = list.querySelector("li");
    if (!firstItem) {
      throw new Error("Expected nested ordered list to contain an item");
    }

    return {
      listTextIndent: window.getComputedStyle(list).textIndent,
      firstItemTextIndent: window.getComputedStyle(firstItem).textIndent,
    };
  });

  expect(indentation).toEqual({
    listTextIndent: "0px",
    firstItemTextIndent: "0px",
  });
});

test("Blog page is reachable", async ({ page }) => {
  await page.goto("/en/blog");

  await expect(page).toHaveURL(/\/en\/blog\/?$/);
  await expect(
    page.getByRole("heading", { name: "Blog", level: 1 }).first()
  ).toBeVisible();
});

test("Blog index metadata stays scoped to the blog and exposes discovery controls", async ({
  page,
}) => {
  await page.goto("/en/blog");

  await expect(page.locator('link[rel="canonical"]')).toHaveAttribute(
    "href",
    "https://www.pohvii.cloud/en/blog/"
  );
  await expect(
    page.getByRole("searchbox", { name: "Search articles" })
  ).toBeVisible();
  await expect(page.getByRole("link", { name: "RSS Feed" })).toHaveAttribute(
    "href",
    "/rss.xml"
  );
});

test("Blog page no longer renders the duplicated hot tags section", async ({
  page,
}) => {
  await page.goto("/en/blog");

  await expect(
    page.getByRole("complementary", { name: "Hot tags" })
  ).toHaveCount(0);
});

test("Blog index paginates the unfiltered post list", async ({ page }) => {
  await page.goto("/en/blog");

  await expect(
    page.getByRole("navigation", { name: "pagination" })
  ).toBeVisible();
  await expect(
    page.getByRole("link", {
      name: "Essential Algorithms and Data Structures: A Comprehensive Programming Guide",
    })
  ).toHaveCount(0);
  await expect(
    page.getByRole("link", {
      name: "Go to next page",
    })
  ).toHaveAttribute("href", "/en/blog/page/2");

  await page.goto("/en/blog/page/2/");
  await expect(
    page.locator("header nav").getByRole("link", { name: "Blog" })
  ).toHaveAttribute("data-active", "true");
});

test("Blog search narrows the visible article list", async ({ page }) => {
  await page.goto("/en/blog");

  await typeIntoBlogSearch(page, "Lenis");

  const lenisArticle = page.locator("article").filter({
    has: page.getByRole("link", {
      name: "How to Implement Lenis in Next.js App Router",
    }),
  });

  await expect(
    lenisArticle.getByRole("link", {
      name: "How to Implement Lenis in Next.js App Router",
    })
  ).toBeVisible();
  await expect(
    page.getByRole("link", {
      name: "Fix `brew upgrade codex` When Homebrew Says the Latest Version Is Already Installed",
    })
  ).toHaveCount(0);
  await expect(
    page.getByRole("navigation", { name: "pagination" })
  ).toHaveCount(0);
});

test("Hash-prefixed blog search shows tag suggestions and filters by the chosen tag", async ({
  page,
}) => {
  await page.goto("/en/blog");

  const search = await typeIntoBlogSearch(page, "#rea");

  const suggestions = page.getByRole("listbox", { name: "Search suggestions" });
  await expect(
    suggestions.getByRole("button", { name: "React" })
  ).toBeVisible();

  await suggestions.getByRole("button", { name: "React" }).click();

  await expect(search).toHaveValue("#React");
  await expect(
    page.getByRole("link", {
      name: "How to Implement Lenis in Next.js App Router",
    })
  ).toBeVisible();
  await expect(
    page.getByRole("link", {
      name: "Fix `brew upgrade codex` When Homebrew Says the Latest Version Is Already Installed",
    })
  ).toHaveCount(0);
});

test("Blog post suggestions navigate while the route payload stalls", async ({
  page,
}) => {
  await stallRoutePayload(
    page,
    "/en/blog/how-to-implement-lenis-in-nextjs-app-router-1750f15b/"
  );
  await page.goto("/en/blog");
  await expectLenisReady(page);

  await typeIntoBlogSearch(page, "Lenis");

  const suggestions = page.getByRole("listbox", { name: "Search suggestions" });
  await expect(
    suggestions.getByRole("link", {
      name: "How to Implement Lenis in Next.js App Router",
    })
  ).toBeVisible();

  await suggestions
    .getByRole("link", { name: "How to Implement Lenis in Next.js App Router" })
    .click();

  await expect(page).toHaveURL(
    /\/en\/blog\/how-to-implement-lenis-in-nextjs-app-router-1750f15b\/?$/
  );
  await expect(
    page.getByRole("heading", {
      name: "How to Implement Lenis in Next.js App Router",
      level: 1,
    })
  ).toBeVisible();
});

test("Choosing a tag suggestion keeps the search input editable", async ({
  page,
}) => {
  await page.goto("/en/blog");

  const search = await typeIntoBlogSearch(page, "#next");
  const suggestions = page.getByRole("listbox", { name: "Search suggestions" });

  await suggestions.getByRole("button", { name: "Next.js" }).click();
  await page.keyboard.type("x");

  await expect(search).toHaveValue("#Next.jsx");
});

test("Blog search combines a tag token with trailing keywords", async ({
  page,
}) => {
  await page.goto("/en/blog");

  await typeIntoBlogSearch(page, "#macOS VPN");

  const suggestions = page.getByRole("listbox", { name: "Search suggestions" });
  await expect(
    suggestions.getByRole("link", {
      name: "Routing Home LAN Traffic Through WireGuard VPN",
    })
  ).toBeVisible();
  await expect(
    page
      .locator("article")
      .filter({
        has: page.getByRole("link", {
          name: "Routing Home LAN Traffic Through WireGuard VPN",
        }),
      })
      .getByRole("link", {
        name: "Routing Home LAN Traffic Through WireGuard VPN",
      })
  ).toBeVisible();
  await expect(suggestions.getByRole("button", { name: "VPN" })).toHaveCount(0);
  await expect(
    page.getByRole("link", {
      name: "How to Clear All Blocked Contacts in iOS: The macOS Mail App Solution",
    })
  ).toHaveCount(0);
});

test("Selecting a tag suggestion preserves earlier tags", async ({ page }) => {
  await page.goto("/en/blog");

  const search = await typeIntoBlogSearch(page, "#macOS #v");
  const suggestions = page.getByRole("listbox", { name: "Search suggestions" });

  await expect(
    suggestions.getByRole("button", { name: "Virtualization" })
  ).toBeVisible();

  await suggestions.getByRole("button", { name: "Virtualization" }).click();

  await expect(search).toHaveValue("#macOS #Virtualization");
});

test("Tag index metadata stays scoped to the tag hub", async ({ page }) => {
  await page.goto("/en/tag");

  await expect(page.locator('link[rel="canonical"]')).toHaveAttribute(
    "href",
    "https://www.pohvii.cloud/en/tag/"
  );
});

test("Browse all topics opens on the first click while the route payload stalls", async ({
  page,
}) => {
  await stallRoutePayload(page, "/en/tag/");
  await page.goto("/en/blog/");
  await expectLenisReady(page);

  await page.getByRole("link", { name: "Browse all topics" }).click();

  await expect(page).toHaveURL(/\/en\/tag\/$/);
  await expect(
    page.getByRole("heading", { name: /tags used on articles/, level: 1 })
  ).toBeInViewport();
});

test("Mobile navigation opens the blog while the route payload stalls", async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await stallRoutePayload(page, "/en/blog/");
  await page.goto("/en/");
  await expectLenisReady(page);

  await page.getByRole("button", { name: "Toggle menu" }).click();
  await page.getByRole("link", { name: "Blog", exact: true }).click();

  await expect(page).toHaveURL(/\/en\/blog\/$/);
  await expect(
    page.getByRole("heading", { name: "Blog", level: 1 })
  ).toBeVisible();
});

test("A topic link opens while the route payload stalls", async ({ page }) => {
  await stallRoutePayload(page, "/en/tag/Proxmox/");
  await page.goto("/en/blog/");
  await expectLenisReady(page);

  await page.getByRole("link", { name: "Articles about Proxmox" }).click();

  await expect(page).toHaveURL(/\/en\/tag\/Proxmox\/$/);
  await expect(
    page.getByRole("heading", { name: /Proxmox/, level: 1 })
  ).toBeVisible();
});

test("The progress bar stays visible while the destination document loads", async ({
  page,
}) => {
  await stallRoutePayload(page, "/en/blog/");
  const releaseDocument = Promise.withResolvers<void>();
  await page.route("**/en/blog/", async (route) => {
    await releaseDocument.promise;
    await route.continue();
  });

  await page.goto("/en/");
  await expectLenisReady(page);

  const progress = "div[aria-hidden=true].fixed.top-0.right-0.left-0 > div";
  try {
    const visibility = await page.evaluate(async (selector) => {
      const link = document.querySelector<HTMLAnchorElement>(
        'header nav a[href="/en/blog/"]'
      );
      const bar = document.querySelector(selector);
      if (!link || !bar)
        throw new Error("Expected the blog link and progress bar");

      const isBarVisible = () => {
        const style = window.getComputedStyle(bar);
        return (
          style.opacity === "1" && new DOMMatrixReadOnly(style.transform).a > 0
        );
      };

      link.click();
      await new Promise((resolve) => window.setTimeout(resolve, 350));
      const initiallyVisible = isBarVisible();
      // Observe the original document past the previous 1.4s timeout.
      await new Promise((resolve) => window.setTimeout(resolve, 1_450));
      return [initiallyVisible, isBarVisible()];
    }, progress);
    expect(page.url()).toMatch(/\/en\/$/);
    expect(visibility).toEqual([true, true]);
  } finally {
    releaseDocument.resolve();
  }

  await expect(page).toHaveURL(/\/en\/blog\/$/);
  await expect(page.locator(progress)).toHaveCSS("opacity", "0");
});

test("Blog cards show updated date when lastModified exists", async ({
  page,
}) => {
  await page.goto("/en/tag/Proxmox");

  const windowsPostCard = page.locator("article").filter({
    has: page.getByRole("link", {
      name: "Installing Windows on Proxmox VE (PVE)",
    }),
  });

  await expect(windowsPostCard.getByText("Updated Mar 30, 2026")).toBeVisible();
});

test("Blog detail shows updated date when lastModified exists", async ({
  page,
}) => {
  await page.goto("/en/blog/installing-windows-on-proxmox-ve-pve-9a943890");

  await expect(page.getByText("Updated Mar 30, 2026")).toBeVisible();
});

test("Sitemap stays blog-only and keeps content-backed blog dates", async ({
  request,
}) => {
  const response = await request.get("/sitemap.xml");
  expect(response.ok()).toBe(true);

  const xml = await response.text();
  const englishHome = getSitemapUrlEntry(xml, "https://www.pohvii.cloud/en/");
  const englishBlogIndex = getSitemapUrlEntry(
    xml,
    "https://www.pohvii.cloud/en/blog/"
  );
  const windowsPost = getSitemapUrlEntry(
    xml,
    "https://www.pohvii.cloud/en/blog/installing-windows-on-proxmox-ve-pve-9a943890/"
  );
  const locs = Array.from(
    xml.matchAll(/<loc>(.*?)<\/loc>/g),
    (match) => match[1]
  );
  const staticIndexes = new Set([
    "https://www.pohvii.cloud/en/",
    "https://www.pohvii.cloud/zh/",
    "https://www.pohvii.cloud/en/blog/",
    "https://www.pohvii.cloud/zh/blog/",
  ]);
  const dynamicEntries = locs.filter((loc) => !staticIndexes.has(loc));

  expect(englishHome).not.toContain("<lastmod>");
  expect(englishBlogIndex).not.toContain("<lastmod>");
  expect(dynamicEntries.length).toBeGreaterThan(0);
  expect(dynamicEntries.every((loc) => loc.includes("/blog/"))).toBe(true);
  expect(windowsPost).toContain("<lastmod>2026-03-30");
});

test("RSS feed description stays blog-only", async ({ request }) => {
  const response = await request.get("/rss.xml");
  expect(response.ok()).toBe(true);

  const xml = await response.text();
  expect(xml).toContain(
    "<description>Latest blog posts from Léon Zhang.</description>"
  );
  expect(xml).not.toContain("technical notes");
});

test("About, contact, and footer copy stay blog-only", async ({ page }) => {
  await page.goto("/en/about");

  await expect(
    page.getByText(
      "This site is a working record of ideas, experiments, and long-form technical writing."
    )
  ).toBeVisible();
  await expect(
    page.getByText(
      "If you have a question about an article or a specific implementation detail, reach out directly."
    )
  ).toBeVisible();

  await page.goto("/en/contact");
  await expect(page.getByText("Feedback on a blog post.")).toBeVisible();

  await page.goto("/en/blog");
  await expect(
    page.getByText("Browse topic pages to find related articles.")
  ).toBeVisible();
});

test("About and Contact pages render instead of 404s", async ({ page }) => {
  await page.goto("/en/about");
  await expect(
    page.getByRole("heading", { name: "About", level: 1 })
  ).toBeVisible();

  await page.goto("/en/contact");
  await expect(
    page.getByRole("heading", { name: "Contact", level: 1 })
  ).toBeVisible();
});

test("Contact page uses the updated email and public profile links", async ({
  page,
}) => {
  await page.goto("/en/contact");

  const channels = page.locator("article").filter({
    has: page.getByRole("heading", { name: "Where to find me" }),
  });

  await expect(channels.getByRole("link", { name: /^Email/ })).toHaveAttribute(
    "href",
    "mailto:pOHVII@gmail.com"
  );
  await expect(channels.getByRole("link", { name: /^GitHub/ })).toHaveAttribute(
    "href",
    "https://github.com/pOH7"
  );
  await expect(channels.getByRole("link", { name: /^X/ })).toHaveAttribute(
    "href",
    "https://x.com/pOHVII"
  );
  await expect(
    channels.getByRole("link", { name: /^LinkedIn/ })
  ).toHaveAttribute("href", "https://www.linkedin.com/in/léon-zhang/");
});

test("Root document does not rely on native smooth scrolling", async ({
  page,
}) => {
  await page.goto("/en");

  const html = page.locator("html");

  await expect(html).not.toHaveAttribute("data-scroll-behavior", "smooth");
  await expect
    .poll(async () => {
      return page.evaluate(() => {
        return window.getComputedStyle(document.documentElement).scrollBehavior;
      });
    })
    .toBe("auto");
});

test("Root wheel scrolling remains native while Lenis is available", async ({
  page,
}) => {
  await page.setViewportSize({ width: 1280, height: 480 });

  for (const path of [
    "/en/",
    "/en/blog/",
    "/en/about/",
    "/en/blog/how-to-write-a-tech-blog-a-comprehensive-guide-0c74e0ba/",
  ]) {
    await page.goto(path);
    await expectLenisReady(page);
    await expect
      .poll(() =>
        page.evaluate(
          () => document.documentElement.scrollHeight > window.innerHeight
        )
      )
      .toBe(true);

    // Observe after Lenis handles the event. Native scrolling can continue
    // asynchronously in WebKit, so elapsed time is not evidence of smoothing.
    await page.evaluate(() => {
      window.addEventListener(
        "wheel",
        (event) => {
          document.documentElement.dataset.wheelDefaultPrevented = String(
            event.defaultPrevented
          );
        },
        { once: true }
      );
    });

    await page.mouse.move(640, 240);
    await page.mouse.wheel(0, 160);
    await expect(page.locator("html")).toHaveAttribute(
      "data-wheel-default-prevented",
      "false"
    );
    await expect
      .poll(() => page.evaluate(() => window.scrollY))
      .toBeGreaterThan(0);
    await expect(page.locator("html")).not.toHaveClass(/lenis-smooth/);
  }
});

test("Mermaid diagram remains fitted after fullscreen toggles", async ({
  page,
}) => {
  await page.setViewportSize({ width: 1280, height: 720 });
  await page.goto(
    "/en/blog/file-upload-architecture-control-in-the-app-bytes-in-object-storage-97edd890"
  );

  await expect(page.locator('svg[id^="mermaid-"]').first()).toBeVisible();
  await expect
    .poll(() => getMermaidVisibleWidthRatio(page))
    .toBeGreaterThan(MERMAID_FIT_RATIO);

  await page.getByRole("button", { name: "Enter fullscreen" }).click();
  await expect
    .poll(() => page.evaluate(() => Boolean(document.fullscreenElement)))
    .toBe(true);
  await expect
    .poll(() => getMermaidVisibleWidthRatio(page))
    .toBeGreaterThan(MERMAID_FIT_RATIO);

  await page.getByRole("button", { name: "Exit fullscreen" }).click();
  await expect
    .poll(() => page.evaluate(() => Boolean(document.fullscreenElement)))
    .toBe(false);
  await expect
    .poll(() => getMermaidVisibleWidthRatio(page))
    .toBeGreaterThan(MERMAID_FIT_RATIO);
});

test("Comments button lands the comments section below the sticky header", async ({
  page,
}) => {
  await page.goto("/en/blog/testing-comment-system-795aade4");
  await expectLenisReady(page);

  await page.getByRole("button", { name: "Comments" }).click();
  await expectLenisSmooth(page);

  await expectTargetNearHeaderOffset(page, "comments");
});

test("TOC navigation lands headings below the sticky header", async ({
  page,
}) => {
  await page.goto("/en/blog/testing-comment-system-795aade4");
  await expectLenisReady(page);

  await page.getByRole("button", { name: "Comments" }).click();
  await expectLenisSmooth(page);
  await expectTargetNearHeaderOffset(page, "comments");

  const desktopTocItem = page.locator(
    'aside [data-id="testing-our-comment-system"]'
  );

  await expect(desktopTocItem).toHaveCount(1);
  await desktopTocItem.evaluate((button) => {
    (button as HTMLButtonElement).click();
  });
  await expectLenisSmooth(page);

  await expectTargetNearHeaderOffset(page, "testing-our-comment-system");
});

test("Back to top keeps Lenis programmatic scrolling", async ({ page }) => {
  await page.goto(
    "/en/blog/how-to-write-a-tech-blog-a-comprehensive-guide-0c74e0ba/"
  );
  await expectLenisReady(page);
  await page.evaluate(() =>
    window.scrollTo(0, document.documentElement.scrollHeight)
  );

  const backToTop = page.getByRole("button", { name: "Back to top" });
  await expect(backToTop).toBeVisible();
  await backToTop.click();
  await expectLenisSmooth(page);
  await expect.poll(() => page.evaluate(() => window.scrollY)).toBe(0);
});

test("Article pages provide adjacent reading navigation without self-linking", async ({
  page,
}) => {
  await page.goto(
    "/en/blog/how-to-write-a-tech-blog-a-comprehensive-guide-0c74e0ba/"
  );

  await expect(
    page.getByRole("heading", { name: "Keep Reading", level: 2 })
  ).toBeVisible();

  const adjacentLinks = page.locator('a[href*="/en/blog/"]').filter({
    hasText: /Previous|Next/,
  });
  await expect(adjacentLinks).toHaveCount(2);

  const hrefs = await adjacentLinks.evaluateAll((links) =>
    links.map((link) => link.getAttribute("href"))
  );

  expect(hrefs.every((href) => href !== null)).toBe(true);
  expect(hrefs.every((href) => !href?.includes("0c74e0ba"))).toBe(true);
});
