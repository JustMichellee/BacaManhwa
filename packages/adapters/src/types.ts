export type SourceLanguage = "id" | "en";
export type SeriesStatus = "ongoing" | "completed" | "hiatus";
export type AdapterMode = "http" | "browser";

export interface ScrapedSeriesSummary {
  externalId: string;
  title: string;
  sourceUrl: string;
  coverUrl: string;
  latestChapterNum?: number;
  updatedAt?: Date;
  genres?: string[];
  isAdult?: boolean;
}

export interface ScrapedSeriesDetail extends ScrapedSeriesSummary {
  altTitles: string[];
  synopsis: string;
  author?: string;
  artist?: string;
  status: SeriesStatus;
  genres: string[];
}

export interface ScrapedChapter {
  externalId: string;
  chapterNumber: number;
  title?: string;
  publishedAt?: Date;
}

export interface ScrapedPage {
  index: number;
  imageUrl: string;
  width?: number;
  height?: number;
}

export interface AdapterHealthResult {
  ok: boolean;
  latencyMs: number;
  error?: string;
}

export interface SourceAdapter {
  readonly id: string;
  readonly name: string;
  readonly language: SourceLanguage;
  readonly baseUrl: string;
  readonly allowedImageHosts: readonly string[];
  readonly mode: AdapterMode;
  readonly rateLimitRpm: number;

  getLatestUpdates(page?: number): Promise<ScrapedSeriesSummary[]>;
  search(query: string, page?: number): Promise<ScrapedSeriesSummary[]>;
  getSeriesDetail(externalId: string): Promise<ScrapedSeriesDetail>;
  getChapterList(externalId: string): Promise<ScrapedChapter[]>;
  getChapterPages(chapterExternalId: string): Promise<ScrapedPage[]>;
  getImageHeaders(imageUrl: string): Record<string, string>;
  healthCheck(): Promise<AdapterHealthResult>;
}

