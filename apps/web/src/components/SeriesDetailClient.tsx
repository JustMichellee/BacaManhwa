"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import { ArrowLeft, Bookmark, BookmarkCheck, ArrowUpDown, ExternalLink } from "lucide-react";
import type { LiveSeriesCard, LiveSeriesDetailResponse } from "@/lib/live-sources";
import { useGuestStore } from "@/lib/guest-store";

export function SeriesDetailClient({
  data,
  relatedSources = [],
}: {
  data: LiveSeriesDetailResponse;
  relatedSources?: LiveSeriesCard[];
}) {
  const { bookmarks, history, readChapters, hideAdult, toggleBookmark } = useGuestStore();
  const [sortDesc, setSortDesc] = useState(true);
  const [bypassGate, setBypassGate] = useState(false);

  const { detail, chapters, adapterId, sourceName, language, key, isAdult } = data;

  const sortedChapters = useMemo(() => {
    const copy = [...chapters];
    copy.sort((a, b) => (sortDesc ? b.chapterNumber - a.chapterNumber : a.chapterNumber - b.chapterNumber));
    return copy;
  }, [chapters, sortDesc]);

  const isBookmarked = Boolean(bookmarks[key]);
  const lastRead = history[key];
  const oldestChapter = useMemo(() => {
    if (chapters.length === 0) return undefined;
    return [...chapters].sort((a, b) => a.chapterNumber - b.chapterNumber)[0];
  }, [chapters]);

  if (isAdult && hideAdult && !bypassGate) {
    return (
      <div className="flex max-w-[540px] flex-col items-start gap-4 rounded-[12px] border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-6">
        <h1 className="text-[20px] font-medium text-[var(--text-primary)]">
          Mature content is hidden
        </h1>
        <p className="text-[14px] leading-[20px] text-[var(--text-secondary)]">
          This title is tagged with adult or mature genres. Your current content filter hides
          mature titles by default.
        </p>
        <div className="flex flex-wrap gap-2.5 pt-1">
          <button
            type="button"
            onClick={() => setBypassGate(true)}
            className="inline-flex h-10 items-center rounded-[8px] bg-[var(--btn-primary-bg)] px-4 text-[14px] font-medium text-[var(--btn-primary-fg)] transition-opacity duration-150 ease-craft hover:opacity-90"
          >
            Show this title
          </button>
          <Link
            href="/settings"
            className="inline-flex h-10 items-center rounded-[8px] border border-[var(--border-strong)] bg-[var(--bg-raised)] px-4 text-[14px] text-[var(--text-primary)] transition-colors duration-150 ease-craft hover:bg-[var(--bg-page)]"
          >
            Open settings
          </Link>
        </div>
      </div>
    );
  }

  const readHref = (chapterExtId: string) =>
    `/read/${encodeURIComponent(adapterId)}/${encodeURIComponent(detail.externalId)}/${encodeURIComponent(chapterExtId)}`;

  const primaryHref = lastRead
    ? readHref(lastRead.chapterId)
    : oldestChapter
      ? readHref(oldestChapter.externalId)
      : "#";

  return (
    <div className="flex flex-col gap-8">
      <div className="flex items-center justify-between">
        <Link
          href="/"
          className="inline-flex h-9 items-center gap-1.5 rounded-[8px] px-2 text-[14px] text-[var(--text-secondary)] transition-colors duration-150 ease-craft hover:bg-[var(--bg-surface)] hover:text-[var(--text-primary)]"
        >
          <ArrowLeft className="h-4 w-4" strokeWidth={1.5} />
          <span>Back</span>
        </Link>

        <a
          href={detail.sourceUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex h-9 items-center gap-1.5 rounded-[8px] px-2.5 font-mono text-[12px] text-[var(--text-muted)] transition-colors duration-150 ease-craft hover:bg-[var(--bg-surface)] hover:text-[var(--text-primary)]"
        >
          <span>
            {sourceName} · {language.toUpperCase()}
          </span>
          <ExternalLink className="h-3.5 w-3.5" strokeWidth={1.5} />
        </a>
      </div>

      {/* Hero Metadata Header */}
      <div className="flex flex-col gap-6 sm:flex-row sm:items-start">
        <div className="w-[148px] shrink-0 overflow-hidden rounded-[12px] border border-[var(--border-hairline)] bg-[var(--bg-surface)] sm:w-[196px]">
          {detail.coverUrl ? (
            <img
              src={detail.coverUrl}
              alt={detail.title}
              className="aspect-[2/3] w-full object-cover"
            />
          ) : (
            <div className="flex aspect-[2/3] items-end bg-[var(--bg-raised)] p-3 text-[13px] text-[var(--text-secondary)]">
              {detail.title}
            </div>
          )}
        </div>

        <div className="flex flex-1 flex-col gap-4">
          <div className="flex flex-col gap-1.5">
            <h1 className="text-[24px] font-medium leading-[1.15] tracking-[-0.02em] text-[var(--text-primary)] sm:text-[32px]">
              {detail.title}
            </h1>
            {detail.altTitles.length > 0 && (
              <p className="line-clamp-2 text-[13px] text-[var(--text-secondary)]">
                {detail.altTitles.slice(0, 3).join(" · ")}
              </p>
            )}
            <p className="text-[13px] text-[var(--text-muted)]">
              {detail.status.charAt(0).toUpperCase() + detail.status.slice(1)}
              {detail.author ? ` · ${detail.author}` : ""} · {sourceName} ({language.toUpperCase()})
            </p>
          </div>

          {detail.genres.length > 0 && (
            <div className="flex flex-wrap gap-1.5">
              {detail.genres.map((genre) => (
                <span
                  key={genre}
                  className="rounded-[6px] border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-2.5 py-1 text-[12px] text-[var(--text-secondary)]"
                >
                  {genre}
                </span>
              ))}
            </div>
          )}

          {detail.synopsis && (
            <p className="max-w-[68ch] text-[14px] leading-[22px] text-[var(--text-secondary)]">
              {detail.synopsis}
            </p>
          )}

          <div className="flex flex-wrap items-center gap-2.5 pt-1">
            {chapters.length > 0 && (
              <Link
                href={primaryHref}
                className="inline-flex h-11 items-center justify-center rounded-[8px] bg-[var(--btn-primary-bg)] px-5 text-[14px] font-medium text-[var(--btn-primary-fg)] transition-opacity duration-150 ease-craft hover:opacity-90"
              >
                {lastRead
                  ? `Continue Ch. ${lastRead.chapterNumber}`
                  : oldestChapter
                    ? `Start reading Ch. ${oldestChapter.chapterNumber}`
                    : "Start reading"}
              </Link>
            )}

            <button
              type="button"
              onClick={() =>
                toggleBookmark({
                  key,
                  adapterId,
                  externalId: detail.externalId,
                  sourceName,
                  language,
                  title: detail.title,
                  coverUrl: detail.coverUrl,
                })
              }
              className="inline-flex h-11 items-center justify-center gap-2 rounded-[8px] border border-[var(--border-strong)] bg-[var(--bg-surface)] px-4 text-[14px] font-medium text-[var(--text-primary)] transition-colors duration-150 ease-craft hover:bg-[var(--bg-raised)]"
            >
              {isBookmarked ? (
                <BookmarkCheck
                  className="h-4 w-4 text-[var(--accent-primary)]"
                  strokeWidth={1.5}
                />
              ) : (
                <Bookmark className="h-4 w-4 text-[var(--text-secondary)]" strokeWidth={1.5} />
              )}
              <span>{isBookmarked ? "In library" : "Add to library"}</span>
            </button>
          </div>
        </div>
      </div>

      {/* Chapter List */}
      <section className="flex flex-col gap-4 border-t border-[var(--border-hairline)] pt-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <h2 className="text-[16px] font-medium text-[var(--text-primary)]">Chapters</h2>
            <span className="font-mono text-[12px] text-[var(--text-muted)] tabular-nums">
              {chapters.length}
            </span>
          </div>

          <button
            type="button"
            onClick={() => setSortDesc((v) => !v)}
            className="inline-flex h-10 items-center gap-1.5 rounded-[8px] border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-3 text-[13px] text-[var(--text-secondary)] transition-colors duration-150 ease-craft hover:bg-[var(--bg-raised)] hover:text-[var(--text-primary)]"
          >
            <ArrowUpDown className="h-3.5 w-3.5" strokeWidth={1.5} />
            <span>{sortDesc ? "Newest first" : "Oldest first"}</span>
          </button>
        </div>

        {relatedSources.length > 0 && (
          <div className="flex flex-wrap items-center gap-2 rounded-[10px] border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-4 py-3 text-[13px] text-[var(--text-secondary)]">
            <span>Missing chapters on {sourceName}? Switch source:</span>
            {relatedSources.map((alt) => (
              <Link
                key={alt.key}
                href={`/series/${encodeURIComponent(alt.adapterId)}/${encodeURIComponent(alt.externalId)}`}
                className="inline-flex h-8 items-center gap-1.5 rounded-[6px] border border-[var(--border-strong)] bg-[var(--bg-raised)] px-2.5 text-[12px] font-medium text-[var(--text-primary)] transition-colors duration-150 ease-craft hover:border-[var(--accent-primary)]"
              >
                <span className="max-w-[160px] truncate">{alt.title}</span>
                <span className="text-[var(--text-muted)]">
                  · {alt.sourceName} ({alt.language.toUpperCase()})
                </span>
              </Link>
            ))}
          </div>
        )}

        {sortedChapters.length > 0 ? (
          <div className="flex flex-col divide-y divide-[var(--border-hairline)] overflow-hidden rounded-[12px] border border-[var(--border-hairline)] bg-[var(--bg-surface)]">
            {sortedChapters.map((chapter) => {
              const readKey = `${adapterId}::${chapter.externalId}`;
              const isRead = Boolean(readChapters[readKey]);
              const isCurrent = lastRead?.chapterId === chapter.externalId;

              return (
                <Link
                  key={chapter.externalId}
                  href={readHref(chapter.externalId)}
                  className="flex min-h-[52px] items-center justify-between gap-4 px-4 py-3 transition-colors duration-150 ease-craft hover:bg-[var(--bg-raised)]"
                >
                  <div className="flex min-w-0 items-baseline gap-3">
                    <span
                      className={`shrink-0 font-mono text-[13px] tabular-nums ${
                        isCurrent
                          ? "text-[var(--accent-primary)]"
                          : isRead
                            ? "text-[var(--text-muted)]"
                            : "text-[var(--text-primary)]"
                      }`}
                    >
                      Ch. {chapter.chapterNumber}
                    </span>
                    <span
                      className={`truncate text-[14px] ${
                        isRead ? "text-[var(--text-muted)]" : "text-[var(--text-secondary)]"
                      }`}
                    >
                      {chapter.title || `Chapter ${chapter.chapterNumber}`}
                    </span>
                  </div>

                  {isCurrent && (
                    <span className="shrink-0 font-mono text-[12px] text-[var(--accent-primary)] tabular-nums">
                      {lastRead.scrollPercent}%
                    </span>
                  )}
                </Link>
              );
            })}
          </div>
        ) : (
          <div className="rounded-[12px] border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-5 text-[14px] text-[var(--text-secondary)]">
            No chapters could be parsed from {sourceName} for this title.
          </div>
        )}
      </section>
    </div>
  );
}

