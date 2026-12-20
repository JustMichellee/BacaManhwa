# UX & UI Design System Specification — BacaManhwa

**Document Version:** 1.0  
**Design Craft Standards:** Built with `unslop` (anti-AI-slop discipline) & `impeccable` (surface-mode craft & state hardening)  
**Theme Strategy:** Dark-Mode First (OLED-friendly graphite neutrals + pure `#000000` reader) with Light Mode toggle  

---

## 1. Design Direction & Surface Modes

### 1.1 Five-Line Product Direction (`unslop`)
- **Product:** A cross-device manhwa reader that unifies Indonesian and English sources into one fast, uninterrupted vertical reading experience.
- **Character:** `quiet, exact, nocturnal` — deliberate restraint where every pixel serves scanability or reading immersion.
- **World:** A late-night archival reading room — matte graphite surfaces, crisp ink contrast, zero visual noise competing with illustrated artwork.
- **Moments:** The manhwa cover artwork and full-bleed vertical chapter panels are the **only** bright, colorful elements on screen; all surrounding chrome stays strictly neutral and quiet.
- **Signature:** A hairline `2px` reading-progress rule paired with tabular monospace chapter and language indicators (`Ch. 142 · ID`) — used consistently across Continue Reading cards, chapter rows, and the reader chrome.

### 1.2 Surface Modes (`impeccable`)
Different parts of BacaManhwa serve different user intentions and follow distinct design modes:

| Surface | Mode | Design Mandate |
| :--- | :--- | :--- |
| **Home, Browse, Search, Library, Series Detail** | **Operate** | Optimize for scanability, speed, consistency, and native device expectations. Dense but breathable grids, predictable navigation, zero decorative distraction. |
| **Long-Strip Chapter Reader** | **Experience / Read** | The artwork leads from the first pixel. Pure `#000000` canvas in Dark Mode, `0px` vertical seam between webtoon slices, chrome completely hidden until tapped. |

---

## 2. Color System & Semantic Tokens

All chrome uses a single **Graphite Neutral Ramp** so the interface never clashes with the wide color variety of manhwa covers and panels.

### 2.1 Dark Mode Tokens (Default — OLED-Friendly)

| Semantic Token | Hex / Value | Usage |
| :--- | :--- | :--- |
| `--bg-reader` | `#000000` | Pure black OLED canvas exclusively for the Long-Strip Reader |
| `--bg-deepest` | `#0F0F10` | Desktop sidebar, mobile bottom nav backdrop |
| `--bg-page` | `#141415` | Main application canvas (Home, Browse, Detail, Library) |
| `--bg-surface` | `#19191B` | Cards, chapter rows container, filter sheets |
| `--bg-raised` | `#232325` | Active nav row, search input, hover surfaces, secondary buttons |
| `--border-hairline` | `rgba(237, 237, 237, 0.08)` | Quiet structural borders and dividers |
| `--border-strong` | `rgba(237, 237, 237, 0.16)` | Focused inputs, active segmented controls |
| `--text-primary` | `#EDEDED` | Titles, primary labels, active nav text |
| `--text-secondary` | `#A1A1A6` | Synopses, authors, secondary metadata |
| `--text-muted` | `#85858B` | Timestamps, read chapters, inactive icons (`>= 4.5:1` on `#141415`) |
| `--accent-primary` | `#E25D44` | Restrained ember-vermilion accent used sparingly for active reading progress bar, selected language pill, and active bookmark indicator |
| `--btn-primary-bg` | `#EDEDED` | High-contrast off-white primary CTA button on dark (`#141415` text) |
| `--status-healthy` | `#4CC38A` | Source healthy dot, sync complete |
| `--status-degraded` | `#E5A93B` | Slow/degraded source notice |
| `--status-error` | `#E5484D` | Failed image retry alert, offline source |

### 2.2 Light Mode Tokens (Toggleable)

