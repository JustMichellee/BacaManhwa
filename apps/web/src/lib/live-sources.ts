import {
  defaultRegistry,
  isAdultContent,
  type ScrapedChapter,
  type ScrapedPage,
  type ScrapedSeriesDetail,
  type ScrapedSeriesSummary,
  type SourceLanguage,
} from "@bacamanhwa/adapters";

export interface LiveSeriesCard {
  key: string; // `${adapterId}::${externalId}`
  adapterId: string;
  sourceName: string;
  language: SourceLanguage;
  externalId: string;
  title: string;
  coverUrl: string;
  latestChapterNum?: number;
  isAdult?: boolean;
}

export interface LiveSeriesDetailResponse {
  key: string;
  adapterId: string;
  sourceName: string;
  language: SourceLanguage;
  isAdult: boolean;
  detail: ScrapedSeriesDetail;
  chapters: ScrapedChapter[];
}

interface CacheEntry<T> {
  value: T;
  expiresAt: number;
}

const memoryCache = new Map<string, CacheEntry<unknown>>();

async function withCache<T>(key: string, ttlMs: number, loader: () => Promise<T>): Promise<T> {
  const now = Date.now();
  const cached = memoryCache.get(key) as CacheEntry<T> | undefined;
  if (cached && cached.expiresAt > now) {
    return cached.value;
  }
  const value = await loader();
  memoryCache.set(key, { value, expiresAt: now + ttlMs });
  return value;
}

export function toProxyImageUrl(adapterId: string, rawUrl: string): string {
  if (!rawUrl) return "";
  if (rawUrl.startsWith("/api/")) return rawUrl;
  return `/api/img?a=${encodeURIComponent(adapterId)}&u=${encodeURIComponent(rawUrl)}`;
}

function mapSummaries(
  adapterId: string,
  sourceName: string,
  language: SourceLanguage,
  items: ScrapedSeriesSummary[],
): LiveSeriesCard[] {
  const seen = new Set<string>();
  const cards: LiveSeriesCard[] = [];
  for (const item of items) {
    if (!item.externalId || item.externalId === "undefined" || !item.title) continue;
    const key = `${adapterId}::${item.externalId}`;
    if (seen.has(key)) continue;
    seen.add(key);
    cards.push({
      key,
      adapterId,
      sourceName,
      language,
      externalId: item.externalId,
      title: item.title,
      coverUrl: toProxyImageUrl(adapterId, item.coverUrl),
      latestChapterNum: item.latestChapterNum,
      isAdult: Boolean(item.isAdult),
    });
  }
  return cards;
}

export async function fetchLiveLatest(
  lang: "all" | SourceLanguage = "all",
  page = 1,
): Promise<{ items: LiveSeriesCard[]; errors: string[] }> {
  const adapters = lang === "all" ? defaultRegistry.list() : defaultRegistry.list(lang);
  const errors: string[] = [];

  const settled = await Promise.allSettled(
    adapters.map(async (adapter) => {
      const raw = await withCache(`latest:${adapter.id}:${page}`, 5 * 60 * 1000, () =>
        adapter.getLatestUpdates(page),
      );
      return mapSummaries(adapter.id, adapter.name, adapter.language, raw);
    }),
  );

  const buckets: LiveSeriesCard[][] = [];
  settled.forEach((res, idx) => {
    if (res.status === "fulfilled") {
      buckets.push(res.value);
    } else {
      const name = adapters[idx]?.name ?? "unknown";
      errors.push(`${name}: ${res.reason instanceof Error ? res.reason.message : "Failed"}`);
    }
  });

  // Interleave ID & EN results so the home grid shows a balanced mix when lang === "all"
  const merged: LiveSeriesCard[] = [];
  const maxLen = Math.max(0, ...buckets.map((b) => b.length));
  for (let i = 0; i < maxLen; i += 1) {
    for (const bucket of buckets) {
      const item = bucket[i];
      if (item) merged.push(item);
    }
  }

  return { items: merged, errors };
}

export async function fetchLiveSearch(
  query: string,
  lang: "all" | SourceLanguage = "all",
): Promise<{ items: LiveSeriesCard[]; errors: string[] }> {
  const trimmed = query.trim();
  if (!trimmed) {
    return fetchLiveLatest(lang, 1);
  }

  const adapters = lang === "all" ? defaultRegistry.list() : defaultRegistry.list(lang);
  const errors: string[] = [];

  const settled = await Promise.allSettled(
    adapters.map(async (adapter) => {
      const raw = await withCache(
        `search:${adapter.id}:${trimmed.toLowerCase()}`,
        5 * 60 * 1000,
        () => adapter.search(trimmed, 1),
      );
      return mapSummaries(adapter.id, adapter.name, adapter.language, raw);
    }),
  );

  const buckets: LiveSeriesCard[][] = [];
  settled.forEach((res, idx) => {
    if (res.status === "fulfilled") {
      buckets.push(res.value);
    } else {
      const name = adapters[idx]?.name ?? "unknown";
      errors.push(`${name}: ${res.reason instanceof Error ? res.reason.message : "Failed"}`);
    }
  });

  const merged: LiveSeriesCard[] = [];
  const maxLen = Math.max(0, ...buckets.map((b) => b.length));
  for (let i = 0; i < maxLen; i += 1) {
    for (const bucket of buckets) {
      const item = bucket[i];
      if (item) merged.push(item);
    }
  }

  return { items: merged, errors };
}

export async function fetchLiveSeriesDetail(
  adapterId: string,
  externalId: string,
): Promise<LiveSeriesDetailResponse | null> {
  const adapter = defaultRegistry.get(adapterId);
  if (!adapter) return null;

  return withCache(`detail:${adapterId}:${externalId}`, 15 * 60 * 1000, async () => {
    const [detail, chapters] = await Promise.all([
      adapter.getSeriesDetail(externalId),
      adapter.getChapterList(externalId),
    ]);

    return {
      key: `${adapter.id}::${externalId}`,
      adapterId: adapter.id,
      sourceName: adapter.name,
      language: adapter.language,
      isAdult: isAdultContent({
        title: detail.title,
        genres: detail.genres,
        explicitFlag: Boolean(detail.isAdult),
      }),
      detail: {
        ...detail,
        coverUrl: toProxyImageUrl(adapter.id, detail.coverUrl),
      },
      chapters,
    };
  });
}

export async function fetchLiveChapterPages(
  adapterId: string,
  chapterExternalId: string,
): Promise<ScrapedPage[] | null> {
  const adapter = defaultRegistry.get(adapterId);
  if (!adapter) return null;

  return withCache(`pages:${adapterId}:${chapterExternalId}`, 30 * 60 * 1000, async () => {
    const rawPages = await adapter.getChapterPages(chapterExternalId);
    return rawPages.map((page) => ({
      ...page,
      imageUrl: toProxyImageUrl(adapter.id, page.imageUrl),
    }));
  });
}

