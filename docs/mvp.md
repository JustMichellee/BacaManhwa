# Minimum Viable Product (MVP) & Phased Roadmap — BacaManhwa

**Document Version:** 1.0  
**Target:** Phase 1 MVP Launch (UX-First, Multi-Device, Multi-Language ID + EN)  

---

## 1. MVP Philosophy & Guardrails

The goal of the BacaManhwa MVP is **not** to replicate every power-user feature of mature native readers on day one. Instead, the MVP exists to prove one core thesis:

> **If a reader can discover a manhwa in Indonesian or English, tap a chapter, and read a full vertical long-strip smoothly on any device with zero broken-image frustration and zero forced login, they will make BacaManhwa their daily reading home.**

### Guardrails
- **Protect the reading loop above all else:** Every engineering hour in Phase 1 prioritizes fast page discovery, reliable edge-proxied panels, smart preloading, and automatic failure recovery.
- **Keep scraper scope tight at launch:** Launch with **4 high-reliability source adapters** (2 Indonesian + 2 English) to prove canonical deduplication and multi-language switching without drowning in maintenance overhead.
- **Defer power-user chrome cleanly:** Features like installable PWA offline downloads, auto-scroll timers, sepia/brightness sliders, and in-reader live failover are designed into the architecture now, but shipped in Phase 2/3.

---

## 2. MoSCoW Feature Prioritization Matrix

### Must Have — Phase 1 (MVP)
| Area | Feature | Definition of Done |
| :--- | :--- | :--- |
| **Catalog & Discovery** | Home / Latest Updates + Continue Reading | Aggregated latest updates deduplicated by canonical series; Continue Reading shelf appears automatically once history exists. |
| **Search & Filter** | Canonical Search + Language/Status/Genre Filter | Instant title & alt-title search; filter by `ID` / `EN`, status, and genre on mobile & desktop. |
| **Series Detail** | Unified Series Page + Language/Source Selector | Displays canonical metadata, language tabs (`ID`, `EN`), per-source chapter lists, read/unread indicators, and dynamic `Start / Continue` CTA. |
| **Core Reader UX** | Webtoon Long-Strip Seamless Scroll | Zero-gap vertical image strip, pure `#000000` dark canvas, centered optimal width on tablet/desktop, tap-to-toggle minimal top/bottom chrome. |
| **Reader Reliability** | Smart Image Preloading + Auto-Retry | Lookahead preloading (3–5 panels ahead) via `IntersectionObserver`; automatic 3x exponential-backoff retry on load failure + inline manual `Retry image` fallback. |
| **Cross-Device Persistence** | Guest-First Local Storage + Optional Sync | Bookmarks & chapter progress work immediately without login (`IndexedDB`/`localStorage`); optional Google / Magic Link login merges and syncs across devices. |
| **Responsive UI** | Mobile, Tablet & Desktop Parity | Dark-Mode First (OLED-friendly graphite neutrals) + Light Mode toggle; bottom nav on mobile, clean sidebar/top nav on desktop. |
| **Backend & Proxy** | Modular Scraper Engine + Cloudflare Image Proxy | 4 initial adapters (2 ID + 2 EN), PostgreSQL metadata storage, background update polling, and HMAC-signed Cloudflare Worker image proxy with edge caching. |

### Should Have — Phase 2 (Power UX & Native-Like Feel)
| Area | Feature | Value Added |
| :--- | :--- | :--- |
| **Multi-Device App** | Installable PWA (Manifest + App Shell SW) | Home-screen installation on iOS/Android/Desktop with fullscreen standalone mode. |
| **Reader Controls** | Adaptive Reader Controls | Custom reading width slider (desktop/tablet), brightness/dimmer overlay, sepia/paper tint, and desktop keyboard shortcuts (`Space`, `J/K`, `N/P`). |
| **Reader Resilience** | In-Reader Source / Language Switcher | Switch to another source or language for the current chapter directly inside the reader without returning to the series page. |
| **Hands-Free Reading** | Auto-Scroll with Speed Control | Smooth configurable vertical auto-scroll with tap-to-pause. |
| **Notifications** | New Chapter Badges in Library | Visual unread count badge on bookmarked series when new chapters are scraped. |

### Could Have — Phase 3 (Retention & Scale)
| Area | Feature | Value Added |
| :--- | :--- | :--- |
| **Offline Mode** | Offline Chapter Downloads | Cache selected chapters locally via Cache API / IndexedDB for flights or commutes without signal. |
| **Discovery** | Personalized Recommendations & Tags | "Similar to what you read" rails and advanced multi-tag filtering. |
| **Library Management** | Custom Lists & Export/Import (JSON) | User-created shelves and portable backup/restore for guest and signed-in users. |
| **Community (Light)** | Per-Chapter Reactions / Spoiler-Tagged Comments | Optional lightweight community layer without cluttering the reader. |

### Won't Have (Now)
- Native Swift/Kotlin mobile app binaries.
- User-uploaded scanlation hosting or translation editor tools.
- Intrusive ad networks, pop-unders, or paywalled tiers.
- Heavy social profiles, DMs, or activity feeds.

---