| Semantic Token | Hex / Value | Usage |
| :--- | :--- | :--- |
| `--bg-reader` | `#FAFAFA` | Clean matte off-white reader canvas (reduces harsh pure-white glare) |
| `--bg-deepest` | `#F4F4F5` | Desktop sidebar, mobile bottom nav backdrop |
| `--bg-page` | `#FAFAFA` | Main application canvas |
| `--bg-surface` | `#FFFFFF` | Cards, sheets, chapter list container |
| `--bg-raised` | `#F4F4F5` | Inputs, hover states, secondary buttons |
| `--border-hairline` | `rgba(23, 23, 23, 0.08)` | Quiet dividers |
| `--text-primary` | `#171717` | Primary headings and body |
| `--text-secondary` | `#525252` | Secondary copy |
| `--text-muted` | `#737373` | Captions, read chapter numbers, inactive icons |
| `--accent-primary` | `#C8462E` | Darkened vermilion for `>= 4.5:1` contrast on light surfaces |
| `--btn-primary-bg` | `#171717` | Primary CTA fill (`#FFFFFF` text) |

### 2.3 Hard Color Rules (Anti-Slop)
- **Zero hue gradients** on backgrounds, cards, buttons, or text.
- **Zero colored glows, colored drop shadows, or radial color blobs.** Depth on Dark Mode comes strictly from surface steps (`#0F0F10 -> #141415 -> #19191B -> #232325`) plus `1px` hairlines.
- **Maximum 3 text roles** (primary, secondary, muted). Never invent ad-hoc grey shades.

---

## 3. Typography, Iconography & UX Copy

### 3.1 Font Families
- **Interface & Reading UI:** `Instrument Sans` (fallback: `system-ui, sans-serif`) — warm, legible editorial sans-serif at small mobile sizes and clean proportions on desktop.
- **Figures & Chapter Numbers Only:** `IBM Plex Mono` (fallback: `ui-monospace`) with `font-variant-numeric: tabular-nums` reserved strictly for numeric measurements (`Ch. 09`, `64%`, `14/48`), never for prose or source names.

### 3.2 Type Scale

| Role | Size | Line Height | Weight | Tracking | Rules |
| :--- | :--- | :--- | :--- | :--- | :--- |
| **Meta / Chapter No. / Lang Tag** | `12px` | `16px` | `400` (Mono) | `0.01em` | `tabular-nums`, sentence case or ISO codes (`ID`, `EN`) |
| **Caption / Secondary** | `13px–14px` | `20px` | `400` | `0` | Author, timestamp, source name |
| **Body / Nav Item / Button** | `14px–15px` | `20px–22px` | `400–500` | `0` | Never below `14px` for readable prose/synopsis |
| **Card Title** | `14px` | `19px` | `500` | `0` | Max 2 lines (`line-clamp-2`) |
| **Section Heading** | `18px–20px` | `26px` | `500` | `-0.01em` | Sentence case (`Latest updates`, not `LATEST UPDATES`) |
| **Series Page Title** | `24px` (mobile) / `32px` (desktop) | `1.15` | `500` | `-0.02em` | Weight capped at `600` max; no `700–900` heavy headings |

### 3.3 Iconography & Copy Discipline
- **Icons:** Single icon set (`lucide-react`), `16px` or `18px`, `strokeWidth={1.5}`, colored strictly with `--text-secondary` or `--text-muted` (never multi-colored icons). **Zero emojis anywhere in the UI.**
- **Sentence case everywhere:** No uppercase tracked micro-labels (`NAVIGATION` -> `Navigation`). No italic text for emphasis.
- **Calm, direct copy:**
  - No greeting headlines (`Welcome back!`) — lead directly with context (`Continue reading`, `Latest updates`).
  - No exclamation marks, no hype adjectives (`seamless`, `supercharge`, `ultimate`), no `New ✨` or `HOT 🔥` badges.
  - Short labels: `Search titles`, `Retry image`, `Sign in to sync`.

---

## 4. Spacing Grid, Nested Radii & Responsive Layout

### 4.1 Spacing & Radius System
- **Strict 4px grid:** `4, 8, 12, 16, 20, 24, 32, 40, 48, 64` (no arbitrary values like `13px` or `11px`).
- **Touch targets:** All interactive buttons, chapter rows, and nav items on mobile are at least `44px` tall.
- **Nested border radii (`inner = outer - padding`, minimum `4px`):**
  - Small tags / language pills (`ID`, `EN`): `4px–6px`
  - Inputs, buttons, chapter rows: `8px`
  - Series cover cards: `10px–12px`
  - Modals, bottom sheets, filter panels: `16px`

### 4.2 Responsive Breakpoints & Navigation Topology

