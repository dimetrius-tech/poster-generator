/** A safe base file name for a poster, e.g. "Summer sale!" → "summer-sale" ("poster" if empty). */
export function fileSlug(name: string): string {
  const slug = name
    .normalize("NFKD")
    .replace(/[̀-ͯ]/g, "") // accents: "Café" → "Cafe"
    .toLowerCase()
    .replace(/[^\p{L}\p{N}]+/gu, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 60)
    .replace(/-+$/, "");
  return slug || "poster";
}
