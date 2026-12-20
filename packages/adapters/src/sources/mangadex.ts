import { cleanSynopsis, isAdultContent } from "../normalize";
import type {
  AdapterHealthResult,
  ScrapedChapter,
  ScrapedPage,
  ScrapedSeriesDetail,
  ScrapedSeriesSummary,
  SeriesStatus,
  SourceAdapter,
} from "../types";

const UA = "BacaManhwa/1.0 (https://github.com/JustMichellee/BacaManhwa)";
const API_BASE = "https://api.mangadex.org";

interface MdTag {
  attributes?: { name?: { en?: string } };
}

interface MdRelationship {
  id: string;
  type: string;
  attributes?: { fileName?: string; name?: string };
}

interface MdManga {
  id: string;
  attributes: {
    title?: Record<string, string>;
    altTitles?: Array<Record<string, string>>;
    description?: Record<string, string>;
    status?: string;
    contentRating?: string;
    tags?: MdTag[];
  };
  relationships?: MdRelationship[];
}

interface MdChapter {
  id: string;
  attributes: {
    chapter?: string | null;
    title?: string | null;
    publishAt?: string;
    pages?: number;
  };
}

function pickTitle(titleMap?: Record<string, string>, altTitles?: Array<Record<string, string>>): string {
  if (titleMap) {
    if (titleMap.en) return titleMap.en;
    if (titleMap.id) return titleMap.id;
    const first = Object.values(titleMap)[0];
    if (first) return first;
  }
  if (altTitles) {
    for (const alt of altTitles) {
      if (alt.en) return alt.en;
      if (alt.id) return alt.id;
    }
  }
  return "Untitled";
}

function extractCover(manga: MdManga): string {
  const rel = manga.relationships?.find((r) => r.type === "cover_art");
  const fileName = rel?.attributes?.fileName;
  if (!fileName) return "";
  return `https://uploads.mangadex.org/covers/${manga.id}/${fileName}.512.jpg`;
}

function extractGenres(manga: MdManga): string[] {
  return (manga.attributes.tags ?? [])
    .map((t) => t.attributes?.name?.en)
    .filter((n): n is string => Boolean(n));
}

function mapMangaList(items: MdManga[]): ScrapedSeriesSummary[] {
  return items.map((m) => {
    const title = pickTitle(m.attributes.title, m.attributes.altTitles);
    const genres = extractGenres(m);
    const rating = m.attributes.contentRating ?? "safe";
    const explicitAdult = rating === "erotica" || rating === "pornographic";

    return {
      externalId: m.id,
      title,
      sourceUrl: `https://mangadex.org/title/${m.id}`,
      coverUrl: extractCover(m),
      genres,
      isAdult: isAdultContent({ title, genres, explicitFlag: explicitAdult }),
    };
  });
}