## 3. Core MVP User Flows

### 3.1 Guest-First Reading & Optional Cross-Device Sync Flow
```mermaid
flowchart TD
    A["User opens BacaManhwa (Mobile or Desktop)"] --> B{"Has Local History?"}
    B -- "Yes" --> C["Show Continue Reading + Latest Updates"]
    B -- "No" --> D["Show Latest Updates + Search"]
    C --> E["Select Series -> Choose Language (ID / EN) & Source"]
    D --> E
    E --> F["Open Long-Strip Reader"]
    F --> G["Smart Preload Next 3-5 Panels & Save Progress Locally"]
    G --> H{"Image Load Failed?"}
    H -- "Yes" --> I["Auto-Retry (3x Backoff) -> Manual Tap Retry Fallback"]
    H -- "No" --> J["Seamless Scroll to End -> Next Chapter"]
    I --> J
    J --> K{"Wants Cross-Device Sync?"}
    K -- "No" --> L["Stay Guest (Local Storage Persists)"]
    K -- "Yes" --> M["Sign In (Google / Magic Link) -> Merge Local & Cloud Data"]
```

---

## 4. Milestone Delivery Plan (8-Week Target)

| Milestone | Duration | Key Deliverables | Exit Criteria |
| :--- | :--- | :--- | :--- |
| **M1: Foundation & Schema** | Weeks 1–2 | Next.js App Router + Tailwind design tokens (`docs/design.md`), PostgreSQL schema (Supabase/Neon), Auth setup (Google + Magic Link), base responsive shell (Mobile bottom nav + Desktop sidebar). | App deploys cleanly; Dark/Light theme toggle and responsive navigation verified on 360px, 768px, and 1440px viewports. |
| **M2: Scraper Engine & Image Proxy** | Weeks 3–4 | `SourceAdapter` TypeScript interface, 4 initial adapters (2 ID + 2 EN), canonical title deduplication pipeline, background polling worker, Cloudflare Worker HMAC-signed Image Proxy with edge cache. | All 4 sources populate PostgreSQL; proxied images return `200 OK` with `CF-Cache-Status: HIT` on repeat loads; hotlink headers verified. |
| **M3: Core Catalog & Long-Strip Reader** | Weeks 5–6 | Home, Search/Filter, Series Detail (ID/EN switcher + chapter list), Long-Strip Reader with `IntersectionObserver` preloading, 3x auto-retry, inline retry fallback, and tap-to-toggle chrome. | Full 60-panel chapter reads smoothly on 4G throttle with `CLS = 0` and automatic recovery from simulated network drops. |
| **M4: Guest Persistence, Sync & Hardening** | Weeks 7–8 | Local IndexedDB/localStorage library & scroll position, deterministic Guest-to-Cloud merge on login, source health indicators, `unslop` + `impeccable` UI audit, cross-device QA. | Guest bookmarks/progress survive refresh; signing in on a second device restores exact chapter and library; zero critical a11y or perf regressions. |

---

## 5. MVP Risks & Mitigations

| Risk | Severity | Likelihood | Mitigation |
| :--- | :--- | :--- | :--- |
| **Upstream HTML/DOM structure changes break a scraper** | High | High | Isolate each site in a modular `SourceAdapter` with unit tests against saved HTML fixtures, automated health checks, and circuit breaker status badges so one broken site never breaks the app. |
| **Anti-bot / Cloudflare challenges on target sites** | High | Medium | Use lightweight HTTP/Cheerio adapters for clean targets and isolate Playwright headless fallback only for JS-rendered sources; prioritize reliable, scraper-friendly sources at launch. |
| **Image proxy bandwidth spikes or open-proxy abuse** | High | Medium | Require HMAC-signed expiring/hashed URLs, enforce strict hostname allowlist per adapter, and maximize Cloudflare Edge Cache TTL (`7d–30d`) for immutable chapter panels. |
| **Duplicate canonical entries across ID & EN sources** | Medium | Medium | Normalize titles (lowercase, strip punctuation/articles), match against alternative titles (Korean romanized/EN/ID), and provide an admin merge utility for edge cases. |
| **Mobile memory bloat on very long chapters (100+ panels)** | Medium | Medium | Combine forward preloading with lazy decoding (`decoding="async"`) and bounded image virtualization/placeholder height retention when scrolling far past earlier panels. |

---

## 6. MVP Launch Readiness Checklist
- [ ] All 4 initial source adapters (2 ID, 2 EN) pass fixture tests and live health checks.
- [ ] Cloudflare Image Proxy achieves `> 85%` cache hit rate on repeated chapter reads and blocks unsigned/non-allowlisted URLs.
- [ ] Reader passes simulated 4G & offline-drop recovery test (auto-retry + manual retry works without losing scroll position).
- [ ] Mobile (`360px`), Tablet (`768px`), and Desktop (`1440px`) layouts pass responsive & touch-target (`>= 44px`) verification.
- [ ] Guest-to-Authenticated merge tested with overlapping bookmarks and divergent chapter progress across two devices.
- [ ] UI passes the `unslop` + `impeccable` craft checklist defined in `docs/design.md`.

