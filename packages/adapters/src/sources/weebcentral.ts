import * as cheerio from "cheerio";
import { isAdultContent, parseChapterNumber } from "../normalize";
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

function normalizeUrl(raw: string | undefined): string {
  if (!raw) return "";
  if (raw.startsWith("//")) return `https:${raw}`;
  if (raw.startsWith("http://") || raw.startsWith("https://")) return raw;
  return `https://weebcentral.com/${raw.replace(/^\/+/, "")}`;
}

function parseWeebCentralListing(html: string): ScrapedSeriesSummary[] {
  const $ = cheerio.load(html);
  const results: ScrapedSeriesSummary[] = [];
  const seen = new Set<string>();

  $("article").each((_, el) => {
    const href = $(el).find('a[href*="/series/"]').first().attr("href");
    if (!href) return;

    const match = href.match(/\/series\/([^/]+)/);
    const seriesId = match?.[1];
    if (!seriesId || seen.has(seriesId)) return;

    const title =
      $(el).find("a.link").first().text().trim() ||
      $(el).find("img").attr("alt")?.replace(/\s+cover$/i, "").trim() ||
      "";
    if (!title) return;

    seen.add(seriesId);
    const img =
      $(el).find("img").attr("src") ||
      $(el).find("source").attr("srcset")?.split(/\s+/)[0] ||
      "";

    const cardText = $(el).text().replace(/\s+/g, " ").trim();
    const genres = cardText ? [cardText] : [];

    results.push({
      externalId: seriesId,
      title,
      sourceUrl: normalizeUrl(href),
      coverUrl: normalizeUrl(img),
      isAdult: isAdultContent({ title, genres }),
    });
  });

  return results;
}

