# Technical Architecture Document — BacaManhwa

**Document Version:** 1.0  
**Stack:** TypeScript End-to-End (Next.js App Router, Tailwind CSS, PostgreSQL, Node.js Scraper Worker, Cloudflare Worker Image Proxy)  

---

## 1. High-Level System Architecture

BacaManhwa separates **user-facing web delivery**, **background metadata scraping**, and **high-throughput image proxying** so slow or failing upstream websites never block page loads or reader responsiveness.

```mermaid
flowchart LR
    subgraph Client["Client (Mobile / Tablet / Desktop Browser)"]
        UI["Next.js App Router UI"]
        LocalDB["IndexedDB / localStorage (Guest State)"]
        Reader["Long-Strip Reader (Preloader + Auto-Retry)"]
    end

    subgraph WebApp["Web Application (Vercel / Node.js)"]
        RSC["Server Components & Route Handlers"]
        Auth["Optional Auth (Google / Magic Link)"]
        SyncAPI["Guest-to-Cloud Sync API"]
    end

    subgraph Data["Data & Queue Layer"]
        PG[("PostgreSQL (Supabase / Neon)")]
        Queue[("Job Queue (pg-boss / Redis BullMQ)")]
    end

    subgraph Scraper["Scraper Worker Service (Railway / Fly.io)"]
        Orchestrator["Scheduler & Circuit Breaker"]
        Cheerio["HTTP / Cheerio Adapters"]
        Playwright["Headless Playwright Pool (Fallback)"]
    end

    subgraph Edge["Cloudflare Edge"]
        ImgProxy["Cloudflare Worker (HMAC Image Proxy)"]
        CFCache[("Cloudflare Edge Cache")]
    end

    subgraph Upstream["Upstream Source Websites"]
        IDSource["ID Sources (2+ Sites)"]
        ENSource["EN Sources (2+ Sites)"]
    end

    UI --> RSC
    UI --> LocalDB
    UI --> Auth
    UI --> SyncAPI
    RSC --> PG
    SyncAPI --> PG
    Reader --> ImgProxy
    ImgProxy <--> CFCache
    ImgProxy --> Upstream

    Orchestrator --> Queue
    Queue --> Cheerio
    Queue --> Playwright
    Cheerio --> Upstream
    Playwright --> Upstream
    Cheerio --> PG
    Playwright --> PG
```

---

## 2. Tech Stack & Architectural Rationale

| Layer | Technology | Rationale |
| :--- | :--- | :--- |
| **Frontend & BFF** | Next.js (App Router) + React + Tailwind CSS | Fast SSR/ISR for catalog and series detail pages, zero-bundle overhead for Server Components, and shared TypeScript types across the repo. |
| **Database & ORM** | PostgreSQL (Supabase or Neon) + Drizzle ORM | Relational integrity for canonical series-to-source mapping, native `pg_trgm` fuzzy search for title deduplication, and lightweight type-safe SQL queries. |
| **Authentication** | Supabase Auth (or Auth.js) — Google & Magic Link | Frictionless optional sign-in without password management overhead; supports clean Guest-to-User merge. |
| **Scraper Worker** | Node.js / TypeScript + Cheerio + Playwright | Isolated from Vercel serverless timeouts; Cheerio handles 80%+ of sites at low CPU/RAM, while Playwright handles JS-rendered pages on demand. |
| **Job Queue** | `pg-boss` (Postgres-backed) or BullMQ (Upstash Redis) | `pg-boss` avoids adding an extra Redis dependency in MVP while providing retries, cron schedules, and per-queue concurrency caps. |
| **Image Proxy & CDN** | Cloudflare Workers + Cloudflare Cache API | Bypasses hotlink (`Referer`) restrictions and CORS, shields user IPs, and caches immutable chapter panels globally at the edge for `< 150ms` TTFB. |

---

## 3. Modular Scraper Adapter Engine

Every upstream website is encapsulated in a standalone TypeScript module implementing a strict `SourceAdapter` contract. Adding a new site or fixing a broken selector never touches core application logic.

### 3.1 `SourceAdapter` Interface
```ts
export type SourceLanguage = "id" | "en";

export interface SourceAdapter {
  readonly id: string;                 // e.g. "komikcast-id", "asura-en"
  readonly name: string;               // Display name
  readonly language: SourceLanguage;
  readonly baseUrl: string;
  readonly allowedImageHosts: string[]; // Enforced by Image Proxy allowlist
  readonly mode: "http" | "browser";   // Cheerio vs Playwright
  readonly rateLimitRpm: number;       // Max requests per minute

  getLatestUpdates(page?: number): Promise<ScrapedSeriesSummary[]>;
  search(query: string, page?: number): Promise<ScrapedSeriesSummary[]>;
  getSeriesDetail(externalId: string): Promise<ScrapedSeriesDetail>;
  getChapterList(externalId: string): Promise<ScrapedChapter[]>;
  getChapterPages(chapterExternalId: string): Promise<ScrapedPage[]>;
  getImageHeaders(imageUrl: string): Record<string, string>; // Referer / UA
  healthCheck(): Promise<{ ok: boolean; latencyMs: number; error?: string }>;
}
```

