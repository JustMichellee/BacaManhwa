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

const UA =
  "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/134.0.0.0 Safari/537.36";

interface AtsuDoc {
  id: string;
  title: string;
  englishTitle?: string;
  otherNames?: string[];
  poster?: string;
  type?: string;
  isAdult?: boolean;
  genres?: string[];
  tags?: string[];
}

interface AtsuSearchResponse {
  found?: number;
  hits?: Array<{ document?: AtsuDoc }>;
}

interface AtsuDetailResponse {
  mangaPage?: {
    id: string;
    title: string;
    englishTitle?: string;
    otherNames?: string[];
    synopsis?: string;
    status?: string;
    poster?: { image?: string } | string;
    authors?: Array<{ name?: string }>;
    tags?: Array<{ name?: string; isSpoiler?: boolean }>;
  };
}

interface AtsuChaptersResponse {
  chapters?: Array<{
    id: string;
    title?: string;
    number?: number;
    createdAt?: number;
    pageCount?: number;
  }>;
}

interface AtsuReadResponse {
  readChapter?: {
    pages?: Array<{
      image: string;
      number: number;
      width?: number;
      height?: number;
    }>;
  };
}

function toAtsuPosterUrl(path: string | undefined): string {
  if (!path) return "";
  if (path.startsWith("http://") || path.startsWith("https://")) return path;
  const cleaned = path.replace(/^\/+/, "");
  const withStatic = cleaned.startsWith("static/") ? cleaned : `static/${cleaned}`;
  return `https://atsu.moe/${withStatic}`;
}

function toAtsuPageUrl(path: string | undefined): string {
  if (!path) return "";
  if (path.startsWith("http://") || path.startsWith("https://")) return path;
  const cleaned = path.replace(/^\/+/, "");
  const withStatic = cleaned.startsWith("static/") ? cleaned : `static/${cleaned}`;
  return `https://cdn.atsu.moe/${withStatic}`;
}

function mapHits(data: AtsuSearchResponse): ScrapedSeriesSummary[] {
  const results: ScrapedSeriesSummary[] = [];
  for (const hit of data.hits ?? []) {
    const doc = hit.document;
    if (!doc?.id || !doc.title) continue;
    const genres = [...(doc.genres ?? []), ...(doc.tags ?? [])];
    const title = doc.englishTitle || doc.title;
    results.push({
      externalId: doc.id,
      title,
      sourceUrl: `https://atsu.moe/manga/${doc.id}`,
      coverUrl: toAtsuPosterUrl(doc.poster),
      genres,
      isAdult: isAdultContent({
        title,
        genres,
        explicitFlag: Boolean(doc.isAdult),
      }),
    });
  }
  return results;
}

