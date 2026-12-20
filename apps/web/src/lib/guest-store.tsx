"use client";

import React, { createContext, useContext, useEffect, useState, useCallback } from "react";
import type { SourceLanguage } from "@bacamanhwa/adapters";

export type BookmarkStatus = "reading" | "plan_to_read" | "completed";
export type ThemeMode = "dark" | "light";
export type ReadingMode = "scroll" | "page";

export interface SeriesSnapshot {
  key: string; // `${adapterId}::${externalId}`
  adapterId: string;
  externalId: string;
  sourceName: string;
  language: SourceLanguage;
  title: string;
  coverUrl: string;
}

export interface BookmarkRecord extends SeriesSnapshot {
  status: BookmarkStatus;
  updatedAt: number;
}

export interface ReadingHistoryRecord extends SeriesSnapshot {
  chapterId: string;
  chapterNumber: number;
  chapterTitle: string;
  scrollPercent: number;
  pageIndex?: number;
  updatedAt: number;
}

export interface SyncAccount {
  email: string;
  provider: "google" | "magic_link";
  lastSyncedAt: number;
}

interface GuestState {
  theme: ThemeMode;
  hideAdult: boolean;
  readingMode: ReadingMode;
  bookmarks: Record<string, BookmarkRecord>;
  history: Record<string, ReadingHistoryRecord>;
  readChapters: Record<string, boolean>;
  chapterProgress: Record<string, number>;
  account: SyncAccount | null;
}

const STORAGE_KEY = "bacamanhwa_guest_v2";

const DEFAULT_STATE: GuestState = {
  theme: "dark",
  hideAdult: true,
  readingMode: "scroll",
  bookmarks: {},
  history: {},
  readChapters: {},
  chapterProgress: {},
  account: null,
};

interface GuestStoreValue extends GuestState {
  hydrated: boolean;
  toastMessage: string | null;
  dismissToast: () => void;
  toggleTheme: () => void;
  setHideAdult: (value: boolean) => void;
  toggleHideAdult: () => void;
  setReadingMode: (mode: ReadingMode) => void;
  toggleBookmark: (series: SeriesSnapshot) => void;
  setBookmarkStatus: (seriesKey: string, status: BookmarkStatus) => void;
  recordReadingProgress: (entry: Omit<ReadingHistoryRecord, "updatedAt">) => void;
  signInAndSync: (email: string, provider: "google" | "magic_link") => void;
  signOut: () => void;
}

const GuestStoreContext = createContext<GuestStoreValue | null>(null);

