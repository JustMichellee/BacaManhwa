"use client";

import React, { useEffect, useMemo, useState } from "react";
import { Search, X } from "lucide-react";
import type { LiveSeriesCard } from "@/lib/live-sources";
import { useGuestStore } from "@/lib/guest-store";
import { SeriesCard } from "@/components/SeriesCard";

export default function BrowsePage() {
  const { hideAdult } = useGuestStore();
  const [query, setQuery] = useState("");
  const [lang, setLang] = useState<"all" | "id" | "en">("all");
  const [items, setItems] = useState<LiveSeriesCard[]>([]);
  const [errors, setErrors] = useState<string[]>([]);
  const [loading, setLoading] = useState(true);

  const visibleItems = useMemo(() => {
    if (!hideAdult) return items;
    return items.filter((item) => !item.isAdult);
  }, [items, hideAdult]);

  useEffect(() => {
    const controller = new AbortController();
    let active = true;
    const timer = window.setTimeout(async () => {
      setLoading(true);
      try {
        const params = new URLSearchParams({ lang });
        if (query.trim()) params.set("q", query.trim());
        const res = await fetch(`/api/catalog?${params.toString()}`, {
          signal: controller.signal,
        });
        const data = (await res.json()) as { items: LiveSeriesCard[]; errors: string[] };
        if (!active) return;
        setItems(data.items ?? []);
        setErrors(data.errors ?? []);
      } catch (err) {
        if (active && (err as Error).name !== "AbortError") {
          setErrors(["Failed to fetch live catalog"]);
        }
      } finally {
        if (active) setLoading(false);
      }
    }, query.trim() ? 350 : 0);

    return () => {
      active = false;
      window.clearTimeout(timer);
      controller.abort();
    };
  }, [query, lang]);

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-col gap-4">
        <h1 className="text-[20px] font-medium tracking-[-0.01em] text-[var(--text-primary)] sm:text-[24px]">
          Browse catalog
        </h1>

        <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
          <div className="relative flex-1">
            <Search
              className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--text-muted)]"
              strokeWidth={1.5}
            />
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search titles"
              className="h-11 w-full rounded-[8px] border border-[var(--border-hairline)] bg-[var(--bg-surface)] pl-9 pr-9 text-[14px] text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:border-[var(--border-strong)] focus:outline-none"
            />
            {query && (
              <button
                type="button"
                onClick={() => setQuery("")}
                aria-label="Clear search"
                className="absolute right-2.5 top-1/2 flex h-7 w-7 -translate-y-1/2 items-center justify-center rounded-[6px] text-[var(--text-muted)] hover:text-[var(--text-primary)]"
              >
                <X className="h-4 w-4" strokeWidth={1.5} />
              </button>
            )}
          </div>

          <div
            role="tablist"
            aria-label="Filter by language"
            className="inline-flex h-11 items-center rounded-[8px] border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-1"
          >
            {(
              [
                { value: "all", label: "All" },
                { value: "id", label: "ID" },
                { value: "en", label: "EN" },
              ] as const
            ).map((tab) => {
              const active = lang === tab.value;
              return (
                <button
                  key={tab.value}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => setLang(tab.value)}
                  className={`h-9 rounded-[6px] px-3 font-mono text-[12px] transition-colors duration-150 ease-craft ${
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

        <div className="flex items-center justify-between text-[13px] text-[var(--text-muted)]">
          <span className="font-mono tabular-nums">
            {loading ? "Searching sources..." : `${visibleItems.length} results`}
          </span>
          {(query || lang !== "all") && (
            <button
              type="button"
              onClick={() => {
                setQuery("");
                setLang("all");
              }}
              className="text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
            >
              Reset filters
            </button>
          )}
        </div>
      </div>

      {!loading && visibleItems.length === 0 && errors.length > 0 && (
        <div className="rounded-[8px] border border-[var(--border-strong)] bg-[var(--bg-surface)] px-4 py-3 text-[13px] text-[var(--text-secondary)]">
          Upstream sources are temporarily unreachable. Try again in a moment.
        </div>
      )}

      {loading ? (
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4 sm:gap-4 lg:grid-cols-5 lg:gap-5 xl:grid-cols-6">
          {Array.from({ length: 12 }).map((_, idx) => (
            <div key={idx} className="flex flex-col gap-2">
              <div className="aspect-[2/3] w-full rounded-[10px] border border-[var(--border-hairline)] bg-[var(--bg-surface)]" />
              <div className="h-4 w-4/5 rounded bg-[var(--bg-surface)]" />
              <div className="h-3 w-1/2 rounded bg-[var(--bg-surface)]" />
            </div>
          ))}
        </div>
      ) : visibleItems.length > 0 ? (
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4 sm:gap-4 lg:grid-cols-5 lg:gap-5 xl:grid-cols-6">
          {visibleItems.map((series) => (
            <SeriesCard key={series.key} series={series} />
          ))}
        </div>
      ) : (
        <div className="flex flex-col items-start gap-3 rounded-[12px] border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-6">
          <p className="text-[15px] font-medium text-[var(--text-primary)]">
            No matching titles found
          </p>
          <p className="text-[14px] text-[var(--text-secondary)]">
            Try a shorter keyword or switch between Indonesian and English sources.
          </p>
        </div>
      )}
    </div>
  );
}
