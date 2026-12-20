import { isAdultContent } from "../normalize";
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

interface FlameSeriesRaw {
  series_id?: number;
  id?: number;
  title: string;
  altTitles?: string[] | string;
  description?: string;
  cover?: string;
  status?: string;
  author?: string[];
  artist?: string[];
  tags?: string[];
  last_edit?: number;
}

interface FlameChapterRaw {
  chapter_id: number;
  series_id: number;
  chapter: string;
  title?: string;
  token: string;
  release_date?: number;
}

interface FlameChapterImageRaw {
  name: string;
  width?: number;
  height?: number;
}

function extractNextData<T>(html: string): T | null {
  const match = html.match(
    /<script id="__NEXT_DATA__" type="application\/json">([\s\S]*?)<\/script>/,
  );
  if (!match?.[1]) return null;
  try {
    return JSON.parse(match[1]) as T;
  } catch {
    return null;
  }
}

function flameCoverUrl(seriesId: number, cover?: string): string {
  if (!cover) return "";
  if (cover.startsWith("http")) return cover;
  return `https://cdn.flamecomics.xyz/uploads/images/series/${seriesId}/${cover}`;
}

let cachedCatalog: { items: FlameSeriesRaw[]; expiresAt: number } | null = null;

async function fetchFlameCatalog(): Promise<FlameSeriesRaw[]> {
  if (cachedCatalog && cachedCatalog.expiresAt > Date.now()) {
    return cachedCatalog.items;
  }
  const resp = await fetch("https://flamecomics.xyz/browse", {
    headers: { "User-Agent": UA },
    signal: AbortSignal.timeout(12000),
  });
  if (!resp.ok) throw new Error(`FlameComics browse failed: HTTP ${resp.status}`);
  const nd = extractNextData<{ props?: { pageProps?: { series?: FlameSeriesRaw[] } } }>(
    await resp.text(),
  );
  const items = nd?.props?.pageProps?.series ?? [];
  cachedCatalog = { items, expiresAt: Date.now() + 10 * 60 * 1000 };
  return items;
}