### 3.2 Scraping Cadence & On-Demand Resolution
- **Latest Updates Polling (Scheduled):** Runs every `10–15 minutes` per active source to ingest new chapters and new series into PostgreSQL.
- **Series Metadata Refresh (Scheduled / Lazy):** Refreshes synopsis, cover, and status when a series receives a new chapter or is stale (`> 24h`).
- **Chapter Page Resolution (On-Demand + Cached):** Chapter image URLs are resolved lazily on first read request and stored in `chapter_pages_cache` with a `6h–24h` TTL (configurable per source, since some hosts rotate signed image tokens).
- **Circuit Breaker:** Each adapter tracks rolling failure rate in `source_health`:
  - `HEALTHY` (`< 20%` errors) -> Normal polling and serving.
  - `DEGRADED` (`20%–60%` errors) -> Reduced polling frequency; subtle amber indicator shown in UI.
  - `DOWN` (`> 60%` errors or 5 consecutive failures) -> Circuit opens for `15 min` cooldown; UI recommends switching to another mapped source.

---

## 4. Canonical Title Deduplication & Multi-Language Mapping

To unify Indonesian and English releases under one series page (e.g., `/series/omniscient-readers-viewpoint`), the data model decouples **canonical identity** from **scraped source entries**:

1. **Normalization:** Strip punctuation, brackets (`[Official]`, `(Manhwa)`), extra whitespace, and lowercase all incoming titles and alternative titles.
2. **Exact & Alias Match:** Look up normalized title against `series.normalized_title` and `series_alt_titles.normalized_title`.
3. **Fuzzy Match (`pg_trgm`):** If no exact match is found, run PostgreSQL trigram similarity (`similarity > 0.82`) within matching genres/type. High-confidence matches auto-link to `series_sources`; borderline matches (`0.65–0.82`) create a new entry flagged for optional admin merge.
4. **Chapter Number Normalization:** Parse strings like `"Chapter 42.5"`, `"Ch. 42"`, `"Episode 42"` into a canonical `NUMERIC(8,2)` (`42.50`) so read progress transfers accurately when a user switches from an `ID` source to an `EN` source.

---

## 5. Edge-Cached Image Proxy Pipeline (Cloudflare Worker)

Directly hotlinking upstream manhwa images fails due to `Referer` checks, slow origin servers, and mixed-content/CORS errors. All panel images flow through a dedicated Cloudflare Worker.

```mermaid
sequenceDiagram
    participant Reader as Browser Reader
    participant Web as Next.js API
    participant CF as Cloudflare Worker Proxy
    participant Cache as CF Edge Cache
    participant Origin as Upstream Image Host

    Reader->>Web: GET /api/chapters/:id/pages
    Web->>Web: Resolve pages (DB cache or Adapter)
    Web->>Web: Sign each image URL with HMAC-SHA256
    Web-->>Reader: Ordered list of signed proxy URLs

    Reader->>CF: GET /img?p=<payload>&sig=<hmac>
    CF->>CF: Verify HMAC signature & host allowlist
    CF->>Cache: Lookup cached response by canonical key
    alt Cache HIT
        Cache-->>CF: Cached image binary
        CF-->>Reader: 200 OK (CF-Cache-Status: HIT)
    else Cache MISS
        CF->>Origin: GET image (Inject Referer + User-Agent)
        Origin-->>CF: 200 OK (Image bytes)
        CF->>Cache: Store (Cache-Control: public, max-age=604800, immutable)
        CF-->>Reader: 200 OK (CF-Cache-Status: MISS)
    end
```

### Proxy Security & Performance Controls
- **Zero Open-Proxy Risk:** Requests without a valid `HMAC-SHA256` signature (shared secret between Next.js and Cloudflare Worker) immediately return `403 Forbidden`.
- **SSRF Protection:** Target hostnames must match the compiled `allowedImageHosts` list from registered adapters; private/loopback IP ranges are explicitly blocked.
- **Content-Type Validation:** Reject non-image upstream responses (e.g., Cloudflare HTML challenge pages returning `text/html` with `200 OK`) as `502 Bad Gateway` so the client reader triggers its auto-retry instead of caching a broken HTML error page.

---

## 6. Database Schema (PostgreSQL)