export const mangadexIdAdapter: SourceAdapter = {
  id: "mangadex-id",
  name: "MangaDex",
  language: "id",
  baseUrl: "https://mangadex.org",
  allowedImageHosts: ["uploads.mangadex.org", "mangadex.org", "mangadex.network"],
  mode: "http",
  rateLimitRpm: 120,

  async getLatestUpdates(page = 1): Promise<ScrapedSeriesSummary[]> {
    const limit = 24;
    const offset = Math.max(0, (page - 1) * limit);
    const params = new URLSearchParams({
      limit: String(limit),
      offset: String(offset),
      "order[latestUploadedChapter]": "desc",
    });
    params.append("originalLanguage[]", "ko");
    params.append("availableTranslatedLanguage[]", "id");
    params.append("includes[]", "cover_art");
    params.append("contentRating[]", "safe");
    params.append("contentRating[]", "suggestive");
    params.append("contentRating[]", "erotica");

    const resp = await fetch(`${API_BASE}/manga?${params.toString()}`, {
      headers: { "User-Agent": UA },
      signal: AbortSignal.timeout(10000),
    });
    if (!resp.ok) throw new Error(`MangaDex latest failed: HTTP ${resp.status}`);
    const json = (await resp.json()) as { data?: MdManga[] };
    return mapMangaList(json.data ?? []);
  },

  async search(query: string, page = 1): Promise<ScrapedSeriesSummary[]> {
    const limit = 24;
    const offset = Math.max(0, (page - 1) * limit);
    const params = new URLSearchParams({
      title: query.trim(),
      limit: String(limit),
      offset: String(offset),
      "order[relevance]": "desc",
    });
    params.append("availableTranslatedLanguage[]", "id");
    params.append("includes[]", "cover_art");
    params.append("contentRating[]", "safe");
    params.append("contentRating[]", "suggestive");
    params.append("contentRating[]", "erotica");

    const resp = await fetch(`${API_BASE}/manga?${params.toString()}`, {
      headers: { "User-Agent": UA },
      signal: AbortSignal.timeout(10000),
    });
    if (!resp.ok) throw new Error(`MangaDex search failed: HTTP ${resp.status}`);
    const json = (await resp.json()) as { data?: MdManga[] };
    return mapMangaList(json.data ?? []);
  },

  async getSeriesDetail(externalId: string): Promise<ScrapedSeriesDetail> {
    const id = externalId.trim();
    const params = new URLSearchParams();
    params.append("includes[]", "cover_art");
    params.append("includes[]", "author");
    params.append("includes[]", "artist");

    const resp = await fetch(`${API_BASE}/manga/${encodeURIComponent(id)}?${params.toString()}`, {
      headers: { "User-Agent": UA },
      signal: AbortSignal.timeout(10000),
    });
    if (resp.status === 404) {
      throw new Error("This title is not available on MangaDex (HTTP 404).");
    }
    if (!resp.ok) throw new Error(`MangaDex detail failed: HTTP ${resp.status}`);

    const json = (await resp.json()) as { data?: MdManga };
    const m = json.data;
    if (!m) throw new Error("MangaDex returned empty metadata.");

    const title = pickTitle(m.attributes.title, m.attributes.altTitles);
    const altTitles = (m.attributes.altTitles ?? [])
      .map((obj) => Object.values(obj)[0])
      .filter((t): t is string => Boolean(t) && t !== title);

    const desc = m.attributes.description ?? {};
    const synopsis = cleanSynopsis(desc.id || desc.en || Object.values(desc)[0] || "");
    const genres = extractGenres(m);
    const rating = m.attributes.contentRating ?? "safe";
    const explicitAdult = rating === "erotica" || rating === "pornographic";

    const author = m.relationships
      ?.filter((r) => r.type === "author")
      .map((r) => r.attributes?.name)
      .filter(Boolean)
      .join(", ");

    const rawStatus = (m.attributes.status ?? "").toLowerCase();
    let status: SeriesStatus = "ongoing";
    if (rawStatus === "completed") status = "completed";
    else if (rawStatus === "hiatus") status = "hiatus";

    return {
      externalId: id,
      title,
      altTitles,
      sourceUrl: `https://mangadex.org/title/${id}`,
      coverUrl: extractCover(m),
      synopsis,
      author: author || undefined,
      status,
      genres,
      isAdult: isAdultContent({ title, genres, explicitFlag: explicitAdult }),
    };
  },

  async getChapterList(externalId: string): Promise<ScrapedChapter[]> {
    const id = externalId.trim();
    const byNumber = new Map<number, { chapter: ScrapedChapter; pages: number }>();
    const pageLimit = 500;
    let offset = 0;
    let total = pageLimit;

    // Paginate MangaDex feed up to 1500 chapters so long series are never truncated
    while (offset < total && offset < 1500) {
      const params = new URLSearchParams({
        limit: String(pageLimit),
        offset: String(offset),
        "order[chapter]": "desc",
      });
      params.append("translatedLanguage[]", "id");
      params.append("contentRating[]", "safe");
      params.append("contentRating[]", "suggestive");
      params.append("contentRating[]", "erotica");

      const resp = await fetch(
        `${API_BASE}/manga/${encodeURIComponent(id)}/feed?${params.toString()}`,
        {
          headers: { "User-Agent": UA },
          signal: AbortSignal.timeout(10000),
        },
      );
      if (!resp.ok) throw new Error(`MangaDex chapters failed: HTTP ${resp.status}`);

      const json = (await resp.json()) as { data?: MdChapter[]; total?: number };
      const batch = json.data ?? [];
      total = typeof json.total === "number" ? json.total : batch.length;

      for (const ch of batch) {
        const pageCount = ch.attributes.pages ?? 0;
        if (pageCount === 0) continue;
        const num = ch.attributes.chapter ? Number.parseFloat(ch.attributes.chapter) : 0;
        if (!Number.isFinite(num)) continue;
        const existing = byNumber.get(num);
        if (!existing || pageCount > existing.pages) {
          byNumber.set(num, {
            pages: pageCount,
            chapter: {
              externalId: ch.id,
              chapterNumber: num,
              title: ch.attributes.title || `Chapter ${num}`,
              publishedAt: ch.attributes.publishAt ? new Date(ch.attributes.publishAt) : undefined,
            },
          });
        }
      }

      if (batch.length < pageLimit) break;
      offset += pageLimit;
    }

    return Array.from(byNumber.values())
      .map((entry) => entry.chapter)
      .sort((a, b) => b.chapterNumber - a.chapterNumber);
  },

  async getChapterPages(chapterExternalId: string): Promise<ScrapedPage[]> {
    const chId = chapterExternalId.trim();
    const resp = await fetch(`${API_BASE}/at-home/server/${encodeURIComponent(chId)}`, {
      headers: { "User-Agent": UA },
      signal: AbortSignal.timeout(12000),
    });
    if (!resp.ok) throw new Error(`MangaDex pages failed: HTTP ${resp.status}`);

    const json = (await resp.json()) as {
      baseUrl?: string;
      chapter?: { hash?: string; data?: string[]; dataSaver?: string[] };
    };

    const baseUrl = json.baseUrl;
    const hash = json.chapter?.hash;
    const files = json.chapter?.data ?? [];
    if (!baseUrl || !hash) return [];

    return files.map((file, idx) => ({
      index: idx,
      imageUrl: `${baseUrl}/data/${hash}/${file}`,
    }));
  },

  getImageHeaders(): Record<string, string> {
    return {
      Referer: "https://mangadex.org/",
      "User-Agent": UA,
    };
  },

  async healthCheck(): Promise<AdapterHealthResult> {
    const start = Date.now();
    try {
      const resp = await fetch(`${API_BASE}/ping`, {
        headers: { "User-Agent": UA },
        signal: AbortSignal.timeout(6000),
      });
      return {
        ok: resp.ok,
        latencyMs: Date.now() - start,
        error: resp.ok ? undefined : `HTTP ${resp.status}`,
      };
    } catch (err) {
      return {
        ok: false,
        latencyMs: Date.now() - start,
        error: err instanceof Error ? err.message : "Unknown error",
      };
    }
  },
};

