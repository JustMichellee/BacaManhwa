"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import { useGuestStore, type BookmarkStatus } from "@/lib/guest-store";
import { SeriesCard } from "@/components/SeriesCard";

type LibraryTab = BookmarkStatus | "history";

export default function LibraryPage() {
  const { bookmarks, history, hydrated } = useGuestStore();
  const [tab, setTab] = useState<LibraryTab>("reading");

  const items = useMemo(() => {
    if (!hydrated) return [];
    if (tab === "history") {
      return Object.values(history)
        .sort((a, b) => b.updatedAt - a.updatedAt)
        .map((entry) => ({
          series: {
            key: entry.key,
            adapterId: entry.adapterId,
            externalId: entry.externalId,
            sourceName: entry.sourceName,
            language: entry.language,
            title: entry.title,
            coverUrl: entry.coverUrl,
          },
          continueMeta: {
            chapterId: entry.chapterId,
            chapterNumber: entry.chapterNumber,
            scrollPercent: entry.scrollPercent,
          },
        }));
    }

    return Object.values(bookmarks)
      .filter((b) => b.status === tab)
      .sort((a, b) => b.updatedAt - a.updatedAt)
      .map((bm) => {
        const entry = history[bm.key];
        return {
          series: {
            key: bm.key,
            adapterId: bm.adapterId,
            externalId: bm.externalId,
            sourceName: bm.sourceName,
            language: bm.language,
            title: bm.title,
            coverUrl: bm.coverUrl,
          },
          continueMeta: entry
            ? {
                chapterId: entry.chapterId,
                chapterNumber: entry.chapterNumber,
                scrollPercent: entry.scrollPercent,
              }
            : undefined,
        };
      });
  }, [bookmarks, history, hydrated, tab]);

  const tabs: Array<{ id: LibraryTab; label: string }> = [
    { id: "reading", label: "Reading" },
    { id: "plan_to_read", label: "Plan to read" },
    { id: "completed", label: "Completed" },
    { id: "history", label: "History" },
  ];

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-col gap-4">
        <h1 className="text-[20px] font-medium tracking-[-0.01em] text-[var(--text-primary)] sm:text-[24px]">
          Library
        </h1>

        <div
          role="tablist"
          aria-label="Library shelves"
          className="flex flex-wrap gap-1 border-b border-[var(--border-hairline)] pb-3"
        >
          {tabs.map((item) => {
            const active = tab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => setTab(item.id)}
                className={`h-9 rounded-[8px] px-3.5 text-[14px] font-medium transition-colors duration-150 ease-craft ${
                  active
                    ? "bg-[var(--bg-raised)] text-[var(--text-primary)]"
                    : "text-[var(--text-secondary)] hover:bg-[var(--bg-surface)] hover:text-[var(--text-primary)]"
                }`}
              >
                {item.label}
              </button>
            );
          })}
        </div>
      </div>

      {items.length > 0 ? (
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4 sm:gap-4 lg:grid-cols-5 lg:gap-5 xl:grid-cols-6">
          {items.map(({ series, continueMeta }) => (
            <SeriesCard key={series.key} series={series} continueMeta={continueMeta} />
          ))}
        </div>
      ) : (
        <div className="flex flex-col items-start gap-3 rounded-[12px] border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-6">
          <p className="text-[15px] font-medium text-[var(--text-primary)]">
            Nothing here yet
          </p>
          <p className="max-w-[46ch] text-[14px] leading-[20px] text-[var(--text-secondary)]">
            {tab === "history"
              ? "Chapters you open are saved automatically on this device so you can pick up right where you left off."
              : "Bookmark any series to track updates and keep your reading list organized across Indonesian and English sources."}
          </p>
          <Link
            href="/browse"
            className="mt-1 inline-flex h-10 items-center rounded-[8px] bg-[var(--btn-primary-bg)] px-4 text-[14px] font-medium text-[var(--btn-primary-fg)] transition-opacity duration-150 ease-craft hover:opacity-90"
          >
            Browse catalog
          </Link>
        </div>
      )}
    </div>
  );
}
