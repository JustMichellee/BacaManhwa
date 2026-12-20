# Product Requirements Document (PRD) — BacaManhwa

**Document Version:** 1.0  
**Status:** Approved for Implementation Planning  
**Target Platforms:** Web (Responsive — Mobile, Tablet, Desktop)  
**Supported Content Languages (Day 1):** Indonesian (`id`), English (`en`)  

---

## 1. Executive Summary & Product Vision

### 1.1 Problem Statement
Manhwa readers who follow titles across multiple scanlation and aggregator sites face a consistently degraded experience:
- **Fragmented catalogs & languages:** A single manhwa is often translated faster in Indonesian on one site and higher quality in English on another, forcing readers to juggle multiple tabs and bookmarks.
- **Hostile reading UX:** Existing sites are cluttered with intrusive ads, pop-unders, slow uncached image hosts, broken panels that never recover without a full page refresh, and layouts that break between phones and desktops.
- **Lost reading state:** Switching from a phone during a commute to a tablet or laptop at home breaks continuity because progress is trapped in a single browser or locked behind mandatory account walls.

### 1.2 Product Vision
**BacaManhwa** is a UX-first, cross-device manhwa reading web application powered by a modular multi-source scraping engine. It unifies Indonesian and English chapters under a single canonical series entry, serves pages through an edge-cached image proxy for fast, reliable vertical scrolling, and lets anyone start reading immediately as a guest with optional cross-device cloud sync.

### 1.3 Core Product Pillars
1. **Uninterrupted Reading First:** Full-bleed vertical long-strip reading with smart preloading, zero layout shift, and automatic image failure recovery.
2. **True Cross-Device Parity:** Deliberate, responsive ergonomics for one-handed mobile reading, tablet portrait/landscape, and desktop browsers.
3. **Multi-Language, Multi-Source Unity:** One canonical title page per manhwa with instant switching between Indonesian and English sources.
4. **Zero-Friction Onboarding:** Guest-first local persistence (bookmarks, reading history, preferences) with optional Google or Magic Link sign-in to sync across devices.

---

## 2. Target Personas & Core User Journeys

### 2.1 Personas

| Persona | Primary Device(s) | Reading Behavior | Core Pain Points |
| :--- | :--- | :--- | :--- |
| **Commuter Reader** | Smartphone (portrait, variable 4G/5G) | Reads 2–5 chapters in short bursts with one hand, often at night. | Slow image loading, broken middle panels on flaky mobile data, harsh bright UI at night, tiny tap targets. |
| **Binge Reader** | Tablet & Desktop (Wi-Fi) | Reads 20+ chapters per session in fullscreen or centered column. | Cluttered sidebars, images stretched too wide on desktop monitors, manual clicks breaking flow. |
| **Bilingual Follower** | Phone + Laptop | Reads latest Indonesian release when available, switches to English when an ID source stalls or drops quality. | Tracking which chapter was read across different websites and languages. |

### 2.2 Core User Journeys
1. **Zero-Friction First Read (Guest):** User lands on Home -> taps a trending/updated series -> selects preferred language (`ID` or `EN`) -> taps Chapter 1 -> reads smoothly in vertical long-strip -> closes tab -> returns later and immediately sees "Continue Reading" at the exact chapter and scroll position.
2. **Cross-Device Continuation (Optional Sync):** Guest user has 15 bookmarks and reading history on mobile -> signs in with Google or Magic Link -> local data merges cleanly with cloud account -> opens desktop browser and resumes the exact chapter.
3. **Resilient Reading Under Flaky Network:** Reader scrolls down a 60-panel chapter -> panels ahead preload silently -> one image times out -> reader automatically retries with exponential backoff -> if still unavailable, displays a clean inline retry button without breaking scroll position.

---

## 3. Functional Requirements

### 3.1 Discovery, Catalog & Search (`FR-1`)
- **FR-1.1 Home / Reading Hub:**
  - Displays **Continue Reading** shelf at the top (only when reading history exists; omitted cleanly on first visit).
  - Displays **Latest Updates** aggregated across all healthy sources, deduplicated by canonical series, showing latest chapter number and available language badges (`ID`, `EN`).
  - Displays **Popular / Recently Added** sections.