| Breakpoint | Viewport | Navigation Shell | Cover Grid Columns | Reader Column Width |
| :--- | :--- | :--- | :--- | :--- |
| **Mobile** | `< 640px` | Fixed bottom nav (`56px` + safe-area): `Home`, `Browse`, `Library`, `Account`. Compact top header (`52px`) with search trigger. | `2` columns (gap `12px`, page padding `16px`) | `100%` full-bleed viewport width |
| **Tablet** | `640px – 1023px` | Compact top nav (`56px`) or collapsible rail. | `4` columns (gap `16px`, page padding `24px`) | Centered, `max-width: 720px` |
| **Desktop** | `>= 1024px` | Fixed left sidebar (`248px`, nav rows `36px` tall, `4px` gap) + fluid content capped at `1440px` (page padding `32px`). | `5–6` columns (gap `20px`) | Centered, `max-width: 780px` |

---

## 5. Key Screen Wireframes

### 5.1 Home / Reading Hub (Mobile vs Desktop)
```text
MOBILE (< 640px)                             DESKTOP (>= 1024px)
+-----------------------------------+        +------------------+--------------------------------------------------+
| BacaManhwa           [Search] [☀] |        | BacaManhwa       | [ Search titles, alt names...             ] [☀] |
+-----------------------------------+        |                  |--------------------------------------------------|
| Continue reading                  |        | > Home           | Continue reading                                 |
| +---------------+ +-------------+ |        |   Browse         | +-------------+ +-------------+ +--------------+ |
| | [Cover 2:3]   | | [Cover 2:3] | |        |   Library        | | [Cover 2:3] | | [Cover 2:3] | | [Cover 2:3]  | |
| | Title line 1  | | Title...    | |        |                  | | Solo Level  | | Omniscient  | | Tower of God | |
| | Ch. 142 · ID  | | Ch. 88 · EN | |        | Sync             | | Ch. 142·ID  | | Ch. 88·EN   | | Ch. 512·ID   | |
| | =====-------  | | ========--- | |        |   Sign in        | | =====------ | | ========--- | | ===--------- | |
| +---------------+ +-------------+ |        |                  | +-------------+ +-------------+ +--------------+ |
|                                   |        |                  |                                                  |
| Latest updates       [All|ID|EN]  |        |                  | Latest updates                    [All] [ID] [EN]|
| +-------------+ +---------------+ |        |                  | +---------+ +---------+ +---------+ +---------+  |
| | [Cover 2:3] | | [Cover 2:3]   | |        |                  | | [Cover] | | [Cover] | | [Cover] | | [Cover] |  |
| | Series Name | | Series Name   | |        |                  | | Title   | | Title   | | Title   | | Title   |  |
| | Ch. 45 · 12m| | Ch. 102 · 1h  | |        |                  | | Ch. 45  | | Ch. 102 | | Ch. 19  | | Ch. 204 |  |
| +-------------+ +---------------+ |        |                  | +---------+ +---------+ +---------+ +---------+  |
+-----------------------------------+        +------------------+--------------------------------------------------+
| [Home] [Browse] [Library] [Sync]  |
+-----------------------------------+
```

### 5.2 Series Detail (Multi-Language & Multi-Source)
```text
+-----------------------------------------------------------------------+
| <- Back                                              [Bookmark] [•••] |
+-----------------------------------------------------------------------+
|  +--------------+   Omniscient Reader's Viewpoint                     |
|  |              |   Ongoing · Action, Fantasy · 2020                  |
|  | [Cover 2:3]  |   Only I know the end of this world. One day our    |
|  |              |   MC finds himself stuck in the world of his...     |
|  +--------------+   [ Continue Ch. 88 (ID) ]   [ Add to Library ]     |
+-----------------------------------------------------------------------+
|  Language:  ( ID )  ( EN )        Source: [ Komikcast (● Healthy) v ] |
|  Chapters (224)                                        [Newest first] |
|  -------------------------------------------------------------------  |
|  Ch. 224  The Final Scenario                              2 hours ago |
|  Ch. 223  Fragment of a Star                               4 days ago |
|  Ch. 88   [Reading · 64%]  =================================--------- |
|  Ch. 87   [Read — muted text]                             3 weeks ago |
+-----------------------------------------------------------------------+
```

