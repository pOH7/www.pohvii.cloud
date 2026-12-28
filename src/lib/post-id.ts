export function normalizePostId(value: unknown): string {
  if (typeof value === "string") return value.trim().toLowerCase();
  if (typeof value === "number" && Number.isFinite(value)) {
    return String(Math.trunc(value));
  }
  return "";
}

export function generateSlug(title: string): string {
  return title
    .toLowerCase()
    .replace(/[^a-z0-9\s-]/g, "")
    .replace(/\s+/g, "-")
    .replace(/-+/g, "-")
    .replace(/^-|-$/g, "");
}

export function combineSlugId(slug: string, id: string): string {
  return id ? `${slug}-${id}` : slug;
}

export function getCanonicalSlug(title: string, id?: unknown): string {
  const slug = generateSlug(title);
  const normalizedId = normalizePostId(id);
  return combineSlugId(slug, normalizedId);
}

export function generateCanonicalUrl(
  baseUrl: string,
  lang: string,
  canonicalSlug: string
): string {
  return `${baseUrl}/${lang}/blog/${canonicalSlug}/`;
}
