import {
  pgTable,
  uuid,
  text,
  numeric,
  integer,
  timestamp,
  jsonb,
  primaryKey,
  uniqueIndex,
  index,
} from "drizzle-orm/pg-core";

export interface CachedChapterPage {
  index: number;
  url: string;
  width?: number;
  height?: number;
}

export const series = pgTable(
  "series",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    slug: text("slug").notNull().unique(),
    title: text("title").notNull(),
    normalizedTitle: text("normalized_title").notNull(),
    synopsis: text("synopsis").notNull().default(""),
    author: text("author"),
    artist: text("artist"),
    coverUrl: text("cover_url").notNull(),
    status: text("status", { enum: ["ongoing", "completed", "hiatus"] })
      .notNull()
      .default("ongoing"),
    genres: text("genres").array().notNull().default([]),
    lastChapterAt: timestamp("last_chapter_at", { withTimezone: true }).defaultNow().notNull(),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (table) => [
    index("series_last_chapter_idx").on(table.lastChapterAt),
    index("series_normalized_title_idx").on(table.normalizedTitle),
  ],
);

export const seriesAltTitles = pgTable(
  "series_alt_titles",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    seriesId: uuid("series_id")
      .notNull()
      .references(() => series.id, { onDelete: "cascade" }),
    title: text("title").notNull(),
    normalizedTitle: text("normalized_title").notNull(),
    lang: text("lang").notNull().default("en"),
  },
  (table) => [
    index("series_alt_titles_norm_idx").on(table.normalizedTitle),
    uniqueIndex("series_alt_titles_unique").on(table.seriesId, table.normalizedTitle),
  ],
);

export const seriesSources = pgTable(
  "series_sources",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    seriesId: uuid("series_id")
      .notNull()
      .references(() => series.id, { onDelete: "cascade" }),
    adapterId: text("adapter_id").notNull(),
    language: text("language", { enum: ["id", "en"] }).notNull(),
    externalId: text("external_id").notNull(),
    sourceUrl: text("source_url").notNull(),
    latestChapterNum: numeric("latest_chapter_num", { precision: 8, scale: 2 }),
    syncedAt: timestamp("synced_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (table) => [
    uniqueIndex("series_sources_adapter_ext_uidx").on(table.adapterId, table.externalId),
    index("series_sources_series_lang_idx").on(table.seriesId, table.language),
  ],
);

export const chapters = pgTable(
  "chapters",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    seriesSourceId: uuid("series_source_id")
      .notNull()
      .references(() => seriesSources.id, { onDelete: "cascade" }),
    externalId: text("external_id").notNull(),
    chapterNumber: numeric("chapter_number", { precision: 8, scale: 2 }).notNull(),
    title: text("title"),
    publishedAt: timestamp("published_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (table) => [
    uniqueIndex("chapters_source_ext_uidx").on(table.seriesSourceId, table.externalId),
    index("chapters_source_num_idx").on(table.seriesSourceId, table.chapterNumber),
  ],
);

export const chapterPagesCache = pgTable("chapter_pages_cache", {
  chapterId: uuid("chapter_id")
    .primaryKey()
    .references(() => chapters.id, { onDelete: "cascade" }),
  pagesJson: jsonb("pages_json").$type<CachedChapterPage[]>().notNull(),
  expiresAt: timestamp("expires_at", { withTimezone: true }).notNull(),
});

export const users = pgTable("users", {
  id: uuid("id").defaultRandom().primaryKey(),
  email: text("email").notNull().unique(),
  authProvider: text("auth_provider", { enum: ["google", "magic_link"] }).notNull(),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
});

export const bookmarks = pgTable(
  "bookmarks",
  {
    userId: uuid("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    seriesId: uuid("series_id")
      .notNull()
      .references(() => series.id, { onDelete: "cascade" }),
    status: text("status", { enum: ["reading", "plan_to_read", "completed"] })
      .notNull()
      .default("reading"),
    preferredLanguage: text("preferred_language", { enum: ["id", "en"] }).default("id"),
    updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (table) => [primaryKey({ columns: [table.userId, table.seriesId] })],
);

export const readingHistory = pgTable(
  "reading_history",
  {
    userId: uuid("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    seriesId: uuid("series_id")
      .notNull()
      .references(() => series.id, { onDelete: "cascade" }),
    chapterId: uuid("chapter_id")
      .notNull()
      .references(() => chapters.id, { onDelete: "cascade" }),
    chapterNumber: numeric("chapter_number", { precision: 8, scale: 2 }).notNull(),
    scrollPercent: integer("scroll_percent").notNull().default(0),
    updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (table) => [primaryKey({ columns: [table.userId, table.seriesId] })],
);

export const userPreferences = pgTable("user_preferences", {
  userId: uuid("user_id")
    .primaryKey()
    .references(() => users.id, { onDelete: "cascade" }),
  theme: text("theme", { enum: ["dark", "light"] }).notNull().default("dark"),
  defaultLanguage: text("default_language", { enum: ["all", "id", "en"] })
    .notNull()
    .default("all"),
  updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow().notNull(),
});

export const sourceHealth = pgTable("source_health", {
  adapterId: text("adapter_id").primaryKey(),
  status: text("status", { enum: ["healthy", "degraded", "down"] })
    .notNull()
    .default("healthy"),
  consecutiveFailures: integer("consecutive_failures").notNull().default(0),
  avgLatencyMs: integer("avg_latency_ms").notNull().default(0),
  lastError: text("last_error"),
  lastCheckedAt: timestamp("last_checked_at", { withTimezone: true }).defaultNow().notNull(),
});

