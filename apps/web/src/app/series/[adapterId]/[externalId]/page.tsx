import React from "react";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { fetchLiveSearch, fetchLiveSeriesDetail, type LiveSeriesCard } from "@/lib/live-sources";
import { SeriesDetailClient } from "@/components/SeriesDetailClient";
import { SeriesCard } from "@/components/SeriesCard";

export const dynamic = "force-dynamic";

export default async function LiveSeriesDetailPage({
  params,
}: {
  params: Promise<{ adapterId: string; externalId: string }>;
}) {
  const { adapterId, externalId } = await params;
  const decodedAdapter = decodeURIComponent(adapterId);
  const decodedExternal = decodeURIComponent(externalId);

  let data = null;
  let errorMsg: string | null = null;
  try {
    data = await fetchLiveSeriesDetail(decodedAdapter, decodedExternal);
  } catch (err) {
    errorMsg = err instanceof Error ? err.message : "Failed to load series from source";
  }

  if (!data) {
    // Automatically look for the same title on other registered sources
    const fallbackQuery = decodedExternal.replace(/[-_]+/g, " ").trim();
    let alternatives: LiveSeriesCard[] = [];
    if (fallbackQuery.length >= 2) {
      try {
        const searchRes = await fetchLiveSearch(fallbackQuery, "all");
        alternatives = searchRes.items
          .filter(
            (item) => !(item.adapterId === decodedAdapter && item.externalId === decodedExternal),
          )
          .slice(0, 6);
      } catch {
        // Ignore fallback search failure
      }
    }

    return (
      <div className="flex flex-col gap-8 py-4">
        <div className="flex flex-col items-start gap-4 rounded-[12px] border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-6">
          <h1 className="text-[20px] font-medium text-[var(--text-primary)]">
            Could not load series
          </h1>
          <p className="max-w-[56ch] text-[14px] leading-[20px] text-[var(--text-secondary)]">
            {errorMsg ?? "This source or series could not be found."}
          </p>
          <div className="flex flex-wrap gap-2.5 pt-1">
            <Link
              href="/"
              className="inline-flex h-10 items-center gap-2 rounded-[8px] border border-[var(--border-strong)] bg-[var(--bg-raised)] px-4 text-[14px] text-[var(--text-primary)] transition-colors duration-150 ease-craft hover:bg-[var(--bg-page)]"
            >
              <ArrowLeft className="h-4 w-4" strokeWidth={1.5} />
              <span>Back to home</span>
            </Link>
            <Link
              href={`/browse`}
              className="inline-flex h-10 items-center rounded-[8px] bg-[var(--btn-primary-bg)] px-4 text-[14px] font-medium text-[var(--btn-primary-fg)] transition-opacity duration-150 ease-craft hover:opacity-90"
            >
              Search other titles
            </Link>
          </div>
        </div>

        {alternatives.length > 0 && (
          <section className="flex flex-col gap-4">
            <h2 className="text-[16px] font-medium text-[var(--text-primary)]">
              Available on other sources
            </h2>
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-4 sm:gap-4 lg:grid-cols-5 lg:gap-5 xl:grid-cols-6">
              {alternatives.map((alt) => (
                <SeriesCard key={alt.key} series={alt} />
              ))}
            </div>
          </section>
        )}
      </div>
    );
  }

  // If the current source has incomplete/sparse chapters (e.g. starts above Ch. 2 or < 10 chapters),
  // automatically look up alternative sources using the title or English alt title.
  let relatedSources: LiveSeriesCard[] = [];
  const minCh =
    data.chapters.length > 0
      ? Math.min(...data.chapters.map((c) => c.chapterNumber))
      : Infinity;
  if (data.chapters.length < 10 || minCh > 2) {
    const englishAlt = data.detail.altTitles.find((t) => /^[A-Za-z0-9\s,'":!?-]+$/.test(t));
    const searchQuery = englishAlt || data.detail.title;
    try {
      const searchRes = await fetchLiveSearch(searchQuery, "all");
      relatedSources = searchRes.items
        .filter((item) => item.adapterId !== data.adapterId)
        .slice(0, 4);
    } catch {
      // Ignore related source lookup errors
    }
  }

  return <SeriesDetailClient data={data} relatedSources={relatedSources} />;
}