export const atsumaruAdapter: SourceAdapter = {
  id: "atsumaru-en",
  name: "Atsumaru",
  language: "en",
  baseUrl: "https://atsu.moe",
  allowedImageHosts: ["atsu.moe", "cdn.atsu.moe", "static.atsu.moe"],
  mode: "http",
  rateLimitRpm: 90,

  async getLatestUpdates(page = 1): Promise<ScrapedSeriesSummary[]> {
    const url = `https://atsu.moe/collections/manga/documents/search?q=*&query_by=title&filter_by=type:=Manhwa&per_page=24&page=${page}`;
    const resp = await fetch(url, {
      headers: { "User-Agent": UA, Referer: "https://atsu.moe/" },
      signal: AbortSignal.timeout(12000),
    });
    if (!resp.ok) throw new Error(`Atsumaru latest failed: HTTP ${resp.status}`);
    return mapHits((await resp.json()) as AtsuSearchResponse);
  },

  async search(query: string, page = 1): Promise<ScrapedSeriesSummary[]> {
    const encoded = encodeURIComponent(query.trim());
    const url = `https://atsu.moe/collections/manga/documents/search?q=${encoded}&query_by=title,englishTitle,otherNames&per_page=24&page=${page}`;
    const resp = await fetch(url, {
      headers: { "User-Agent": UA, Referer: "https://atsu.moe/" },
      signal: AbortSignal.timeout(12000),
    });
    if (!resp.ok) throw new Error(`Atsumaru search failed: HTTP ${resp.status}`);
    return mapHits((await resp.json()) as AtsuSearchResponse);
  },

  async getSeriesDetail(externalId: string): Promise<ScrapedSeriesDetail> {
    const id = externalId.trim();
    const resp = await fetch(`https://atsu.moe/api/manga/page?id=${encodeURIComponent(id)}`, {
      headers: { "User-Agent": UA, Referer: "https://atsu.moe/" },
      signal: AbortSignal.timeout(12000),
    });
    if (resp.status === 404) {
      throw new Error("This title is not available on Atsumaru (HTTP 404).");
    }
    if (!resp.ok) throw new Error(`Atsumaru detail failed: HTTP ${resp.status}`);

    const json = (await resp.json()) as AtsuDetailResponse;
    const mp = json.mangaPage;
    if (!mp) throw new Error("Atsumaru returned empty series metadata.");

    const rawPoster = typeof mp.poster === "string" ? mp.poster : mp.poster?.image;
    const statusRaw = (mp.status ?? "").toLowerCase();
    let status: SeriesStatus = "ongoing";
    if (statusRaw.includes("complete") || statusRaw.includes("finish")) status = "completed";
    else if (statusRaw.includes("hiatus")) status = "hiatus";

    const genres = (mp.tags ?? [])
      .filter((t) => !t.isSpoiler && t.name)
      .slice(0, 8)
      .map((t) => t.name!);

    return {
      externalId: id,
      title: mp.englishTitle || mp.title,
      altTitles: mp.otherNames ?? [],
      sourceUrl: `https://atsu.moe/manga/${id}`,
      coverUrl: toAtsuPosterUrl(rawPoster),
      synopsis: cleanSynopsis(mp.synopsis ?? ""),
      author: mp.authors?.map((a) => a.name).filter(Boolean).join(", ") || undefined,
      status,
      genres,
    };
  },

  async getChapterList(externalId: string): Promise<ScrapedChapter[]> {
    const id = externalId.trim();
    const resp = await fetch(
      `https://atsu.moe/api/manga/allChapters?mangaId=${encodeURIComponent(id)}`,
      {
        headers: { "User-Agent": UA, Referer: "https://atsu.moe/" },
        signal: AbortSignal.timeout(12000),
      },
    );
    if (!resp.ok) throw new Error(`Atsumaru chapters failed: HTTP ${resp.status}`);

    const json = (await resp.json()) as AtsuChaptersResponse;
    const bestByNumber = new Map<number, { chapter: ScrapedChapter; pageCount: number }>();

    // Atsumaru can return multiple scanlator releases per chapter number; keep the one with the most pages
    for (const ch of json.chapters ?? []) {
      const num = typeof ch.number === "number" ? ch.number : 0;
      const pageCount = typeof ch.pageCount === "number" ? ch.pageCount : 0;
      const candidate: ScrapedChapter = {
        externalId: `${id}~${ch.id}`,
        chapterNumber: num,
        title: ch.title || `Chapter ${num}`,
        publishedAt: ch.createdAt ? new Date(ch.createdAt) : undefined,
      };
      const existing = bestByNumber.get(num);
      if (!existing || pageCount > existing.pageCount) {
        bestByNumber.set(num, { chapter: candidate, pageCount });
      }
    }

    return Array.from(bestByNumber.values())
      .map((entry) => entry.chapter)
      .sort((a, b) => b.chapterNumber - a.chapterNumber);
  },

  async getChapterPages(chapterExternalId: string): Promise<ScrapedPage[]> {
    const [mangaId, chapterId] = chapterExternalId.split("~");
    if (!mangaId || !chapterId) {
      throw new Error("Invalid Atsumaru chapter identifier.");
    }
    const resp = await fetch(
      `https://atsu.moe/api/read/chapter?mangaId=${encodeURIComponent(mangaId)}&chapterId=${encodeURIComponent(chapterId)}`,
      {
        headers: { "User-Agent": UA, Referer: "https://atsu.moe/" },
        signal: AbortSignal.timeout(15000),
      },
    );
    if (!resp.ok) throw new Error(`Atsumaru pages failed: HTTP ${resp.status}`);

    const json = (await resp.json()) as AtsuReadResponse;
    const rawPages = json.readChapter?.pages ?? [];
    return rawPages.map((p, idx) => ({
      index: idx,
      imageUrl: toAtsuPageUrl(p.image),
      width: p.width,
      height: p.height,
    }));
  },

  getImageHeaders(): Record<string, string> {
    return {
      Referer: "https://atsu.moe/",
      "User-Agent": UA,
    };
  },

  async healthCheck(): Promise<AdapterHealthResult> {
    const start = Date.now();
    try {
      const resp = await fetch(
        "https://atsu.moe/collections/manga/documents/search?q=*&query_by=title&per_page=1",
        {
          headers: { "User-Agent": UA, Referer: "https://atsu.moe/" },
          signal: AbortSignal.timeout(8000),
        },
      );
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

