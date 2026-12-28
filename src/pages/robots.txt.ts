import type { APIRoute } from "astro";

import { SITE_URL } from "@/lib/i18n";

export const GET: APIRoute = () => {
  const body = `User-agent: *
Allow: /

Host: ${SITE_URL}
Sitemap: ${SITE_URL}/sitemap.xml
`;

  return new Response(body, {
    headers: { "Content-Type": "text/plain; charset=utf-8" },
  });
};
