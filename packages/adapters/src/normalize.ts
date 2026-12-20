/**
 * Normalizes a manhwa title for canonical deduplication across ID and EN sources.
 * Strips bracketed tags like [Official], (Manhwa), punctuation, and extra whitespace.
 */
export function normalizeTitle(raw: string): string {
  return raw
    .toLowerCase()
    .replace(/\[[^\]]*\]|\([^)]*\)/g, " ")
    .replace(/['’`]/g, "")
    .replace(/[^a-z0-9\s]/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

/**
 * Generates a URL-safe canonical slug from a title.
 */
export function slugifyTitle(raw: string): string {
  return normalizeTitle(raw).replace(/\s+/g, "-");
}

/**
 * Parses chapter labels like "Season 2 - Chapter 42.5", "Ch. 09", "Episode 120 - Finale"
 * into a canonical numeric chapter number. Prefers numbers explicitly preceded by
 * Chapter / Ch / Episode / Ep / Bab so "Season 2" or "Vol. 1" are never misread.
 */
export function parseChapterNumber(raw: string): number {
  const cleaned = raw.replace(/,/g, ".");
  const explicitMatch = cleaned.match(
    /(?:ch(?:apter)?|ep(?:isode)?|bab)\.?\s*#?\s*(\d+(?:\.\d+)?)/i,
  );
  if (explicitMatch?.[1]) {
    const parsed = Number.parseFloat(explicitMatch[1]);
    if (Number.isFinite(parsed)) return parsed;
  }
  const fallbackMatch = cleaned.match(/(\d+(?:\.\d+)?)/);
  if (!fallbackMatch?.[1]) {
    return 0;
  }
  const parsed = Number.parseFloat(fallbackMatch[1]);
  return Number.isFinite(parsed) ? parsed : 0;
}

const ADULT_GENRE_TOKENS = new Set([
  "adult",
  "mature",
  "smut",
  "erotica",
  "hentai",
  "ecchi",
  "nsfw",
  "18+",
  "r18",
  "r-18",
  "pornhwa",
  "doujinshi",
  "borderline h",
  "sexual content",
  "dewasa",
]);

const ADULT_TITLE_PATTERN = /\b(18\+|r-?18|nsfw|uncensored|hentai|smut|pornhwa|erotica|adult)\b/i;

/**
 * Determines whether a series should be classified as adult/mature content
 * based on explicit source flags, genre/tag lists, or title markers.
 */
export function isAdultContent(input: {
  title?: string;
  genres?: string[];
  explicitFlag?: boolean;
}): boolean {
  if (input.explicitFlag) return true;
  if (input.genres) {
    for (const raw of input.genres) {
      const norm = raw.trim().toLowerCase();
      if (ADULT_GENRE_TOKENS.has(norm)) return true;
      if (/\b(adult|mature|smut|erotica|hentai|ecchi|18\+|nsfw|dewasa)\b/i.test(norm)) {
        return true;
      }
    }
  }
  if (input.title && ADULT_TITLE_PATTERN.test(input.title)) {
    return true;
  }
  return false;
}

/**
 * Strips raw Markdown metadata blocks (e.g. MangaDex "--- **Original Webtoon:** ..."),
 * raw URLs, and Markdown formatting from scraped synopses so descriptions read cleanly.
 */
export function cleanSynopsis(raw: string): string {
  if (!raw) return "";
  let text = raw;
  // Cut off MangaDex-style horizontal-rule footer sections
  text = text.replace(/\s*-{3,}\s*[\s\S]*$/m, "");
  text = text.replace(/\s*\*\*(?:Original Webtoon|Official Translations?|Links?|Note|Source)s?:?\*\*[\s\S]*$/i, "");
  // Convert Markdown links [label](url) -> label
  text = text.replace(/\[([^\]]+)\]\((?:https?:\/\/[^)]+)\)/g, "$1");
  // Remove stray raw URLs
  text = text.replace(/https?:\/\/\S+/g, "");
  // Strip Markdown bold/italic/heading markers
  text = text.replace(/[*_~`#>]+/g, "");
  // Collapse excess blank lines and whitespace
  text = text.replace(/\r\n/g, "\n").replace(/\n{3,}/g, "\n\n").replace(/[ \t]{2,}/g, " ").trim();
  return text;
}

