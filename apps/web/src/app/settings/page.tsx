"use client";

import React from "react";
import { ShieldCheck, Sun, Moon, Rows3, BookOpen } from "lucide-react";
import { useGuestStore } from "@/lib/guest-store";

export default function SettingsPage() {
  const { hideAdult, setHideAdult, readingMode, setReadingMode, theme, toggleTheme } =
    useGuestStore();

  return (
    <div className="flex max-w-[680px] flex-col gap-8">
      <div className="flex flex-col gap-1.5">
        <h1 className="text-[20px] font-medium tracking-[-0.01em] text-[var(--text-primary)] sm:text-[24px]">
          Settings
        </h1>
        <p className="text-[14px] text-[var(--text-secondary)]">
          Preferences are saved locally on this device and apply immediately across all sources.
        </p>
      </div>

      {/* Content Filter */}
      <section className="flex flex-col gap-3">
        <h2 className="text-[15px] font-medium text-[var(--text-primary)]">Content filter</h2>

        <div className="flex items-start justify-between gap-4 rounded-[12px] border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-5">
          <div className="flex items-start gap-3">
            <ShieldCheck
              className="mt-0.5 h-[18px] w-[18px] shrink-0 text-[var(--text-secondary)]"
              strokeWidth={1.5}
            />
            <div className="flex flex-col gap-1">
              <label
                htmlFor="hide-adult-switch"
                className="cursor-pointer text-[14px] font-medium text-[var(--text-primary)]"
              >
                Hide adult &amp; mature genres
              </label>
              <p className="max-w-[46ch] text-[13px] leading-[19px] text-[var(--text-secondary)]">
                Enabled by default. Filters out titles tagged Adult, Mature, Smut, Erotica, Ecchi,
                Hentai, or 18+ across Home, Browse, and direct series links. Turn off to show all
                catalog titles.
              </p>
            </div>
          </div>

          <button
            id="hide-adult-switch"
            type="button"
            role="switch"
            aria-checked={hideAdult}
            onClick={() => setHideAdult(!hideAdult)}
            className={`relative mt-0.5 inline-flex h-7 w-12 shrink-0 cursor-pointer items-center rounded-full border transition-colors duration-150 ease-craft ${
              hideAdult
                ? "border-transparent bg-[var(--accent-primary)]"
                : "border-[var(--border-strong)] bg-[var(--bg-raised)]"
            }`}
          >
            <span
              className={`inline-block h-5 w-5 rounded-full bg-white transition-transform duration-150 ease-craft ${
                hideAdult ? "translate-x-6" : "translate-x-1"
              }`}
            />
          </button>
        </div>
      </section>

      {/* Reader Mode */}
      <section className="flex flex-col gap-3">
        <h2 className="text-[15px] font-medium text-[var(--text-primary)]">Reader</h2>

        <div className="flex flex-wrap items-center justify-between gap-4 rounded-[12px] border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-5">
          <div className="flex flex-col gap-1">
            <p className="text-[14px] font-medium text-[var(--text-primary)]">Default reading mode</p>
            <p className="text-[13px] text-[var(--text-secondary)]">
              You can also switch between Scroll and Page directly inside the reader.
            </p>
          </div>

          <div
            role="radiogroup"
            aria-label="Default reading mode"
            className="inline-flex rounded-[8px] border border-[var(--border-hairline)] bg-[var(--bg-page)] p-0.5"
          >
            <button
              type="button"
              role="radio"
              aria-checked={readingMode === "scroll"}
              onClick={() => setReadingMode("scroll")}
              className={`inline-flex h-9 items-center gap-1.5 rounded-[6px] px-3 text-[13px] font-medium transition-colors duration-150 ease-craft ${
                readingMode === "scroll"
                  ? "bg-[var(--bg-raised)] text-[var(--text-primary)]"
                  : "text-[var(--text-muted)] hover:text-[var(--text-secondary)]"
              }`}
            >
              <Rows3 className="h-3.5 w-3.5" strokeWidth={1.5} />
              <span>Scroll</span>
            </button>
            <button
              type="button"
              role="radio"
              aria-checked={readingMode === "page"}
              onClick={() => setReadingMode("page")}
              className={`inline-flex h-9 items-center gap-1.5 rounded-[6px] px-3 text-[13px] font-medium transition-colors duration-150 ease-craft ${
                readingMode === "page"
                  ? "bg-[var(--bg-raised)] text-[var(--text-primary)]"
                  : "text-[var(--text-muted)] hover:text-[var(--text-secondary)]"
              }`}
            >
              <BookOpen className="h-3.5 w-3.5" strokeWidth={1.5} />
              <span>Page</span>
            </button>
          </div>
        </div>
      </section>

      {/* Appearance */}
      <section className="flex flex-col gap-3">
        <h2 className="text-[15px] font-medium text-[var(--text-primary)]">Appearance</h2>

        <div className="flex flex-wrap items-center justify-between gap-4 rounded-[12px] border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-5">
          <div className="flex flex-col gap-1">
            <p className="text-[14px] font-medium text-[var(--text-primary)]">Theme</p>
            <p className="text-[13px] text-[var(--text-secondary)]">
              Dark mode uses OLED pure black inside the vertical reader.
            </p>
          </div>

          <div
            role="radiogroup"
            aria-label="Theme selection"
            className="inline-flex rounded-[8px] border border-[var(--border-hairline)] bg-[var(--bg-page)] p-0.5"
          >
            <button
              type="button"
              role="radio"
              aria-checked={theme === "dark"}
              onClick={() => theme !== "dark" && toggleTheme()}
              className={`inline-flex h-9 items-center gap-1.5 rounded-[6px] px-3 text-[13px] font-medium transition-colors duration-150 ease-craft ${
                theme === "dark"
                  ? "bg-[var(--bg-raised)] text-[var(--text-primary)]"
                  : "text-[var(--text-muted)] hover:text-[var(--text-secondary)]"
              }`}
            >
              <Moon className="h-3.5 w-3.5" strokeWidth={1.5} />
              <span>Dark</span>
            </button>
            <button
              type="button"
              role="radio"
              aria-checked={theme === "light"}
              onClick={() => theme !== "light" && toggleTheme()}
              className={`inline-flex h-9 items-center gap-1.5 rounded-[6px] px-3 text-[13px] font-medium transition-colors duration-150 ease-craft ${
                theme === "light"
                  ? "bg-[var(--bg-raised)] text-[var(--text-primary)]"
                  : "text-[var(--text-muted)] hover:text-[var(--text-secondary)]"
              }`}
            >
              <Sun className="h-3.5 w-3.5" strokeWidth={1.5} />
              <span>Light</span>
            </button>
          </div>
        </div>
      </section>
    </div>
  );
}
