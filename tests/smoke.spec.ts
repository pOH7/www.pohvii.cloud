import { expect, test, type Page } from "@playwright/test";

const SCROLL_OFFSET_TOLERANCE_PX = 10;
const MERMAID_FIT_RATIO = 0.9;

async function expectLenisReady(page: Page) {
  await expect
    .poll(() =>
      page.evaluate(() => document.documentElement.classList.contains("lenis"))
    )
    .toBe(true);
}

async function expectTargetNearHeaderOffset(page: Page, id: string) {
  const banner = page.getByRole("banner").first();
  await expect(banner).toBeVisible();

  const scrollMargin = await page.evaluate((elementId) => {
    const element = document.getElementById(elementId);
    if (!element) return 0;
    const style = window.getComputedStyle(element);
    const top = Number.parseFloat(style.scrollMarginTop);
    return Number.isFinite(top) ? top : 0;
  }, id);

  expect(scrollMargin).toBeGreaterThan(0);

  await expect
    .poll(
      async () =>
        page.evaluate(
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
        ),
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
    if (!svg || !wrapper) return 0;
    const svgRect = svg.getBoundingClientRect();
    const wrapperRect = wrapper.getBoundingClientRect();
    return svgRect.width / wrapperRect.width;
  });
}

test("root redirects to the English homepage before rendering HTML", async ({
  page,
}) => {
  const rootResponse = page.waitForResponse("/?ref=test");
  await page.goto("/?ref=test");

  expect((await rootResponse).status()).toBe(307);
  await expect(page).toHaveURL("/en/?ref=test");
});

test("English homepage renders Equilibrium Press monograph layout", async ({
  page,
}) => {
  await page.goto("/en/");

  await expect(page).toHaveURL(/\/en\/?$/);
  await expect(page.locator("html")).toHaveAttribute("lang", "en");
  await expect(
    page.getByRole("heading", {
      name: "I build systems that stay understandable after the first launch.",
      level: 1,
    })
  ).toBeVisible();
  await expect(page.getByText("Selected writing")).toBeVisible();
  await expect(page.getByText("Clarity over theatre")).toBeVisible();
  await expect(page.getByText("Writing as engineering")).toBeVisible();
});

test("Chinese homepage renders localized monograph content", async ({
  page,
}) => {
  await page.goto("/zh/");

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
});

test("Language switcher navigates between English and Chinese", async ({
  page,
}) => {
  await page.goto("/en/");
  await page.locator('header [data-locale-link="zh"]').click();

  await expect(page).toHaveURL(/\/zh\/$/);
  await expect(page.locator("html")).toHaveAttribute("lang", "zh");
});

test("Language switcher avoids 404 on single-language blog post", async ({
  page,
}) => {
  await page.goto("/zh/blog/java-class-lifecycle-a3f7abef/");
  await expect(
    page.getByRole("heading", { name: "Java Class Lifecycle", level: 1 })
  ).toBeVisible();

  await page.locator('header [data-locale-link="en"]').click();

  await expect(page).toHaveURL(/\/en\/blog\/$/);
  await expect(page.locator("html")).toHaveAttribute("lang", "en");
  await expect(
    page.getByRole("heading", { name: "Blog", level: 1 })
  ).toBeVisible();
});