- **FR-1.2 Global Search & Filtering:**
  - Instant search across canonical titles and alternative titles (Korean romanized, English, Indonesian).
  - Filter by language (`All`, `ID`, `EN`), status (`Ongoing`, `Completed`, `Hiatus`), genre/tags, and sort order (`Latest Updated`, `Popular`, `A–Z`).
  - Responsive filter bar on desktop; slide-up filter sheet on mobile.

### 3.2 Canonical Series Detail & Multi-Source Selection (`FR-2`)
- **FR-2.1 Unified Series Metadata:**
  - Cover art, canonical title, alternative titles, synopsis, author/artist, status, genres, and last updated timestamp.
- **FR-2.2 Language & Source Switcher:**
  - Clear segmented control or selector to filter chapters by language (`ID` / `EN`) and choose among available mapped sources for that series.
  - Displays each source's latest chapter number and current availability indicator (Healthy / Degraded).
- **FR-2.3 Chapter List:**
  - Sorted newest-first or oldest-first (toggleable).
  - Visual distinction between **Unread**, **In Progress**, and **Read** chapters.
  - Primary CTA button dynamically reflects state: `Start Reading (Ch. 1)` for new titles or `Continue Ch. 42` for in-progress titles.

### 3.3 Webtoon Long-Strip Reader (`FR-3`) — *Core MVP Priority*
- **FR-3.1 Seamless Vertical Strip:**
  - Renders chapter panels edge-to-edge vertically with `0px` vertical gap between stitched webtoon slices.
  - Pure `#000000` reader background in Dark Mode (OLED-friendly) to eliminate glare around artwork.
  - Optimal centered reading width on tablet/desktop (`720px–820px` max-width) so panels remain legible without excessive vertical zooming.
- **FR-3.2 Smart Image Preloading:**
  - Uses `IntersectionObserver` with a configurable lookahead window (default: preload next 3–5 images ahead of the current viewport) and lazy-loads far-below images to conserve mobile bandwidth.
  - Pre-fetches next chapter metadata/first pages when the user crosses 80% scroll progress.
- **FR-3.3 Automatic Retry & Graceful Error Recovery:**
  - Automatically retries failed image loads up to 3 times with short exponential backoff (e.g., `1s -> 2s -> 4s`) via the edge image proxy.
  - If all automatic retries fail, renders a compact, non-disruptive placeholder preserving layout stability with a clear `Retry image` button (no full-page reload required).
- **FR-3.4 Non-Intrusive Reader Chrome:**
  - Single tap (mobile) or click (desktop) in the center zone toggles the minimal top bar (Back to Series, Series Title + Chapter selector) and bottom bar (Previous/Next Chapter, reading progress indicator).
  - Auto-hides chrome on scroll down to keep 100% of the viewport focused on artwork.
- **FR-3.5 Chapter Transitions:**
  - Clear end-of-chapter card with one-tap `Next Chapter` button and `Previous Chapter` link.

### 3.4 Library, History & Cross-Device Sync (`FR-4`)
- **FR-4.1 Guest-First Local Persistence:**
  - Bookmarks (with reading status: `Reading`, `Plan to Read`, `Completed`), chapter read markers, exact scroll percentage per chapter, and theme/language preferences persist immediately in browser storage (`IndexedDB` / `localStorage`) with zero sign-up required.
- **FR-4.2 Optional Account & Cloud Sync:**
  - Users can sign in optionally via **Google OAuth** or **Email Magic Link**.
  - Upon first login, local guest bookmarks and reading history automatically merge with the cloud account using deterministic conflict resolution (latest timestamp / furthest chapter progress wins; bookmarks unioned).
  - Subsequent updates sync optimistically in the background so reading never waits on network round-trips.

### 3.5 Multi-Source Scraping & Image Proxy Operations (`FR-5`)
- **FR-5.1 Modular Source Adapters:**
  - Each scraped site is isolated behind a standardized adapter interface supporting search, series metadata, chapter list, and chapter page extraction.