```mermaid
erDiagram
    series ||--o{ series_alt_titles : "has aliases"
    series ||--o{ series_sources : "mapped to"
    series_sources ||--o{ chapters : "contains"
    chapters ||--o| chapter_pages_cache : "caches pages"
    users ||--o{ bookmarks : "saves"
    series ||--o{ bookmarks : "bookmarked by"
    users ||--o{ reading_history : "tracks"
    series ||--o{ reading_history : "read in"
    chapters ||--o{ reading_history : "last chapter"
    users ||--o| user_preferences : "configures"

    series {
        uuid id PK
        text slug UK
        text title
        text normalized_title
        text synopsis
        text cover_url
        text status
        text[] genres
        timestamptz last_chapter_at
        timestamptz created_at
    }

    series_alt_titles {
        uuid id PK
        uuid series_id FK
        text title
        text normalized_title
        text lang
    }

    series_sources {
        uuid id PK
        uuid series_id FK
        text adapter_id
        text language
        text external_id
        text source_url
        numeric latest_chapter_num
        timestamptz synced_at
    }

    chapters {
        uuid id PK
        uuid series_source_id FK
        text external_id
        numeric chapter_number
        text title
        timestamptz published_at
    }

    chapter_pages_cache {
        uuid chapter_id PK_FK
        jsonb pages_json
        timestamptz expires_at
    }

    users {
        uuid id PK
        text email UK
        text auth_provider
        timestamptz created_at
    }

    bookmarks {
        uuid user_id PK_FK
        uuid series_id PK_FK
        text status
        text preferred_language
        timestamptz updated_at
    }

    reading_history {
        uuid user_id PK_FK
        uuid series_id PK_FK
        uuid chapter_id FK
        numeric chapter_number
        int scroll_percent
        timestamptz updated_at
    }

    user_preferences {
        uuid user_id PK_FK
        text theme
        text default_language
        timestamptz updated_at
    }

    source_health {
        text adapter_id PK
        text status
        int consecutive_failures
        int avg_latency_ms
        timestamptz last_checked_at
    }
```

### Key Indexing Strategy
- `series(normalized_title gin_trgm_ops)` and `series_alt_titles(normalized_title gin_trgm_ops)` for fast fuzzy search & deduplication.
- `series(last_chapter_at DESC)` for instant Home "Latest Updates" queries.
- `series_sources(adapter_id, external_id)` unique constraint to prevent duplicate ingestion.
- `chapters(series_source_id, chapter_number DESC)` for fast chapter list rendering.

---

## 7. Client Reader & Guest-to-Cloud Sync Architecture

### 7.1 Smart Preloading & Auto-Retry Hook (`usePanelLoader`)
- **Lookahead Window:** An `IntersectionObserver` tracks the currently visible panel index `i` and eagerly triggers image loading for panels `[i - 1 ... i + 4]` (1 behind, 4 ahead).
- **Zero Layout Shift:** Once an image loads (`naturalWidth`, `naturalHeight`), its rendered aspect ratio is locked; while loading, a reserved dark container prevents vertical jumpiness.
- **Automatic Retry:** On `onError`, the panel increments an internal retry counter (`attempt = 1..3`) with backoff (`1000ms`, `2000ms`, `4000ms`), appending a cache-busting retry nonce (`&r=1`) only when the previous response failed so Cloudflare doesn't serve a transient error.
- **Network Reconnection:** A global `window.addEventListener("online", ...)` automatically retries any currently failed panels when a mobile device regains signal.

### 7.2 Guest-First Persistence & Deterministic Merge
- **Local Store:** Guest bookmarks, chapter read sets, and per-series `lastRead` (`chapterId`, `chapterNumber`, `scrollPercent`, `updatedAt`) are stored in `IndexedDB` (with a lightweight `localStorage` mirror for instant theme/continue-reading hydration).
- **Merge Algorithm on Login (`POST /api/sync/merge`):**
  1. **Bookmarks:** Union of local and cloud `series_id`s; if both exist, the record with the newer `updated_at` wins.
  2. **Reading History:** Per `series_id`, compare local and cloud entries: keep the entry with the higher `chapter_number`; if equal, keep the higher `scroll_percent` (or newer `updated_at`).
  3. **Idempotency:** Returning the merged canonical state updates local storage immediately so subsequent reads stay offline-resilient and optimistic.

---

## 8. Security, Observability & Deployment Topology

| Concern | Implementation |
| :--- | :--- |
| **Deployment Topology** | **Web App:** Vercel (Next.js App Router) · **Database:** Supabase or Neon Postgres · **Scraper Worker:** Railway or Fly.io (persistent Node.js container with Playwright browser binary) · **Image Proxy:** Cloudflare Workers. |
| **Rate Limiting** | Upstash/Cloudflare rate limiting on `/api/search` and `/api/chapters/:id/pages` to prevent abusive scraping of our own API. |
| **Observability** | Structured JSON logs (`pino`) in Scraper Worker; Sentry for Next.js & Worker exceptions; Cloudflare Analytics for Image Proxy cache-hit ratio & upstream `5xx` spikes. |
| **Secrets Management** | Environment variables per service (`DATABASE_URL`, `IMAGE_PROXY_HMAC_SECRET`, `AUTH_SECRET`); `IMAGE_PROXY_HMAC_SECRET` shared strictly between Next.js server and Cloudflare Worker. |
| **Monorepo Structure (Recommended)** | `apps/web` (Next.js), `apps/worker` (Scraper + Queue), `apps/image-proxy` (Cloudflare Worker), `packages/db` (Drizzle schema), `packages/adapters` (Shared `SourceAdapter` modules & fixtures). |