test("Nested ordered lists in blog markdown keep marker spacing intact", async ({
  page,
}) => {
  await page.goto("/zh/blog/java-class-lifecycle-a3f7abef/");

  const executionOrderItem = page
    .locator(".blog-article-content ul > li", { hasText: "执行顺序" })
    .first();
  const nestedOrderedList = executionOrderItem.locator("ol").first();
  await expect(nestedOrderedList).toBeVisible();

  const indentation = await nestedOrderedList.evaluate((list) => {
    const firstItem = list.querySelector("li");
    if (!firstItem) throw new Error("Expected list item");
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

test("Blog index exposes canonical metadata, discovery controls, and pagination", async ({
  page,
}) => {
  await page.goto("/en/blog/");

  await expect(page.locator('link[rel="canonical"]')).toHaveAttribute(
    "href",
    "https://www.pohvii.cloud/en/blog/"
  );
  await expect(
    page.getByRole("searchbox", { name: "Search articles" })
  ).toBeVisible();
  await expect(
    page.locator("main").getByRole("link", { name: "RSS Feed" })
  ).toHaveAttribute("href", "/rss.xml");
  await expect(
    page.getByRole("navigation", { name: "pagination" })
  ).toBeVisible();
  await expect(
    page.getByRole("link", { name: "Go to next page" })
  ).toHaveAttribute("href", "/en/blog/page/2/");

  await page.goto("/en/blog/page/2/");
  await expect(
    page.locator("header nav").getByRole("link", { name: "Blog" })
  ).toHaveAttribute("data-active", "true");

  await page.locator('header [data-locale-link="zh"]').click();
  await expect(page).toHaveURL(/\/zh\/blog\/$/);
  await expect(
    page.getByRole("heading", { name: "博客", level: 1 })
  ).toBeVisible();
});

test("Blog search filters articles and supports #tag suggestions and combinations", async ({
  page,
}) => {
  await page.goto("/en/blog/");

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

  await search.fill("");
  await typeIntoBlogSearch(page, "#macOS VPN");
  await expect(
    page
      .getByRole("link", {
        name: "Routing Home LAN Traffic Through WireGuard VPN",
      })
      .first()
  ).toBeVisible();
});

test("Tag hub and topic archive render domain clusters and updated dates", async ({
  page,
}) => {
  await page.goto("/en/tag/");
  await expect(page.locator('link[rel="canonical"]')).toHaveAttribute(
    "href",
    "https://www.pohvii.cloud/en/tag/"
  );
  await expect(
    page.getByRole("heading", { name: "Topics", level: 1 })
  ).toBeVisible();

  await page.goto("/en/tag/Proxmox/");
  const windowsPost = page.locator("article").filter({
    has: page.getByRole("link", {
      name: "Installing Windows on Proxmox VE (PVE)",
    }),
  });
  await expect(windowsPost.getByText("Updated Mar 30, 2026")).toBeVisible();
});

test("About, Contact, and 404 pages render cleanly", async ({ page }) => {
  await page.goto("/en/about/");
  await expect(
    page.getByRole("heading", { name: "About", level: 1 })
  ).toBeVisible();

  await page.goto("/en/contact/");
  await expect(
    page.getByRole("heading", { name: "Contact", level: 1 })
  ).toBeVisible();
  const channels = page.locator("article").filter({
    has: page.getByRole("heading", { name: "Where to find me" }),
  });
  await expect(channels.getByRole("link", { name: /Email/ })).toHaveAttribute(
    "href",
    "mailto:pOHVII@gmail.com"
  );
  await expect(channels.getByRole("link", { name: /GitHub/ })).toHaveAttribute(
    "href",
    "https://github.com/pOH7"
  );
  await expect(channels.getByRole("link", { name: /X/ })).toHaveAttribute(
    "href",
    "https://x.com/pOHVII"
  );
  await expect(
    channels.getByRole("link", { name: /LinkedIn/ })
  ).toHaveAttribute("href", "https://www.linkedin.com/in/léon-zhang/");

  const notFound = await page.goto("/en/this-page-does-not-exist/");
  expect(notFound?.status()).toBe(404);
  await expect(page.getByText("404.")).toBeVisible();
});

test("RSS feed and sitemap endpoints are valid XML", async ({ request }) => {
  const rssRes = await request.get("/rss.xml");
  expect(rssRes.ok()).toBe(true);
  const rssXml = await rssRes.text();
  expect(rssXml).toContain(
    "<description>Latest blog posts from Léon Zhang.</description>"
  );

  const sitemapRes = await request.get("/sitemap.xml");
  expect(sitemapRes.ok()).toBe(true);
  const sitemapXml = await sitemapRes.text();
  const windowsEntry = getSitemapUrlEntry(
    sitemapXml,
    "https://www.pohvii.cloud/en/blog/installing-windows-on-proxmox-ve-pve-9a943890/"
  );
  expect(windowsEntry).toContain("<lastmod>2026-03-30");
});

test("Root wheel scrolling remains native while Lenis is available", async ({
  page,
}) => {
  await page.setViewportSize({ width: 1280, height: 480 });
  await page.goto("/en/");
  await expectLenisReady(page);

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
});

test("Mermaid diagram fits viewport including fullscreen toggles", async ({
  page,
}) => {
  await page.setViewportSize({ width: 1280, height: 720 });
  await page.goto(
    "/en/blog/file-upload-architecture-control-in-the-app-bytes-in-object-storage-97edd890/"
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
});

test("Mobile TOC covers the document and keeps only the bottom panel fixed", async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/en/blog/testing-comment-system-795aade4/");
  await expectLenisReady(page);

  const root = page.locator("html");
  const canvas = await root.evaluate(
    (el) => getComputedStyle(el).backgroundColor
  );
  const open = page.getByRole("button", { name: "Open table of contents" });
  const dialog = page.getByRole("dialog", { name: "On this page" });
  await page.evaluate(() => window.scrollTo(0, document.body.scrollHeight));
  await open.press("Enter");
  await expect(dialog.getByRole("button", { name: "Close" })).toBeFocused();
  await expect(root).not.toHaveCSS("background-color", canvas);

  // Probe the page at Safari's edge sampling points after scrolling.
  const edges = await dialog.evaluate((panel) => {
    const x = innerWidth / 2;
    const top = document.elementFromPoint(x, 4);
    const bottom = document.elementFromPoint(x, innerHeight - 4);
    const fixedAncestors = [];
    for (let el = top; el; el = el.parentElement) {
      if (["fixed", "sticky"].includes(getComputedStyle(el).position)) {
        fixedAncestors.push(el.tagName);
      }
    }
    return {
      backdrop: top?.hasAttribute("data-mobile-toc-close"),
      fixedAncestors,
      panel: panel.contains(bottom),
    };
  });
  expect(edges).toEqual({ backdrop: true, fixedAncestors: [], panel: true });
  await expect(dialog).toHaveCSS("position", "fixed");

  await page.mouse.click(195, 4);
  await expect(dialog).toBeHidden();
  await expect(open).toBeFocused();
  await expect(root).toHaveCSS("background-color", canvas);

  await open.click();
  await page.keyboard.press("Escape");
  await expect(dialog).toBeHidden();

  await open.click();
  await dialog.locator('[data-id="testing-our-comment-system"]').click();
  await expect(dialog).toBeHidden();
  await expectTargetNearHeaderOffset(page, "testing-our-comment-system");
});

test("Article detail supports TOC jump, Comments jump, Back to top, and Keep Reading", async ({
  page,
}) => {
  await page.goto("/en/blog/testing-comment-system-795aade4/");
  await expectLenisReady(page);

  await page.getByRole("button", { name: "Comments" }).click();
  await expectTargetNearHeaderOffset(page, "comments");

  const desktopTocItem = page.locator(
    'aside [data-id="testing-our-comment-system"]'
  );
  await expect(desktopTocItem).toHaveCount(1);
  await desktopTocItem.click();
  await expectTargetNearHeaderOffset(page, "testing-our-comment-system");

  await page.evaluate(() =>
    window.scrollTo(0, document.documentElement.scrollHeight)
  );
  const backToTop = page.getByRole("button", { name: "Back to top" });
  await expect(backToTop).toBeVisible();
  await backToTop.click();
  await expect.poll(() => page.evaluate(() => window.scrollY)).toBe(0);

  await page.goto(
    "/en/blog/how-to-write-a-tech-blog-a-comprehensive-guide-0c74e0ba/"
  );
  const adjacentLinks = page.locator('a[href*="/en/blog/"]').filter({
    hasText: /Previous|Next/,
  });
  await expect(adjacentLinks).toHaveCount(2);
  const hrefs = await adjacentLinks.evaluateAll((links) =>
    links.map((link) => link.getAttribute("href"))
  );
  expect(
    hrefs.every((href) => href !== null && !href.includes("0c74e0ba"))
  ).toBe(true);
});