### 5.3 Immersive Long-Strip Reader (Experience Mode)
```text
ACTIVE READING (CHROME HIDDEN)               TAP CENTER -> CHROME REVEALED
+-----------------------------------+        +-----------------------------------+
|               #000000             |        | <-  Omniscient Reader   [Ch. 88 v]|  <- Translucent #0F0F10/90
|     +-----------------------+     |        +-----------------------------------+
|     |                       |     |        |     +-----------------------+     |
|     |     Panel 01 (0px)    |     |        |     |     Panel 01          |     |
|     +-----------------------+     |        |     +-----------------------+     |
|     |                       |     |        |     |  [Failed Panel State] |     |
|     |     Panel 02 (0px)    |     |        |     |  Could not load page  |     |
|     |                       |     |        |     |    [ Retry image ]    |     |
|     +-----------------------+     |        |     +-----------------------+     |
|     |   [Skeleton Loader]   |     |        +-----------------------------------+
|     |   (height locked)     |     |        | [<- Prev]  64% · 28/44  [Next ->] |  <- 2px Accent Progress Rule
+-----------------------------------+        +-----------------------------------+
```

---

## 6. Exhaustive State Matrix (`impeccable` Hardening)

| State | Surface | Behavior & Visual Specification |
| :--- | :--- | :--- |
| **First-Run / Empty Library** | Home / Library | Omit "Continue reading" on Home so there is no dead empty box. In Library, show a calm empty state with one action (`Browse catalog`), no decorative mascot blobs. |
| **Loading (Catalog)** | Home / Browse | Aspect-ratio-locked `2:3` neutral `#19191B` skeleton cards matching exact grid columns; subtle static opacity step (no aggressive rainbow shimmer). |
| **Loading (Reader Panel)** | Long-Strip Reader | Reserved vertical block (`min-height: 60vh` or exact dimensions when known) on `#000000` with centered quiet mono index (`Page 14`). Locks measured height once loaded so `CLS = 0`. |
| **Auto-Retrying Panel** | Long-Strip Reader | On network/proxy error, silently retries up to 3 times (`1s -> 2s -> 4s`). Displays a subtle inline mono status (`Retrying page 14 (2/3)...`) only after attempt 1 fails. |
| **Failed Panel (Exhausted)** | Long-Strip Reader | Compact inline card (`#19191B` + `1px` hairline) preserving vertical flow with `Page 14 could not be loaded` and a `44px`-tall `Retry image` button. Never blocks scrolling to Page 15. |
| **Source Degraded / Down** | Series Detail | Quiet amber/red status dot next to the source selector (`Source unavailable — switch to another source`) with one-tap fallback to another mapped source. |
| **Guest-to-User Sync** | Account / Toast | Non-blocking bottom toast (`Synced 14 bookmarks and reading history`) on login merge; clear error toast with retry if cloud sync temporarily fails (local data remains authoritative). |

---

## 7. Motion Specification

- **Single easing curve:** `cubic-bezier(0.22, 1, 0.36, 1)` across the entire product.
- **Durations:**
  - Hover / press / active toggle: `140ms`
  - Reader chrome fade in/out & dropdown menus: `180ms`
  - Mobile filter sheet slide-up: `280ms`
- **Allowed animated properties:** `color`, `background-color`, `border-color`, `opacity`, `transform` only. Never animate `width`, `height`, `top`, `left`, or `margin`.
- **Banned motion:** No `transition-all`, no `hover:scale` on cover cards, no `animate-pulse` on non-live badges, no parallax inside the reader.
- **Reduced motion:** Respect `@media (prefers-reduced-motion: reduce)` by disabling slide/fade transforms and switching to instant opacity transitions.

---

## 8. Pre-Ship Craft Audit Checklist (`unslop` + `impeccable`)

- [ ] Every spacing value sits on the `4px` grid; all mobile touch targets are `>= 44px`.
- [ ] Dark Mode uses the graphite neutral ramp (`#0F0F10`–`#232325`) with `#000000` reserved for the reader canvas; Light Mode passes `>= 4.5:1` contrast on all text roles.
- [ ] Zero hue gradients, zero colored glows/shadows, zero emojis, zero uppercase tracked micro-labels, zero exclamation marks.
- [ ] Cover art and reader panels are the sole vibrant visual moments; UI chrome stays quiet.
- [ ] Reader panels render with `0px` vertical seam, `CLS = 0`, smart lookahead preloading, and verified 3x auto-retry + manual retry recovery.
- [ ] All four viewports (`360px`, `768px`, `1024px`, `1440px`) are visually inspected in both Dark and Light modes before release.

