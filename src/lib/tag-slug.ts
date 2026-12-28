export function toTagSlug(tag: string): string {
  return tag
    .trim()
    .replace(/[./\s]+/g, "-")
    .replace(/-+/g, "-")
    .replace(/^-|-$/g, "");
}

export function matchesTagSlug(tag: string, candidateSlug: string): boolean {
  const normalizedCandidate = candidateSlug.trim().toLowerCase();
  return (
    toTagSlug(tag).toLowerCase() === normalizedCandidate ||
    tag.trim().toLowerCase() === normalizedCandidate
  );
}

export function resolveTagDisplayName(
  tags: Iterable<string>,
  candidateSlug: string
): string {
  for (const tag of tags) {
    if (matchesTagSlug(tag, candidateSlug)) {
      return tag;
    }
  }
  return candidateSlug;
}
