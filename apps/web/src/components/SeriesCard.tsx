"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import type { LiveSeriesCard } from "@/lib/live-sources";

interface SeriesCardProps {
  series: LiveSeriesCard;
  continueMeta?: {
    chapterId: string;
    chapterNumber: number;
    scrollPercent: number;
  };
}

export function SeriesCard({ series, continueMeta }: SeriesCardProps) {
  const [imgFailed, setImgFailed] = useState(false);
  const [retryCount, setRetryCount] = useState(0);

  useEffect(() => {
    setImgFailed(false);
    setRetryCount(0);
  }, [series.coverUrl]);

  const targetHref = continueMeta
    ? `/read/${encodeURIComponent(series.adapterId)}/${encodeURIComponent(series.externalId)}/${encodeURIComponent(continueMeta.chapterId)}`
    : `/series/${encodeURIComponent(series.adapterId)}/${encodeURIComponent(series.externalId)}`;

  const resolvedCover =
    retryCount > 0 && series.coverUrl
      ? `${series.coverUrl}${series.coverUrl.includes("?") ? "&" : "?"}r=${retryCount}`
      : series.coverUrl;

  return (
    <Link
      href={targetHref}
      className="group flex flex-col gap-2 rounded-[10px] focus-visible:outline-none"
    >
      <div className="relative aspect-[2/3] w-full overflow-hidden rounded-[10px] border border-[var(--border-hairline)] bg-[var(--bg-surface)]">
        {!imgFailed && resolvedCover ? (
          <img
            src={resolvedCover}
            alt={series.title}
            loading="lazy"
            decoding="async"
            onError={() => {
              if (retryCount < 1) {
                setRetryCount((n) => n + 1);
              } else {
                setImgFailed(true);
              }
            }}
            className="h-full w-full object-cover"
          />
        ) : (
          <div className="flex h-full w-full items-end bg-[var(--bg-raised)] p-3">
            <span className="line-clamp-3 text-[13px] font-medium text-[var(--text-secondary)]">
              {series.title}
            </span>
          </div>
        )}

        {continueMeta && (
          <div className="absolute inset-x-0 bottom-0 h-[3px] bg-black/50">
            <div
              className="h-full bg-[var(--accent-primary)]"
              style={{ width: `${Math.max(4, Math.min(100, continueMeta.scrollPercent))}%` }}
            />
          </div>
        )}
      </div>

      <div className="flex flex-col gap-1 px-0.5">
        <h3 className="line-clamp-2 text-balance text-[14px] font-medium leading-[19px] text-[var(--text-primary)] transition-colors duration-150 ease-craft group-hover:text-[var(--accent-primary)]">
          {series.title}
        </h3>

        {continueMeta ? (
          <p className="text-[12px] leading-[16px] text-[var(--text-muted)]">
            <span className="font-mono tabular-nums">Ch. {continueMeta.chapterNumber}</span> ·{" "}
            {series.language.toUpperCase()} ·{" "}
            <span className="font-mono tabular-nums">{continueMeta.scrollPercent}%</span>
          </p>
        ) : (
          <div className="flex items-center justify-between gap-2 text-[12px] leading-[16px] text-[var(--text-muted)]">
            <span className="truncate">
              {series.latestChapterNum ? (
                <span className="font-mono tabular-nums">Ch. {series.latestChapterNum}</span>
              ) : (
                series.sourceName
              )}
            </span>
            <span className="shrink-0 font-medium">{series.language.toUpperCase()}</span>
          </div>
        )}
      </div>
    </Link>
  );
}
