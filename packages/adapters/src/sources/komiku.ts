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

const KOMIKU_HEADERS = {
  "User-Agent": UA,
  Referer: "https://komiku.org/",
  Origin: "https://komiku.org",
  Accept: "text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8",
  "Accept-Language": "id-ID,id;q=0.9,en-US;q=0.8,en;q=0.7",
};

function extractSlugFromHref(href: string): string {
  const cleaned = href.replace(/^https?:\/\/[^/]+/, "").replace(/^\/+|\/+$/g, "");
  return cleaned.replace(/^manga\//, "");
}

function normalizeUrl(raw: string | undefined, base = "https://komiku.org"): string {
  if (!raw) return "";
  if (raw.startsWith("//")) return `https:${raw}`;
  if (raw.startsWith("http://") || raw.startsWith("https://")) return raw;
  return `${base}/${raw.replace(/^\/+/, "")}`;
}

function parseKomikuListing(html: string): ScrapedSeriesSummary[] {
  const $ = cheerio.load(html);
  const results: ScrapedSeriesSummary[] = [];
  const seen = new Set<string>();

  $(".bge").each((_, el) => {
    const title = $(el).find(".kan h3").text().trim();
    const rawHref = $(el).find(".bgei a").attr("href") ?? $(el).find(".kan a").first().attr("href");
    if (!title || !rawHref) return;

    const externalId = extractSlugFromHref(rawHref);
    if (!externalId || seen.has(externalId)) return;
    seen.add(externalId);

    const rawImg =
      $(el).find(".bgei img").attr("data-src") || $(el).find(".bgei img").attr("src") || "";
    // Remove horizontal crop query params when possible so portrait covers look sharper
    const coverUrl = normalizeUrl(rawImg).replace(/\?resize=\d+,\d+$/, "");
    const latestText = $(el).find(".new1").last().text().trim();
    const latestChapterNum = parseChapterNumber(latestText) || undefined;
    const metaText = $(el).find(".tpe1_inf, .kan p").text().trim();
    const genres = metaText ? [metaText] : [];

    results.push({
      externalId,
      title,
      sourceUrl: normalizeUrl(rawHref),
      coverUrl,
      latestChapterNum,
      genres,
      isAdult: isAdultContent({ title, genres }),
    });
  });

  return results;
}

export const komikuAdapter: SourceAdapter = {
  id: "komiku-id",
  name: "Komiku",
  language: "id",
  baseUrl: "https://komiku.org",
  allowedImageHosts: [
    "thumbnail.komiku.to",
    "komiku.to",
    "komiku.org",
    "komiku.id",
    "mangaku.top",
    "cdn.komiku.id",
    "img.komiku.id",
    "img.mangaku.top",
  ],
  mode: "http",
  rateLimitRpm: 60,

  async getLatestUpdates(page = 1): Promise<ScrapedSeriesSummary[]> {
    const url =
      page > 1
        ? `https://api.komiku.org/manga/page/${page}/?tipe=manhwa`
        : "https://api.komiku.org/manga/?tipe=manhwa";
    const resp = await fetch(url, {
      headers: KOMIKU_HEADERS,
      signal: AbortSignal.timeout(12000),
    });
    if (!resp.ok) throw new Error(`Komiku latest failed: HTTP ${resp.status}`);
    return parseKomikuListing(await resp.text());
  },

  async search(query: string, page = 1): Promise<ScrapedSeriesSummary[]> {
    const encoded = encodeURIComponent(query.trim());
    const url =
      page > 1
        ? `https://api.komiku.org/page/${page}/?post_type=manga&s=${encoded}`
        : `https://api.komiku.org/?post_type=manga&s=${encoded}`;
    const resp = await fetch(url, {
      headers: KOMIKU_HEADERS,
      signal: AbortSignal.timeout(12000),
    });
    if (!resp.ok) throw new Error(`Komiku search failed: HTTP ${resp.status}`);
    return parseKomikuListing(await resp.text());
  },

  async getSeriesDetail(externalId: string): Promise<ScrapedSeriesDetail> {
    const slug = externalId.replace(/^\/+|\/+$/g, "");
    const sourceUrl = `https://komiku.org/manga/${slug}/`;
    const resp = await fetch(sourceUrl, {
      headers: { "User-Agent": UA, Referer: "https://komiku.org/" },
      signal: AbortSignal.timeout(12000),
    });
    if (resp.status === 404) {
      throw new Error("This title is no longer available on Komiku (HTTP 404).");
    }
    if (!resp.ok) throw new Error(`Komiku detail failed: HTTP ${resp.status}`);

    const $ = cheerio.load(await resp.text());
    const rawH1 = $("#Judul h1").text().trim();
    const title = rawH1.replace(/^Komik\s+/i, "").trim() || slug;
    const coverUrl = normalizeUrl(
      $(".ims img").attr("src") || $(".ims img").attr("data-src") || "",
    );
    const synopsis = $("p.desc").text().trim();
    const genres = $(".genre li a")
      .map((_, a) => $(a).text().trim())
      .get()
      .filter(Boolean);

    let author: string | undefined;
    let status: SeriesStatus = "ongoing";
    const altTitles: string[] = [];

    $(".inftable tr").each((_, tr) => {
      const cells = $(tr).find("td");
      const key = cells.eq(0).text().trim().toLowerCase();
      const val = cells.eq(1).text().trim();
      if (!val) return;
      if (key.includes("judul alternatif")) altTitles.push(val);
      if (key.includes("pengarang") || key.includes("author")) author = val;
      if (key.includes("status")) {
        if (/tamat|completed|end/i.test(val)) status = "completed";
        else if (/hiatus/i.test(val)) status = "hiatus";
      }
    });

    return {
      externalId: slug,
      title,
      altTitles,
      sourceUrl,
      coverUrl,
      synopsis,
      author,
      status,
      genres,
    };
  },

  async getChapterList(externalId: string): Promise<ScrapedChapter[]> {
    const slug = externalId.replace(/^\/+|\/+$/g, "");
    const sourceUrl = `https://komiku.org/manga/${slug}/`;
    const resp = await fetch(sourceUrl, {
      headers: { "User-Agent": UA, Referer: "https://komiku.org/" },
      signal: AbortSignal.timeout(12000),
    });
    if (!resp.ok) throw new Error(`Komiku chapters failed: HTTP ${resp.status}`);

    const $ = cheerio.load(await resp.text());
    const chapters: ScrapedChapter[] = [];

    $("#Daftar_Chapter tbody tr").each((_, tr) => {
      const link = $(tr).find(".judulseries a");
      const href = link.attr("href");
      const text = link.text().trim();
      if (!href || !text) return;

      const chapterExtId = href.replace(/^https?:\/\/[^/]+/, "").replace(/^\/+|\/+$/g, "");
      const chapterNumber = parseChapterNumber(text);
      chapters.push({
        externalId: chapterExtId,
        chapterNumber,
        title: text,
      });
    });

    return chapters;
  },

  async getChapterPages(chapterExternalId: string): Promise<ScrapedPage[]> {
    const slug = chapterExternalId.replace(/^\/+|\/+$/g, "");
    const url = `https://komiku.org/${slug}/`;
    const resp = await fetch(url, {
      headers: { "User-Agent": UA, Referer: "https://komiku.org/" },
      signal: AbortSignal.timeout(15000),
    });
    if (!resp.ok) throw new Error(`Komiku pages failed: HTTP ${resp.status}`);

    const $ = cheerio.load(await resp.text());
    const pages: ScrapedPage[] = [];

    $("#Baca_Komik img").each((_, img) => {
      const rawSrc = $(img).attr("src") || $(img).attr("data-src") || "";
      const imageUrl = normalizeUrl(rawSrc);
      if (!imageUrl) return;
      // Filter out Komiku static opening/banner assets
      if (imageUrl.includes("/asset/img/")) return;
      pages.push({
        index: pages.length,
        imageUrl,
      });
    });

    return pages;
  },

  getImageHeaders(): Record<string, string> {
    return {
      Referer: "https://komiku.org/",
      "User-Agent": UA,
    };
  },

  async healthCheck(): Promise<AdapterHealthResult> {
    const start = Date.now();
    try {
      const resp = await fetch("https://api.komiku.org/manga/?tipe=manhwa", {
        headers: { "User-Agent": UA, Referer: "https://komiku.org/" },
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

