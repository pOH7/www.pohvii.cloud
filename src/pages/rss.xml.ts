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
  const allSets = await Promise.all(
    supportedLangs.map(async (lang) => {
      const posts = await getPostsByLang(lang);
      return posts.map((post) => ({
        ...post,
        link: `${SITE_URL}/${lang}/blog/${post.slug}/`,
        sortDate: post.lastModified ?? post.date,
      }));
    })
  );

  const items = allSets
    .flat()
    .sort((a, b) => b.sortDate.getTime() - a.sortDate.getTime())
    .slice(0, 50);

  const lastBuildDate = items[0]?.sortDate ?? new Date(0);
  const itemXml = items
    .map(
      (item) => `
      <item>
        <title>${escapeXml(item.title)}</title>
        <link>${escapeXml(item.link)}</link>
        <guid isPermaLink="true">${escapeXml(item.link)}</guid>
        <pubDate>${item.sortDate.toUTCString()}</pubDate>
        <description>${escapeXml(item.description)}</description>
        ${item.tags.map((tag) => `<category>${escapeXml(tag)}</category>`).join("")}
      </item>`
    )
    .join("");

  const xml = `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom">
  <channel>
    <title>Léon Zhang</title>
    <link>${SITE_URL}</link>
    <description>Latest blog posts from Léon Zhang.</description>
    <language>en-US</language>
    <atom:link href="${SITE_URL}/rss.xml" rel="self" type="application/rss+xml" />
    <lastBuildDate>${lastBuildDate.toUTCString()}</lastBuildDate>
${itemXml}
  </channel>
</rss>`;

  return new Response(xml, {
    headers: { "Content-Type": "application/xml; charset=utf-8" },
  });
};
