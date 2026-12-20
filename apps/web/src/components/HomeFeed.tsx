"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import { Search } from "lucide-react";
import type { LiveSeriesCard } from "@/lib/live-sources";
import { useGuestStore } from "@/lib/guest-store";
import { SeriesCard } from "@/components/SeriesCard";

type LangFilter = "all" | "id" | "en";

interface HomeFeedProps {
  initialItems: LiveSeriesCard[];
  initialErrors: string[];
}

export function HomeFeed({ initialItems, initialErrors }: HomeFeedProps) {
  const { history, hideAdult, hydrated } = useGuestStore();
  const [langFilter, setLangFilter] = useState<LangFilter>("all");

  const continueItems = useMemo(() => {
    if (!hydrated) return [];
    return Object.values(history)
      .sort((a, b) => b.updatedAt - a.updatedAt)
      .slice(0, 6);
  }, [history, hydrated]);

  const filteredItems = useMemo(() => {
    return initialItems.filter((item) => {
      if (hideAdult && item.isAdult) return false;
      if (langFilter !== "all" && item.language !== langFilter) return false;
      return true;
    });
  }, [initialItems, langFilter, hideAdult]);

  return (
    <div className="flex flex-col gap-10">
      {/* Desktop quick search bar */}
      <div className="hidden items-center justify-between gap-4 lg:flex">
        <Link
          href="/browse"
          className="flex h-10 w-full max-w-[440px] items-center gap-2.5 rounded-[8px] border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-3 text-[14px] text-[var(--text-muted)] transition-colors duration-150 ease-craft hover:border-[var(--border-strong)] hover:text-[var(--text-secondary)]"
        >
          <Search className="h-4 w-4 shrink-0" strokeWidth={1.5} />
          <span className="truncate">Search titles</span>
        </Link>
      </div>

      {/* Continue Reading — omitted cleanly when empty */}
      {continueItems.length > 0 && (
        <section aria-labelledby="continue-heading" className="flex flex-col gap-4">
          <div className="flex items-center justify-between">
            <h1
              id="continue-heading"
              className="text-[18px] font-medium tracking-[-0.01em] text-[var(--text-primary)] sm:text-[20px]"
            >
              Continue reading
            </h1>
            <Link
              href="/library"
              className="text-[13px] text-[var(--text-secondary)] transition-colors duration-150 ease-craft hover:text-[var(--text-primary)]"
            >
              View library
            </Link>
          </div>
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4 sm:gap-4 lg:grid-cols-5 lg:gap-5 xl:grid-cols-6">
            {continueItems.map((entry) => (
              <SeriesCard
                key={entry.key}
                series={{
                  key: entry.key,
                  adapterId: entry.adapterId,
                  externalId: entry.externalId,
                  sourceName: entry.sourceName,
                  language: entry.language,
                  title: entry.title,
                  coverUrl: entry.coverUrl,
                }}
                continueMeta={{
                  chapterId: entry.chapterId,
                  chapterNumber: entry.chapterNumber,
                  scrollPercent: entry.scrollPercent,
                }}
              />
            ))}
          </div>
        </section>
      )}

      {/* Latest Updates */}
      <section aria-labelledby="latest-heading" className="flex flex-col gap-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-baseline gap-3">
            <h2
              id="latest-heading"
              className="text-[18px] font-medium tracking-[-0.01em] text-[var(--text-primary)] sm:text-[20px]"
            >
              Latest updates
            </h2>
            <span className="font-mono text-[12px] text-[var(--text-muted)] tabular-nums">
              {filteredItems.length} titles
            </span>
          </div>

          <div
            role="tablist"
            aria-label="Filter by language"
            className="inline-flex rounded-[8px] border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-0.5"
          >
            {(
              [
                { value: "all", label: "All" },
                { value: "id", label: "ID" },
                { value: "en", label: "EN" },
              ] as const
            ).map((tab) => {
              const active = langFilter === tab.value;
              return (
                <button
                  key={tab.value}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => setLangFilter(tab.value)}
                  className={`h-8 min-w-[44px] rounded-[6px] px-3 font-mono text-[12px] transition-colors duration-150 ease-craft ${
                    active
                      ? "bg-[var(--bg-raised)] text-[var(--text-primary)]"
                      : "text-[var(--text-muted)] hover:text-[var(--text-secondary)]"
                  }`}
                >
                  {tab.label}
                </button>
              );
            })}
          </div>
        </div>

        {filteredItems.length === 0 && initialErrors.length > 0 && (
          <div className="rounded-[8px] border border-[var(--border-strong)] bg-[var(--bg-surface)] px-4 py-3 text-[13px] text-[var(--text-secondary)]">
            Upstream sources are temporarily unreachable. Try again in a moment.
          </div>
        )}

        {filteredItems.length > 0 ? (
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4 sm:gap-4 lg:grid-cols-5 lg:gap-5 xl:grid-cols-6">
            {filteredItems.map((series) => (
              <SeriesCard key={series.key} series={series} />
            ))}
          </div>
        ) : (
          <div className="rounded-[12px] border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-6 text-[14px] text-[var(--text-secondary)]">
            No titles loaded for this language right now. Try switching language or refreshing.
          </div>
        )}
      </section>
    </div>
  );
}

