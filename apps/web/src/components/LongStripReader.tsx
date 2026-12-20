"use client";

import React, { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowLeft,
  ChevronLeft,
  ChevronRight,
  RotateCw,
  Sun,
  Moon,
  Rows3,
  BookOpen,
} from "lucide-react";
import type { ScrapedChapter, ScrapedPage, SourceLanguage } from "@bacamanhwa/adapters";
import { useGuestStore } from "@/lib/guest-store";

interface LongStripReaderProps {
  adapterId: string;
  sourceName: string;
  language: SourceLanguage;
  seriesExternalId: string;
  seriesTitle: string;
  seriesCoverUrl: string;
  chapter: ScrapedChapter;
  chapters: ScrapedChapter[];
  pages: ScrapedPage[];
}

const MAX_AUTO_RETRIES = 3;
const RETRY_DELAYS_MS = [1000, 2000, 4000] as const;

function ReaderPanel({
  page,
  total,
  shouldLoad,
  onVisible,
  observeVisibility = true,
}: {
  page: ScrapedPage;
  total: number;
  shouldLoad: boolean;
  onVisible?: (index: number) => void;
  observeVisibility?: boolean;
}) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const [status, setStatus] = useState<"idle" | "loading" | "loaded" | "retrying" | "failed">(
    shouldLoad ? "loading" : "idle",
  );
  const [attempt, setAttempt] = useState(0);
  const [retryNonce, setRetryNonce] = useState(0);
  const retryTimerRef = useRef<number | null>(null);

  useEffect(() => {
    if (!observeVisibility || !onVisible) return;
    const el = containerRef.current;
    if (!el) return;
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries[0]?.isIntersecting) {
          onVisible(page.index);
        }
      },
      { rootMargin: "200px 0px 200px 0px", threshold: 0.05 },
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, [observeVisibility, onVisible, page.index]);

  useEffect(() => {
    if (shouldLoad && status === "idle") {
      setStatus("loading");
    }
  }, [shouldLoad, status]);

  const triggerManualRetry = useCallback(() => {
    if (retryTimerRef.current) {
      window.clearTimeout(retryTimerRef.current);
    }
    setAttempt(0);
    setRetryNonce((n) => n + 1);
    setStatus("loading");
  }, []);

  useEffect(() => {
    if (status !== "failed") return;
    const onOnline = () => triggerManualRetry();
    window.addEventListener("online", onOnline);
    return () => window.removeEventListener("online", onOnline);
  }, [status, triggerManualRetry]);

  useEffect(() => {
    return () => {
      if (retryTimerRef.current) {
        window.clearTimeout(retryTimerRef.current);
      }
    };
  }, []);

  const handleImageError = () => {
    const nextAttempt = attempt + 1;
    if (nextAttempt <= MAX_AUTO_RETRIES) {
      setAttempt(nextAttempt);
      setStatus("retrying");
      const delay = RETRY_DELAYS_MS[nextAttempt - 1] ?? 4000;
      retryTimerRef.current = window.setTimeout(() => {
        setRetryNonce((n) => n + 1);
        setStatus("loading");
      }, delay);
    } else {
      setStatus("failed");
    }
  };

  const sep = page.imageUrl.includes("?") ? "&" : "?";
  const imageSrc = retryNonce > 0 ? `${page.imageUrl}${sep}r=${retryNonce}` : page.imageUrl;

  return (
    <div
      ref={containerRef}
      data-panel-index={page.index}
      className="relative w-full select-none bg-[var(--bg-reader)]"
      style={{
        minHeight: status === "loaded" ? undefined : "min(70vh, 640px)",
      }}
    >
      {(status === "idle" || status === "loading" || status === "retrying") && (
        <div className="flex h-[min(70vh,640px)] w-full flex-col items-center justify-center gap-2 border-b border-[var(--border-hairline)] bg-[var(--bg-reader)] text-center">
          <span className="font-mono text-[12px] text-[var(--text-muted)] tabular-nums">
            Page {page.index + 1} / {total}
          </span>
          {status === "retrying" && (
            <span className="font-mono text-[12px] text-[var(--status-degraded)] tabular-nums">
              Retrying ({attempt}/{MAX_AUTO_RETRIES})...
            </span>
          )}
        </div>
      )}

      {status === "failed" && (
        <div className="mx-4 my-6 flex flex-col items-center justify-center gap-3 rounded-[12px] border border-[var(--border-strong)] bg-[var(--bg-surface)] px-5 py-8 text-center">
          <p className="text-[14px] text-[var(--text-primary)]">
            Page {page.index + 1} could not be loaded
          </p>
          <p className="text-[13px] text-[var(--text-muted)]">
            Automatic retries exhausted. Tap below to reload this panel without losing your place.
          </p>
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              triggerManualRetry();
            }}
            className="mt-1 inline-flex h-11 items-center gap-2 rounded-[8px] bg-[var(--btn-primary-bg)] px-4 text-[14px] font-medium text-[var(--btn-primary-fg)] transition-opacity duration-150 ease-craft hover:opacity-90"
          >
            <RotateCw className="h-4 w-4" strokeWidth={1.5} />
            <span>Retry image</span>
          </button>
        </div>
      )}

      {(status === "loading" || status === "loaded") && (
        <img
          src={imageSrc}
          alt={`Page ${page.index + 1}`}
          decoding="async"
          onLoad={() => setStatus("loaded")}
          onError={handleImageError}
          className={`block w-full ${status === "loaded" ? "opacity-100" : "h-0 opacity-0"}`}
        />
      )}
    </div>
  );
}

