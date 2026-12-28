import type { APIRoute } from "astro";

import { getPostsByLang } from "@/lib/blog";
import { SITE_URL, supportedLangs } from "@/lib/i18n";

function escapeXml(value: string): string {
  return value
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&apos;");
}

export const GET: APIRoute = async () => {
  const staticEntries = supportedLangs.flatMap((lang) => [
    {
      url: `${SITE_URL}/${lang}/`,
      changeFrequency: "weekly",
      priority: "1.0",
      lastModified: undefined as Date | undefined,
    },
    {
      url: `${SITE_URL}/${lang}/blog/`,
      changeFrequency: "daily",
      priority: "0.8",
      lastModified: undefined as Date | undefined,
    },
  ]);

  const postEntries = (
    await Promise.all(
      supportedLangs.map(async (lang) => {
        const posts = await getPostsByLang(lang);
        return posts.map((post) => ({
          url: `${SITE_URL}/${lang}/blog/${post.slug}/`,
          changeFrequency: "monthly",
          priority: "0.6",
          lastModified: post.lastModified ?? post.date,
        }));
      })
    )
  ).flat();

  const entries = [...staticEntries, ...postEntries]
    .map(
      (entry) => `
  <url>
    <loc>${escapeXml(entry.url)}</loc>
    ${entry.lastModified ? `<lastmod>${entry.lastModified.toISOString()}</lastmod>` : ""}
    <changefreq>${entry.changeFrequency}</changefreq>
    <priority>${entry.priority}</priority>
  </url>`
    )
    .join("");

  const xml = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${entries}
</urlset>`;

  return new Response(xml, {
    headers: { "Content-Type": "application/xml; charset=utf-8" },
  });
};