export const flamecomicsAdapter: SourceAdapter = {
  id: "flamecomics-en",
  name: "Flame Comics",
  language: "en",
  baseUrl: "https://flamecomics.xyz",
  allowedImageHosts: ["cdn.flamecomics.xyz", "flamecomics.xyz"],
  mode: "http",
  rateLimitRpm: 60,

  async getLatestUpdates(page = 1): Promise<ScrapedSeriesSummary[]> {
    const all = await fetchFlameCatalog();
    const valid = all.filter((s) => {
      const id = s.series_id ?? s.id;
      return typeof id === "number" && Number.isFinite(id) && Boolean(s.title);
    });
    const sorted = [...valid].sort((a, b) => (b.last_edit ?? 0) - (a.last_edit ?? 0));
    const slice = sorted.slice((page - 1) * 24, page * 24);
    return slice.map((s) => {
      const id = (s.series_id ?? s.id)!;
      const genres = Array.isArray(s.tags) ? s.tags : [];
      return {
        externalId: String(id),
        title: s.title,
        sourceUrl: `https://flamecomics.xyz/series/${id}`,
        coverUrl: flameCoverUrl(id, s.cover),
        genres,
        isAdult: isAdultContent({ title: s.title, genres }),
      };
    });
  },

  async search(query: string): Promise<ScrapedSeriesSummary[]> {
    const q = query.trim().toLowerCase();
    const all = await fetchFlameCatalog();
    const matched = all.filter((s) => {
      const id = s.series_id ?? s.id;
      if (typeof id !== "number" || !Number.isFinite(id) || !s.title) return false;
      if (s.title.toLowerCase().includes(q)) return true;
      if (Array.isArray(s.altTitles)) {
        return s.altTitles.some((t) => t.toLowerCase().includes(q));
      }
      if (typeof s.altTitles === "string") {
        return s.altTitles.toLowerCase().includes(q);
      }
      return false;
    });
    return matched.slice(0, 24).map((s) => {
      const id = (s.series_id ?? s.id)!;
      const genres = Array.isArray(s.tags) ? s.tags : [];
      return {
        externalId: String(id),
        title: s.title,
        sourceUrl: `https://flamecomics.xyz/series/${id}`,
        coverUrl: flameCoverUrl(id, s.cover),
        genres,
        isAdult: isAdultContent({ title: s.title, genres }),
      };
    });
  },

  async getSeriesDetail(externalId: string): Promise<ScrapedSeriesDetail> {
    const seriesId = Number.parseInt(externalId, 10);
    const sourceUrl = `https://flamecomics.xyz/series/${externalId}`;
    const resp = await fetch(sourceUrl, {
      headers: { "User-Agent": UA },
      signal: AbortSignal.timeout(12000),
    });
    if (resp.status === 404) {
      throw new Error("This title is not available on Flame Comics (HTTP 404).");
    }
    if (!resp.ok) throw new Error(`FlameComics detail failed: HTTP ${resp.status}`);

    const nd = extractNextData<{ props?: { pageProps?: { series?: FlameSeriesRaw } } }>(
      await resp.text(),
    );
    const s = nd?.props?.pageProps?.series;
    if (!s) throw new Error("FlameComics returned empty series metadata.");

    const statusRaw = (s.status ?? "").toLowerCase();
    let status: SeriesStatus = "ongoing";
    if (statusRaw.includes("complete")) status = "completed";
    else if (statusRaw.includes("hiatus")) status = "hiatus";

    const cleanSynopsis = (s.description ?? "").replace(/<[^>]+>/g, " ").replace(/\s+/g, " ").trim();

    return {
      externalId: String(s.series_id || seriesId),
      title: s.title,
      altTitles: Array.isArray(s.altTitles) ? s.altTitles : [],
      sourceUrl,
      coverUrl: flameCoverUrl(s.series_id || seriesId, s.cover),
      synopsis: cleanSynopsis,
      author: Array.isArray(s.author) ? s.author.join(", ") : undefined,
      artist: Array.isArray(s.artist) ? s.artist.join(", ") : undefined,
      status,
      genres: Array.isArray(s.tags) ? s.tags.slice(0, 8) : [],
    };
  },

  async getChapterList(externalId: string): Promise<ScrapedChapter[]> {
    const resp = await fetch(`https://flamecomics.xyz/series/${externalId}`, {
      headers: { "User-Agent": UA },
      signal: AbortSignal.timeout(12000),
    });
    if (!resp.ok) throw new Error(`FlameComics chapters failed: HTTP ${resp.status}`);

    const nd = extractNextData<{ props?: { pageProps?: { chapters?: FlameChapterRaw[] } } }>(
      await resp.text(),
    );
    const raw = nd?.props?.pageProps?.chapters ?? [];
    return raw
      .map((ch) => ({
        externalId: `${externalId}~${ch.token}`,
        chapterNumber: Number.parseFloat(ch.chapter) || 0,
        title: ch.title || `Chapter ${Number.parseFloat(ch.chapter) || ch.chapter}`,
        publishedAt: ch.release_date ? new Date(ch.release_date * 1000) : undefined,
      }))
      .sort((a, b) => b.chapterNumber - a.chapterNumber);
  },

  async getChapterPages(chapterExternalId: string): Promise<ScrapedPage[]> {
    const [seriesId, token] = chapterExternalId.split("~");
    if (!seriesId || !token) throw new Error("Invalid FlameComics chapter identifier.");

    const resp = await fetch(`https://flamecomics.xyz/series/${seriesId}/${token}`, {
      headers: { "User-Agent": UA },
      signal: AbortSignal.timeout(15000),
    });
    if (!resp.ok) throw new Error(`FlameComics pages failed: HTTP ${resp.status}`);

    const nd = extractNextData<{
      props?: { pageProps?: { chapter?: { images?: Record<string, FlameChapterImageRaw> } } };
    }>(await resp.text());
    const imagesObj = nd?.props?.pageProps?.chapter?.images ?? {};
    const orderedKeys = Object.keys(imagesObj).sort(
      (a, b) => Number.parseInt(a, 10) - Number.parseInt(b, 10),
    );

    return orderedKeys.map((key, idx) => {
      const img = imagesObj[key]!;
      return {
        index: idx,
        imageUrl: `https://cdn.flamecomics.xyz/uploads/images/series/${seriesId}/${token}/${img.name}`,
        width: img.width,
        height: img.height,
      };
    });
  },

  getImageHeaders(): Record<string, string> {
    return {
      Referer: "https://flamecomics.xyz/",
      "User-Agent": UA,
    };
  },

  async healthCheck(): Promise<AdapterHealthResult> {
    const start = Date.now();
    try {
      const resp = await fetch("https://flamecomics.xyz/browse", {
        headers: { "User-Agent": UA },
        signal: AbortSignal.timeout(8000),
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