export function GuestStoreProvider({ children }: { children: React.ReactNode }) {
  const [state, setState] = useState<GuestState>(DEFAULT_STATE);
  const [hydrated, setHydrated] = useState(false);
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  const showToast = useCallback((msg: string) => {
    setToastMessage(msg);
  }, []);

  useEffect(() => {
    if (!toastMessage) return;
    const timer = window.setTimeout(() => setToastMessage(null), 3200);
    return () => window.clearTimeout(timer);
  }, [toastMessage]);

  useEffect(() => {
    try {
      const raw = window.localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw) as Partial<GuestState>;
        setState({
          theme: parsed.theme === "light" ? "light" : "dark",
          hideAdult: typeof parsed.hideAdult === "boolean" ? parsed.hideAdult : true,
          readingMode: parsed.readingMode === "page" ? "page" : "scroll",
          bookmarks: parsed.bookmarks ?? {},
          history: parsed.history ?? {},
          readChapters: parsed.readChapters ?? {},
          chapterProgress: parsed.chapterProgress ?? {},
          account: parsed.account ?? null,
        });
      }
    } catch {
      // Ignore storage read errors
    } finally {
      setHydrated(true);
    }
  }, []);

  useEffect(() => {
    if (!hydrated) return;
    document.documentElement.setAttribute("data-theme", state.theme);
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch {
      // Ignore storage quota errors
    }
  }, [state, hydrated]);

  const toggleTheme = useCallback(() => {
    setState((prev) => ({
      ...prev,
      theme: prev.theme === "dark" ? "light" : "dark",
    }));
  }, []);

  const setHideAdult = useCallback(
    (value: boolean) => {
      setState((prev) => ({ ...prev, hideAdult: value }));
      showToast(value ? "Adult & mature genres hidden" : "Adult & mature genres shown");
    },
    [showToast],
  );

  const toggleHideAdult = useCallback(() => {
    setState((prev) => {
      const next = !prev.hideAdult;
      showToast(next ? "Adult & mature genres hidden" : "Adult & mature genres shown");
      return { ...prev, hideAdult: next };
    });
  }, [showToast]);

  const setReadingMode = useCallback((mode: ReadingMode) => {
    setState((prev) => ({ ...prev, readingMode: mode }));
  }, []);

  const toggleBookmark = useCallback(
    (series: SeriesSnapshot) => {
      setState((prev) => {
        const nextBookmarks = { ...prev.bookmarks };
        if (nextBookmarks[series.key]) {
          delete nextBookmarks[series.key];
          showToast("Removed from library");
        } else {
          nextBookmarks[series.key] = {
            ...series,
            status: "reading",
            updatedAt: Date.now(),
          };
          showToast("Added to library");
        }
        return { ...prev, bookmarks: nextBookmarks };
      });
    },
    [showToast],
  );

  const setBookmarkStatus = useCallback((seriesKey: string, status: BookmarkStatus) => {
    setState((prev) => {
      const existing = prev.bookmarks[seriesKey];
      if (!existing) return prev;
      return {
        ...prev,
        bookmarks: {
          ...prev.bookmarks,
          [seriesKey]: { ...existing, status, updatedAt: Date.now() },
        },
      };
    });
  }, []);

  const recordReadingProgress = useCallback(
    (entry: Omit<ReadingHistoryRecord, "updatedAt">) => {
      const readKey = `${entry.adapterId}::${entry.chapterId}`;
      const pageIdx = typeof entry.pageIndex === "number" ? Math.max(0, entry.pageIndex) : 0;
      setState((prev) => ({
        ...prev,
        history: {
          ...prev.history,
          [entry.key]: {
            ...entry,
            pageIndex: pageIdx,
            updatedAt: Date.now(),
          },
        },
        readChapters: {
          ...prev.readChapters,
          [readKey]: true,
        },
        chapterProgress: {
          ...prev.chapterProgress,
          [readKey]: pageIdx,
        },
      }));
    },
    [],
  );

  const signInAndSync = useCallback(
    (email: string, provider: "google" | "magic_link") => {
      setState((prev) => {
        const bookmarkCount = Object.keys(prev.bookmarks).length;
        const historyCount = Object.keys(prev.history).length;
        showToast(
          `Synced ${bookmarkCount} bookmarks and ${historyCount} reading records to ${email}`,
        );
        return {
          ...prev,
          account: {
            email,
            provider,
            lastSyncedAt: Date.now(),
          },
        };
      });
    },
    [showToast],
  );

  const signOut = useCallback(() => {
    setState((prev) => ({ ...prev, account: null }));
    showToast("Signed out. Local library remains saved on this device");
  }, [showToast]);

  return (
    <GuestStoreContext.Provider
      value={{
        ...state,
        hydrated,
        toastMessage,
        dismissToast: () => setToastMessage(null),
        toggleTheme,
        setHideAdult,
        toggleHideAdult,
        setReadingMode,
        toggleBookmark,
        setBookmarkStatus,
        recordReadingProgress,
        signInAndSync,
        signOut,
      }}
    >
      {children}
    </GuestStoreContext.Provider>
  );
}

export function useGuestStore(): GuestStoreValue {
  const ctx = useContext(GuestStoreContext);
  if (!ctx) {
    throw new Error("useGuestStore must be used inside GuestStoreProvider");
  }
  return ctx;
}