export const weebcentralAdapter: SourceAdapter = {
  id: "weebcentral-en",
  name: "WeebCentral",
  language: "en",
  baseUrl: "https://weebcentral.com",
  allowedImageHosts: [
    "weebcentral.com",
    "compsci88.com",
    "temp.compsci88.com",
    "lastation.us",
    "scans.lastation.us",
    "lowee.us",
    "official.lowee.us",
    "planeptune.us",
    "hot.planeptune.us",
    "leanbox.us",
  ],
  mode: "http",
  rateLimitRpm: 60,

  async getLatestUpdates(page = 1): Promise<ScrapedSeriesSummary[]> {
    const limit = 24;
    const offset = Math.max(0, (page - 1) * limit);
    const url = `https://weebcentral.com/search/data?included_type=Manhwa&sort=Latest+Updates&order=Descending&display_mode=Full+Display&limit=${limit}&offset=${offset}`;
    const resp = await fetch(url, {
      headers: { "User-Agent": UA, "HX-Request": "true" },
      signal: AbortSignal.timeout(12000),
    });
    if (!resp.ok) throw new Error(`WeebCentral latest failed: HTTP ${resp.status}`);
    return parseWeebCentralListing(await resp.text());
  },

  async search(query: string, page = 1): Promise<ScrapedSeriesSummary[]> {
    const limit = 24;
    const offset = Math.max(0, (page - 1) * limit);
    const encoded = encodeURIComponent(query.trim());
    // Omit included_type on search so romance/fantasy manhwa tagged loosely still appear
    const url = `https://weebcentral.com/search/data?text=${encoded}&sort=Best+Match&display_mode=Full+Display&limit=${limit}&offset=${offset}`;
    const resp = await fetch(url, {
      headers: { "User-Agent": UA, "HX-Request": "true" },
      signal: AbortSignal.timeout(12000),
    });
    if (!resp.ok) throw new Error(`WeebCentral search failed: HTTP ${resp.status}`);
    return parseWeebCentralListing(await resp.text());
  },

  async getSeriesDetail(externalId: string): Promise<ScrapedSeriesDetail> {
    const seriesId = externalId.replace(/^\/+|\/+$/g, "");
    const sourceUrl = `https://weebcentral.com/series/${seriesId}`;
    const resp = await fetch(sourceUrl, {
      headers: { "User-Agent": UA },
      signal: AbortSignal.timeout(12000),
    });
    if (!resp.ok) throw new Error(`WeebCentral detail failed: HTTP ${resp.status}`);

    const $ = cheerio.load(await resp.text());
    const title = $("h1").first().text().trim() || seriesId;
    const coverUrl = normalizeUrl(
      $("picture img").first().attr("src") || $("img[alt*='cover']").first().attr("src") || "",
    );

    let synopsis = "";
    $("section, li").each((_, el) => {
      const heading = $(el).find("strong").first().text().trim().toLowerCase();
      if (heading === "description" && !synopsis) {
        synopsis = $(el).find("p").text().trim();
      }
    });

    const genres = $('a[href*="included_tag="]')
      .map((_, a) => $(a).text().trim())
      .get()
      .filter(Boolean);

    const author = $('a[href*="author="]').first().text().trim() || undefined;
    const statusText = $('a[href*="included_status="]').first().text().trim().toLowerCase();
    let status: SeriesStatus = "ongoing";
    if (statusText.includes("complete")) status = "completed";
    else if (statusText.includes("hiatus")) status = "hiatus";

    return {
      externalId: seriesId,
      title,
      altTitles: [],
      sourceUrl,
      coverUrl,
      synopsis,
      author,
      status,
      genres: Array.from(new Set(genres)),
    };
  },

  async getChapterList(externalId: string): Promise<ScrapedChapter[]> {
    const seriesId = externalId.replace(/^\/+|\/+$/g, "");
    const url = `https://weebcentral.com/series/${seriesId}/full-chapter-list`;
    const resp = await fetch(url, {
      headers: { "User-Agent": UA, "HX-Request": "true" },
      signal: AbortSignal.timeout(12000),
    });
    if (!resp.ok) throw new Error(`WeebCentral chapters failed: HTTP ${resp.status}`);

    const $ = cheerio.load(await resp.text());
    const chapters: ScrapedChapter[] = [];
    const seen = new Set<string>();

    $('a[href*="/chapters/"]').each((_, a) => {
      const href = $(a).attr("href");
      const match = href?.match(/\/chapters\/([^/]+)/);
      const chapterExtId = match?.[1];
      if (!chapterExtId || seen.has(chapterExtId)) return;
      seen.add(chapterExtId);

      const label =
        $(a).find("span.grow span").first().text().trim() ||
        $(a).text().replace(/\s+/g, " ").trim();
      const chapterNumber = parseChapterNumber(label);

      chapters.push({
        externalId: chapterExtId,
        chapterNumber,
        title: label,
      });
    });

    return chapters;
  },

  async getChapterPages(chapterExternalId: string): Promise<ScrapedPage[]> {
    const chId = chapterExternalId.replace(/^\/+|\/+$/g, "");
    const url = `https://weebcentral.com/chapters/${chId}/images?is_prev=False&current_page=1&reading_style=long_strip`;
    const resp = await fetch(url, {
      headers: { "User-Agent": UA, "HX-Request": "true" },
      signal: AbortSignal.timeout(15000),
    });
    if (!resp.ok) throw new Error(`WeebCentral pages failed: HTTP ${resp.status}`);

    const $ = cheerio.load(await resp.text());
    const pages: ScrapedPage[] = [];

    $("img").each((_, img) => {
      const imageUrl = normalizeUrl($(img).attr("src"));
      if (!imageUrl || !imageUrl.startsWith("http")) return;
      pages.push({
        index: pages.length,
        imageUrl,
      });
    });

    return pages;
  },

  getImageHeaders(): Record<string, string> {
    return {
      Referer: "https://weebcentral.com/",
      "User-Agent": UA,
    };
  },

  async healthCheck(): Promise<AdapterHealthResult> {
    const start = Date.now();
    try {
      const resp = await fetch(
        "https://weebcentral.com/search/data?included_type=Manhwa&limit=1",
        {
          headers: { "User-Agent": UA, "HX-Request": "true" },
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