- **FR-5.2 Metadata Synchronization:**
  - Background workers periodically poll configured sources for latest updates and normalize metadata into PostgreSQL.
  - Chapter page URLs are resolved on-demand and cached in the database/edge cache with a short TTL to avoid stale hotlinks.
- **FR-5.3 Edge-Cached Image Proxy:**
  - All chapter panels and covers are served through a Cloudflare Worker proxy that injects required upstream headers (`Referer`, `User-Agent`), validates signed URLs against an adapter domain allowlist, and caches responses at the edge.
- **FR-5.4 Source Health & Graceful Degradation:**
  - Automated health tracking marks failing sources as `Degraded` or `Down` (circuit breaker) and surfaces alternative available sources to the user on the series page.

---

## 4. Non-Functional Requirements (NFR)

| Category | Requirement | Target / Measurable Standard |
| :--- | :--- | :--- |
| **Performance** | Initial page load (Home/Detail) | LCP `< 2.0s` on 4G mobile; TTI `< 2.5s`. |
| **Performance** | Cached panel delivery (Image Proxy) | Edge cache hit ratio `> 85%`; TTFB `< 150ms` on cache hit. |
| **Visual Stability** | Layout shift during reading | `CLS = 0` for loaded panels via aspect-ratio reservation / measured height locking. |
| **Responsiveness** | Multi-device support | Full parity across Mobile (`360px–639px`), Tablet (`640px–1023px`), Desktop (`1024px–1600px+`). |
| **Accessibility** | WCAG 2.1 AA Compliance | Text contrast `>= 4.5:1`; touch targets `>= 44x44px` on mobile; full keyboard navigation & visible focus rings on desktop. |
| **Reliability** | Reader image completion | `>= 99%` panel render success rate across healthy sources (including auto-retry). |
| **Security** | Open-proxy & SSRF prevention | Image proxy only accepts HMAC-signed URLs matching registered adapter hostnames; blocks private IP ranges. |
| **Scraper Ethics** | Responsible scraping | Per-domain rate limiting, concurrency caps, exponential backoff on `429`/`5xx`, and caching to minimize upstream load. |

---

## 5. Edge Cases & Failure Modes

- **Partial Chapter Scrape / Upstream Layout Change:** If a source adapter fails to parse images, return a structured error state prompting the user to switch to another available source for the same chapter (if mapped) rather than showing an infinite spinner.
- **Missing Translation Gap:** If Source A (ID) is at Chapter 80 and Source B (EN) is at Chapter 85, the series detail clearly displays per-source latest chapter numbers and preserves the user's read progress numerically across sources.
- **Slow / Dropped Mobile Connection Mid-Chapter:** Already loaded images stay in memory; upcoming images retry automatically when connectivity returns (`online` event listener).
- **Guest-to-User Merge Conflict:** If a user read up to Chapter 10 as a guest on mobile and Chapter 14 while logged in on desktop, merging keeps Chapter 14 as furthest progress while preserving all unique bookmarks from both devices.

---

## 6. Success Metrics & KPIs

1. **Reader Activation Rate:** `%` of new visitors who open a chapter and scroll past 50% of its panels.
2. **Chapter Completion Rate:** `%` of opened chapters scrolled to the end (`>= 90%`).
3. **Panel Render Reliability:** `%` of chapter image requests that succeed (first attempt + auto-retry).
4. **Edge Cache Hit Ratio:** `%` of image proxy requests served directly from Cloudflare Edge Cache.
5. **Cross-Device Sync Adoption:** `%` of returning readers (3+ sessions) who connect an account for cross-device sync.
6. **Return Retention (D7 / D30):** `%` of readers returning to continue a series within 7 and 30 days.

---

## 7. Out of Scope (Explicit Non-Goals for Initial Release)

- Hosting user-uploaded scanlations or acting as a scanlation studio CMS.
- Native iOS/Android app store binaries (web-first responsive experience; installable PWA planned for Phase 2).
- Heavy social networking features (forums, direct messaging, user feeds).
- Monetization/paywalls or intrusive third-party ad networks that compromise reading UX.