export function LongStripReader({
  adapterId,
  sourceName,
  language,
  seriesExternalId,
  seriesTitle,
  seriesCoverUrl,
  chapter,
  chapters,
  pages,
}: LongStripReaderProps) {
  const router = useRouter();
  const {
    recordReadingProgress,
    chapterProgress,
    hydrated,
    theme,
    toggleTheme,
    readingMode,
    setReadingMode,
  } = useGuestStore();

  const [chromeVisible, setChromeVisible] = useState(true);
  const [activeIndex, setActiveIndex] = useState(0);
  const [scrollPercent, setScrollPercent] = useState(0);
  const [restored, setRestored] = useState(false);
  const lastScrollYRef = useRef(0);
  const activeIndexRef = useRef(0);
  const scrollPercentRef = useRef(0);

  activeIndexRef.current = activeIndex;
  scrollPercentRef.current = scrollPercent;

  const seriesKey = `${adapterId}::${seriesExternalId}`;
  const chapterProgressKey = `${adapterId}::${chapter.externalId}`;
  const seriesHref = `/series/${encodeURIComponent(adapterId)}/${encodeURIComponent(seriesExternalId)}`;
  const chapterHref = useCallback(
    (chExtId: string) =>
      `/read/${encodeURIComponent(adapterId)}/${encodeURIComponent(seriesExternalId)}/${encodeURIComponent(chExtId)}`,
    [adapterId, seriesExternalId],
  );

  const sortedDesc = [...chapters].sort((a, b) => b.chapterNumber - a.chapterNumber);
  const currentIdx = sortedDesc.findIndex((c) => c.externalId === chapter.externalId);
  const nextChapter = currentIdx > 0 ? sortedDesc[currentIdx - 1] : undefined;
  const prevChapter =
    currentIdx >= 0 && currentIdx < sortedDesc.length - 1
      ? sortedDesc[currentIdx + 1]
      : undefined;

  const saveProgress = useCallback(
    (pct: number, pageIdx: number) => {
      recordReadingProgress({
        key: seriesKey,
        adapterId,
        externalId: seriesExternalId,
        sourceName,
        language,
        title: seriesTitle,
        coverUrl: seriesCoverUrl,
        chapterId: chapter.externalId,
        chapterNumber: chapter.chapterNumber,
        chapterTitle: chapter.title ?? `Chapter ${chapter.chapterNumber}`,
        scrollPercent: pct,
        pageIndex: pageIdx,
      });
    },
    [
      adapterId,
      chapter.chapterNumber,
      chapter.externalId,
      chapter.title,
      language,
      recordReadingProgress,
      seriesCoverUrl,
      seriesExternalId,
      seriesKey,
      seriesTitle,
      sourceName,
    ],
  );

  // Restore last opened page for this chapter once local storage is hydrated
  useEffect(() => {
    if (!hydrated || restored) return;
    const savedPage = chapterProgress[chapterProgressKey];
    if (typeof savedPage === "number" && savedPage > 0 && pages.length > 0) {
      const clampedPage = Math.min(savedPage, pages.length - 1);
      setActiveIndex(clampedPage);
      activeIndexRef.current = clampedPage;
      const pct = Math.round(((clampedPage + 1) / pages.length) * 100);
      setScrollPercent(pct);
      scrollPercentRef.current = pct;

      if (readingMode === "scroll") {
        window.requestAnimationFrame(() => {
          const target = document.querySelector(`[data-panel-index="${clampedPage}"]`);
          if (target instanceof HTMLElement) {
            target.scrollIntoView({ behavior: "instant" as ScrollBehavior, block: "start" });
          }
        });
      }
    }
    setRestored(true);
  }, [chapterProgress, chapterProgressKey, hydrated, pages.length, readingMode, restored]);

  // Flush exact page progress if user closes or switches away from the tab
  useEffect(() => {
    if (!restored) return;
    const flush = () => saveProgress(scrollPercentRef.current, activeIndexRef.current);
    const onVisChange = () => {
      if (document.visibilityState === "hidden") flush();
    };
    window.addEventListener("pagehide", flush);
    document.addEventListener("visibilitychange", onVisChange);
    return () => {
      window.removeEventListener("pagehide", flush);
      document.removeEventListener("visibilitychange", onVisChange);
    };
  }, [restored, saveProgress]);

  const handlePanelVisible = useCallback((idx: number) => {
    setActiveIndex(idx);
  }, []);

  const goToPage = useCallback(
    (targetIdx: number) => {
      if (pages.length === 0) return;
      if (targetIdx < 0) {
        if (prevChapter) router.push(chapterHref(prevChapter.externalId));
        return;
      }
      if (targetIdx >= pages.length) {
        if (nextChapter) router.push(chapterHref(nextChapter.externalId));
        return;
      }
      setActiveIndex(targetIdx);
      window.scrollTo({ top: 0, behavior: "instant" as ScrollBehavior });
    },
    [chapterHref, nextChapter, pages.length, prevChapter, router],
  );

  // Scroll-mode progress tracking & chrome auto-hide
  useEffect(() => {
    if (!restored || readingMode !== "scroll") return;
    let saveTimer: number | null = null;

    const onScroll = () => {
      const scrollTop = window.scrollY;
      const docHeight = document.documentElement.scrollHeight - window.innerHeight;
      const pct = docHeight > 0 ? Math.round((scrollTop / docHeight) * 100) : 0;
      const clamped = Math.max(0, Math.min(100, pct));
      setScrollPercent(clamped);

      if (scrollTop > lastScrollYRef.current + 28 && scrollTop > 120) {
        setChromeVisible(false);
      }
      lastScrollYRef.current = scrollTop;

      if (saveTimer) window.clearTimeout(saveTimer);
      saveTimer = window.setTimeout(() => saveProgress(clamped, activeIndexRef.current), 400);
    };

    saveProgress(scrollPercentRef.current, activeIndexRef.current);
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => {
      window.removeEventListener("scroll", onScroll);
      if (saveTimer) window.clearTimeout(saveTimer);
    };
  }, [readingMode, restored, saveProgress]);

  // Page-mode progress tracking, background preloading (next 3 pages), and keyboard navigation
  useEffect(() => {
    if (!restored || readingMode !== "page" || pages.length === 0) return;

    const pct = Math.round(((activeIndex + 1) / pages.length) * 100);
    setScrollPercent(pct);
    saveProgress(pct, activeIndex);

    // Preload next 3 pages silently for instant page turns
    for (let offset = 1; offset <= 3; offset += 1) {
      const upcoming = pages[activeIndex + offset];
      if (upcoming?.imageUrl) {
        const img = new window.Image();
        img.src = upcoming.imageUrl;
      }
    }
  }, [activeIndex, pages, readingMode, restored, saveProgress]);

  useEffect(() => {
    if (readingMode !== "page") return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLSelectElement) return;
      if (e.key === "ArrowRight") {
        e.preventDefault();
        goToPage(activeIndex + 1);
      } else if (e.key === "ArrowLeft") {
        e.preventDefault();
        goToPage(activeIndex - 1);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [activeIndex, goToPage, readingMode]);

  const handlePageStageClick = (e: React.MouseEvent<HTMLElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const ratio = (e.clientX - rect.left) / rect.width;
    if (ratio < 0.3) {
      goToPage(activeIndex - 1);
    } else if (ratio > 0.7) {
      goToPage(activeIndex + 1);
    } else {
      setChromeVisible((v) => !v);
    }
  };

  const currentPage = pages[activeIndex];
  const isFirstPage = activeIndex <= 0;
  const isLastPage = activeIndex >= pages.length - 1;

  return (
    <div className="min-h-screen bg-[var(--bg-reader)] text-[var(--text-primary)]">
      {/* Top Overlay Chrome */}
      <header
        className={`fixed inset-x-0 top-0 z-40 flex h-14 items-center justify-between gap-2 border-b border-[var(--border-hairline)] bg-[var(--bg-deepest)]/95 px-3 transition-[transform,opacity] duration-200 ease-craft sm:px-5 ${
          chromeVisible
            ? "translate-y-0 opacity-100"
            : "-translate-y-full opacity-0 pointer-events-none"
        }`}
      >
        <div className="flex min-w-0 items-center gap-2">
          <Link
            href={seriesHref}
            aria-label="Back to series detail"
            className="flex h-10 w-10 shrink-0 items-center justify-center rounded-[8px] text-[var(--text-secondary)] transition-colors duration-150 ease-craft hover:bg-[var(--bg-raised)] hover:text-[var(--text-primary)]"
          >
            <ArrowLeft className="h-[18px] w-[18px]" strokeWidth={1.5} />
          </Link>
          <div className="min-w-0">
            <p className="truncate text-[14px] font-medium text-[var(--text-primary)]">
              {seriesTitle}
            </p>
            <p className="truncate text-[12px] text-[var(--text-muted)]">
              <span className="font-mono tabular-nums">Ch. {chapter.chapterNumber}</span> ·{" "}
              {language.toUpperCase()} · {sourceName}
            </p>
          </div>
        </div>

        <div className="flex shrink-0 items-center gap-1.5 sm:gap-2">
          {/* Scroll / Page Mode Switcher */}
          <div
            role="radiogroup"
            aria-label="Reading mode"
            className="inline-flex h-9 items-center rounded-[8px] border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-0.5"
          >
            <button
              type="button"
              role="radio"
              aria-checked={readingMode === "scroll"}
              onClick={() => setReadingMode("scroll")}
              title="Vertical scroll mode"
              className={`inline-flex h-8 items-center gap-1 rounded-[6px] px-2 text-[12px] font-medium transition-colors duration-150 ease-craft sm:px-2.5 ${
                readingMode === "scroll"
                  ? "bg-[var(--bg-raised)] text-[var(--text-primary)]"
                  : "text-[var(--text-muted)] hover:text-[var(--text-secondary)]"
              }`}
            >
              <Rows3 className="h-3.5 w-3.5" strokeWidth={1.5} />
              <span className="hidden sm:inline">Scroll</span>
            </button>
            <button
              type="button"
              role="radio"
              aria-checked={readingMode === "page"}
              onClick={() => setReadingMode("page")}
              title="Per-page mode"
              className={`inline-flex h-8 items-center gap-1 rounded-[6px] px-2 text-[12px] font-medium transition-colors duration-150 ease-craft sm:px-2.5 ${
                readingMode === "page"
                  ? "bg-[var(--bg-raised)] text-[var(--text-primary)]"
                  : "text-[var(--text-muted)] hover:text-[var(--text-secondary)]"
              }`}
            >
              <BookOpen className="h-3.5 w-3.5" strokeWidth={1.5} />
              <span className="hidden sm:inline">Page</span>
            </button>
          </div>

          <select
            aria-label="Jump to chapter"
            value={chapter.externalId}
            onChange={(e) => router.push(chapterHref(e.target.value))}
            className="h-9 max-w-[110px] rounded-[8px] border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-2 font-mono text-[12px] text-[var(--text-primary)] tabular-nums sm:max-w-[136px] sm:px-2.5"
          >
            {sortedDesc.map((ch) => (
              <option key={ch.externalId} value={ch.externalId}>
                Ch. {ch.chapterNumber}
              </option>
            ))}
          </select>

          <button
            type="button"
            onClick={toggleTheme}
            aria-label={theme === "dark" ? "Switch to light canvas" : "Switch to OLED dark canvas"}
            className="flex h-9 w-9 items-center justify-center rounded-[8px] text-[var(--text-secondary)] transition-colors duration-150 ease-craft hover:bg-[var(--bg-raised)] hover:text-[var(--text-primary)]"
          >
            {theme === "dark" ? (
              <Sun className="h-4 w-4" strokeWidth={1.5} />
            ) : (
              <Moon className="h-4 w-4" strokeWidth={1.5} />
            )}
          </button>
        </div>
      </header>

      {/* Reading Canvas: Scroll Mode vs Per-Page Mode */}
      {readingMode === "scroll" ? (
        <main
          onClick={() => setChromeVisible((v) => !v)}
          className="mx-auto flex w-full max-w-[780px] cursor-pointer flex-col gap-0"
        >
          {pages.length > 0 ? (
            pages.map((page) => {
              const shouldLoad = page.index <= activeIndex + 4;
              return (
                <ReaderPanel
                  key={page.index}
                  page={page}
                  total={pages.length}
                  shouldLoad={shouldLoad}
                  onVisible={handlePanelVisible}
                />
              );
            })
          ) : (
            <div className="mx-auto my-24 max-w-[420px] rounded-[12px] border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-6 text-center">
              <p className="text-[15px] font-medium text-[var(--text-primary)]">
                No panels found for this chapter
              </p>
              <p className="mt-2 text-[13px] text-[var(--text-secondary)]">
                The upstream source may have changed its chapter layout or is temporarily
                unavailable.
              </p>
            </div>
          )}

          {/* End-of-Chapter Navigation Card */}
          <div
            onClick={(e) => e.stopPropagation()}
            className="mx-auto my-10 flex w-full max-w-[560px] flex-col gap-4 px-4 pb-16"
          >
            <div className="rounded-[12px] border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-5">
              <p className="text-[12px] text-[var(--text-muted)]">
                End of <span className="font-mono tabular-nums">Ch. {chapter.chapterNumber}</span>{" "}
                · {language.toUpperCase()}
              </p>
              <p className="mt-1 text-[16px] font-medium text-[var(--text-primary)]">
                {chapter.title || `Chapter ${chapter.chapterNumber}`}
              </p>

              <div className="mt-4 flex flex-col gap-2.5 sm:flex-row">
                {nextChapter ? (
                  <Link
                    href={chapterHref(nextChapter.externalId)}
                    className="inline-flex h-11 flex-1 items-center justify-center gap-1.5 rounded-[8px] bg-[var(--btn-primary-bg)] px-4 text-[14px] font-medium text-[var(--btn-primary-fg)] transition-opacity duration-150 ease-craft hover:opacity-90"
                  >
                    <span>Next: Ch. {nextChapter.chapterNumber}</span>
                    <ChevronRight className="h-4 w-4" strokeWidth={1.5} />
                  </Link>
                ) : (
                  <Link
                    href={seriesHref}
                    className="inline-flex h-11 flex-1 items-center justify-center rounded-[8px] bg-[var(--btn-primary-bg)] px-4 text-[14px] font-medium text-[var(--btn-primary-fg)]"
                  >
                    Back to series detail
                  </Link>
                )}

                {prevChapter && (
                  <Link
                    href={chapterHref(prevChapter.externalId)}
                    className="inline-flex h-11 items-center justify-center gap-1.5 rounded-[8px] border border-[var(--border-strong)] bg-[var(--bg-raised)] px-4 text-[14px] font-medium text-[var(--text-primary)] transition-colors duration-150 ease-craft hover:bg-[var(--bg-page)]"
                  >
                    <ChevronLeft className="h-4 w-4" strokeWidth={1.5} />
                    <span>Ch. {prevChapter.chapterNumber}</span>
                  </Link>
                )}
              </div>
            </div>
          </div>
        </main>
      ) : (
        <main
          onClick={handlePageStageClick}
          className="mx-auto flex min-h-screen w-full max-w-[780px] cursor-pointer flex-col items-center justify-center pb-20 pt-14"
        >
          {currentPage ? (
            <ReaderPanel
              key={currentPage.index}
              page={currentPage}
              total={pages.length}
              shouldLoad={true}
              observeVisibility={false}
            />
          ) : (
            <div className="mx-4 max-w-[420px] rounded-[12px] border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-6 text-center">
              <p className="text-[15px] font-medium text-[var(--text-primary)]">
                No panels found for this chapter
              </p>
            </div>
          )}

          {isLastPage && pages.length > 0 && (
            <div
              onClick={(e) => e.stopPropagation()}
              className="mx-auto mt-6 w-full max-w-[560px] px-4"
            >
              <div className="rounded-[12px] border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-5">
                <p className="text-[12px] text-[var(--text-muted)]">
                  Last page of{" "}
                  <span className="font-mono tabular-nums">Ch. {chapter.chapterNumber}</span>
                </p>
                <div className="mt-3 flex flex-col gap-2.5 sm:flex-row">
                  {nextChapter ? (
                    <Link
                      href={chapterHref(nextChapter.externalId)}
                      className="inline-flex h-11 flex-1 items-center justify-center gap-1.5 rounded-[8px] bg-[var(--btn-primary-bg)] px-4 text-[14px] font-medium text-[var(--btn-primary-fg)] transition-opacity duration-150 ease-craft hover:opacity-90"
                    >
                      <span>Next chapter: Ch. {nextChapter.chapterNumber}</span>
                      <ChevronRight className="h-4 w-4" strokeWidth={1.5} />
                    </Link>
                  ) : (
                    <Link
                      href={seriesHref}
                      className="inline-flex h-11 flex-1 items-center justify-center rounded-[8px] bg-[var(--btn-primary-bg)] px-4 text-[14px] font-medium text-[var(--btn-primary-fg)]"
                    >
                      Back to series detail
                    </Link>
                  )}
                </div>
              </div>
            </div>
          )}
        </main>
      )}

      {/* Bottom Overlay Chrome + 2px Signature Reading Progress Rule */}
      <footer
        className={`fixed inset-x-0 bottom-0 z-40 border-t border-[var(--border-hairline)] bg-[var(--bg-deepest)]/95 pb-[env(safe-area-inset-bottom)] transition-[transform,opacity] duration-200 ease-craft ${
          chromeVisible
            ? "translate-y-0 opacity-100"
            : "translate-y-full opacity-0 pointer-events-none"
        }`}
      >
        <div className="h-[2px] w-full bg-[var(--border-hairline)]">
          <div
            className="h-full bg-[var(--accent-primary)] transition-[width] duration-150 ease-craft"
            style={{ width: `${scrollPercent}%` }}
          />
        </div>

        {readingMode === "scroll" ? (
          <div className="mx-auto flex h-14 max-w-[780px] items-center justify-between px-3 sm:px-5">
            {prevChapter ? (
              <Link
                href={chapterHref(prevChapter.externalId)}
                className="inline-flex h-10 items-center gap-1 rounded-[8px] px-3 text-[13px] font-medium text-[var(--text-secondary)] transition-colors duration-150 ease-craft hover:bg-[var(--bg-raised)] hover:text-[var(--text-primary)]"
              >
                <ChevronLeft className="h-4 w-4" strokeWidth={1.5} />
                <span>Prev ch</span>
              </Link>
            ) : (
              <span className="inline-flex h-10 items-center px-3 text-[13px] text-[var(--text-muted)] opacity-50">
                Prev ch
              </span>
            )}

            <span className="font-mono text-[12px] text-[var(--text-secondary)] tabular-nums">
              {scrollPercent}% · {Math.min(activeIndex + 1, Math.max(pages.length, 1))}/
              {pages.length}
            </span>

            {nextChapter ? (
              <Link
                href={chapterHref(nextChapter.externalId)}
                className="inline-flex h-10 items-center gap-1 rounded-[8px] px-3 text-[13px] font-medium text-[var(--text-primary)] transition-colors duration-150 ease-craft hover:bg-[var(--bg-raised)]"
              >
                <span>Next ch</span>
                <ChevronRight className="h-4 w-4" strokeWidth={1.5} />
              </Link>
            ) : (
              <span className="inline-flex h-10 items-center px-3 text-[13px] text-[var(--text-muted)] opacity-50">
                Latest
              </span>
            )}
          </div>
        ) : (
          <div className="mx-auto flex h-14 max-w-[780px] items-center justify-between gap-2 px-3 sm:px-5">
            {prevChapter ? (
              <Link
                href={chapterHref(prevChapter.externalId)}
                className="inline-flex h-10 items-center gap-1 rounded-[8px] px-2.5 text-[13px] font-medium text-[var(--text-secondary)] transition-colors duration-150 ease-craft hover:bg-[var(--bg-raised)] hover:text-[var(--text-primary)]"
              >
                <ChevronLeft className="h-4 w-4" strokeWidth={1.5} />
                <span>Prev ch</span>
              </Link>
            ) : (
              <span className="inline-flex h-10 items-center px-2.5 text-[13px] text-[var(--text-muted)] opacity-50">
                Prev ch
              </span>
            )}

            <div className="flex items-center gap-1">
              <button
                type="button"
                aria-label="Previous page"
                disabled={isFirstPage}
                onClick={() => goToPage(activeIndex - 1)}
                className="flex h-9 w-9 items-center justify-center rounded-[8px] border border-[var(--border-hairline)] bg-[var(--bg-surface)] text-[var(--text-secondary)] transition-colors duration-150 ease-craft hover:bg-[var(--bg-raised)] hover:text-[var(--text-primary)] disabled:opacity-35"
              >
                <ChevronLeft className="h-4 w-4" strokeWidth={1.5} />
              </button>
              <span className="min-w-[68px] text-center font-mono text-[12px] text-[var(--text-secondary)] tabular-nums">
                {Math.min(activeIndex + 1, Math.max(pages.length, 1))} / {pages.length}
              </span>
              <button
                type="button"
                aria-label="Next page"
                disabled={isLastPage}
                onClick={() => goToPage(activeIndex + 1)}
                className="flex h-9 w-9 items-center justify-center rounded-[8px] border border-[var(--border-hairline)] bg-[var(--bg-surface)] text-[var(--text-secondary)] transition-colors duration-150 ease-craft hover:bg-[var(--bg-raised)] hover:text-[var(--text-primary)] disabled:opacity-35"
              >
                <ChevronRight className="h-4 w-4" strokeWidth={1.5} />
              </button>
            </div>

            {nextChapter ? (
              <Link
                href={chapterHref(nextChapter.externalId)}
                className="inline-flex h-10 items-center gap-1 rounded-[8px] px-2.5 text-[13px] font-medium text-[var(--text-primary)] transition-colors duration-150 ease-craft hover:bg-[var(--bg-raised)]"
              >
                <span>Next ch</span>
                <ChevronRight className="h-4 w-4" strokeWidth={1.5} />
              </Link>
            ) : (
              <span className="inline-flex h-10 items-center px-2.5 text-[13px] text-[var(--text-muted)] opacity-50">
                Latest
              </span>
            )}
          </div>
        )}
      </footer>
    </div>
  );
}
