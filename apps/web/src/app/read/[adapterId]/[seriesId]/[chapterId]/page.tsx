import React from "react";
import Link from "next/link";
import { fetchLiveChapterPages, fetchLiveSeriesDetail } from "@/lib/live-sources";
import { LongStripReader } from "@/components/LongStripReader";

export const dynamic = "force-dynamic";

export default async function LiveReadChapterPage({
  params,
}: {
  params: Promise<{ adapterId: string; seriesId: string; chapterId: string }>;
}) {
  const { adapterId, seriesId, chapterId } = await params;
  const decodedAdapter = decodeURIComponent(adapterId);
  const decodedSeries = decodeURIComponent(seriesId);
  const decodedChapter = decodeURIComponent(chapterId);

  const [seriesData, pages] = await Promise.all([
    fetchLiveSeriesDetail(decodedAdapter, decodedSeries).catch(() => null),
    fetchLiveChapterPages(decodedAdapter, decodedChapter).catch(() => null),
  ]);

  if (!seriesData || !pages) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center gap-4 bg-[var(--bg-reader)] p-6 text-center">
        <p className="text-[18px] font-medium text-[var(--text-primary)]">
          Could not load chapter from source
        </p>
        <p className="max-w-[44ch] text-[14px] text-[var(--text-secondary)]">
          The upstream website may be temporarily unreachable or the chapter URL changed.
        </p>
        <Link
          href="/"
          className="inline-flex h-11 items-center rounded-[8px] bg-[var(--btn-primary-bg)] px-5 text-[14px] font-medium text-[var(--btn-primary-fg)]"
        >
          Back to home
        </Link>
      </div>
    );
  }

  const chapter = seriesData.chapters.find((c) => c.externalId === decodedChapter) ?? {
    externalId: decodedChapter,
    chapterNumber: 0,
    title: decodedChapter,
  };

  return (
    <LongStripReader
      adapterId={seriesData.adapterId}
      sourceName={seriesData.sourceName}
      language={seriesData.language}
      seriesExternalId={seriesData.detail.externalId}
      seriesTitle={seriesData.detail.title}
      seriesCoverUrl={seriesData.detail.coverUrl}
      chapter={chapter}
      chapters={seriesData.chapters}
      pages={pages}
    />
  );
}

