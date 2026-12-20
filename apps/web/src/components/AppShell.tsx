"use client";

import React, { useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  Home,
  Compass,
  Bookmark,
  Settings,
  Cloud,
  Search,
  Sun,
  Moon,
  X,
} from "lucide-react";
import { useGuestStore } from "@/lib/guest-store";
import { SyncDialog } from "@/components/SyncDialog";

const NAV_ITEMS = [
  { href: "/", label: "Home", icon: Home },
  { href: "/browse", label: "Browse", icon: Compass },
  { href: "/library", label: "Library", icon: Bookmark },
  { href: "/settings", label: "Settings", icon: Settings },
];

const MOBILE_NAV_ITEMS = [
  { href: "/", label: "Home", icon: Home },
  { href: "/browse", label: "Browse", icon: Compass },
  { href: "/library", label: "Library", icon: Bookmark },
];

export function AppShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const { theme, toggleTheme, account, toastMessage, dismissToast } = useGuestStore();
  const [syncOpen, setSyncOpen] = useState(false);

  // Experience / Read mode: let the Long-Strip Reader own the entire viewport
  const isReaderRoute = pathname.startsWith("/read/");
  if (isReaderRoute) {
    return <>{children}</>;
  }

  return (
    <div className="min-h-screen bg-[var(--bg-page)] text-[var(--text-primary)]">
      {/* Desktop Sidebar (>= 1024px) */}
      <aside className="fixed inset-y-0 left-0 z-30 hidden w-[248px] flex-col border-r border-[var(--border-hairline)] bg-[var(--bg-deepest)] px-4 py-5 lg:flex">
        <div className="flex items-center justify-between px-2 pb-6">
          <Link
            href="/"
            className="text-[16px] font-semibold tracking-[-0.02em] text-[var(--text-primary)]"
          >
            BacaManhwa
          </Link>
          <button
            type="button"
            onClick={toggleTheme}
            aria-label={theme === "dark" ? "Switch to light mode" : "Switch to dark mode"}
            className="flex h-8 w-8 items-center justify-center rounded-[8px] text-[var(--text-secondary)] transition-colors duration-150 ease-craft hover:bg-[var(--bg-raised)] hover:text-[var(--text-primary)]"
          >
            {theme === "dark" ? (
              <Sun className="h-4 w-4" strokeWidth={1.5} />
            ) : (
              <Moon className="h-4 w-4" strokeWidth={1.5} />
            )}
          </button>
        </div>

        <nav className="flex flex-col gap-1" aria-label="Main navigation">
          {NAV_ITEMS.map(({ href, label, icon: Icon }) => {
            const active = href === "/" ? pathname === "/" : pathname.startsWith(href);
            return (
              <Link
                key={href}
                href={href}
                className={`flex h-9 items-center gap-2.5 rounded-[8px] px-2.5 text-[14px] font-medium transition-colors duration-150 ease-craft ${
                  active
                    ? "bg-[var(--bg-raised)] text-[var(--text-primary)]"
                    : "text-[var(--text-secondary)] hover:bg-[var(--bg-surface)] hover:text-[var(--text-primary)]"
                }`}
              >
                <Icon
                  className={`h-4 w-4 shrink-0 ${
                    active ? "text-[var(--text-primary)]" : "text-[var(--text-muted)]"
                  }`}
                  strokeWidth={1.5}
                />
                <span>{label}</span>
              </Link>
            );
          })}
        </nav>

        <div className="mt-6 border-t border-[var(--border-hairline)] pt-5">
          <p className="px-2.5 pb-2 text-[12px] text-[var(--text-muted)]">Cross-device sync</p>
          <button
            type="button"
            onClick={() => setSyncOpen(true)}
            className="flex h-9 w-full items-center gap-2.5 rounded-[8px] px-2.5 text-left text-[14px] font-medium text-[var(--text-secondary)] transition-colors duration-150 ease-craft hover:bg-[var(--bg-raised)] hover:text-[var(--text-primary)]"
          >
            <Cloud className="h-4 w-4 shrink-0 text-[var(--text-muted)]" strokeWidth={1.5} />
            <span className="truncate">
              {account ? account.email : "Sign in to sync"}
            </span>
          </button>
          <p className="mt-2 px-2.5 text-[12px] leading-[16px] text-[var(--text-muted)]">
            {account
              ? "Bookmarks and reading progress sync across devices."
              : "Guest mode active. Progress is saved locally on this device."}
          </p>
        </div>
      </aside>

      {/* Mobile & Tablet Top Header (< 1024px) */}
      <header className="sticky top-0 z-30 flex h-[52px] items-center justify-between border-b border-[var(--border-hairline)] bg-[var(--bg-deepest)] px-4 sm:px-6 lg:hidden">
        <Link
          href="/"
          className="text-[16px] font-semibold tracking-[-0.02em] text-[var(--text-primary)]"
        >
          BacaManhwa
        </Link>
        <div className="flex items-center gap-1">
          <Link
            href="/browse"
            aria-label="Search titles"
            className="flex h-11 w-11 items-center justify-center rounded-[8px] text-[var(--text-secondary)] transition-colors duration-150 ease-craft hover:bg-[var(--bg-raised)] hover:text-[var(--text-primary)]"
          >
            <Search className="h-[18px] w-[18px]" strokeWidth={1.5} />
          </Link>
          <Link
            href="/settings"
            aria-label="Settings"
            className="flex h-11 w-11 items-center justify-center rounded-[8px] text-[var(--text-secondary)] transition-colors duration-150 ease-craft hover:bg-[var(--bg-raised)] hover:text-[var(--text-primary)]"
          >
            <Settings className="h-[18px] w-[18px]" strokeWidth={1.5} />
          </Link>
          <button
            type="button"
            onClick={toggleTheme}
            aria-label={theme === "dark" ? "Switch to light mode" : "Switch to dark mode"}
            className="flex h-11 w-11 items-center justify-center rounded-[8px] text-[var(--text-secondary)] transition-colors duration-150 ease-craft hover:bg-[var(--bg-raised)] hover:text-[var(--text-primary)]"
          >
            {theme === "dark" ? (
              <Sun className="h-[18px] w-[18px]" strokeWidth={1.5} />
            ) : (
              <Moon className="h-[18px] w-[18px]" strokeWidth={1.5} />
            )}
          </button>
        </div>
      </header>

      {/* Main Content Area */}
      <main className="mx-auto w-full max-w-[1440px] px-4 pb-24 pt-5 sm:px-6 sm:pt-6 lg:pl-[280px] lg:pr-8 lg:pb-12 lg:pt-8">
        {children}
      </main>

      {/* Mobile Bottom Navigation (< 1024px) */}
      <nav
        aria-label="Mobile navigation"
        className="fixed inset-x-0 bottom-0 z-30 grid grid-cols-4 border-t border-[var(--border-hairline)] bg-[var(--bg-deepest)] pb-[env(safe-area-inset-bottom)] lg:hidden"
      >
        {MOBILE_NAV_ITEMS.map(({ href, label, icon: Icon }) => {
          const active = href === "/" ? pathname === "/" : pathname.startsWith(href);
          return (
            <Link
              key={href}
              href={href}
              className={`flex h-14 flex-col items-center justify-center gap-1 text-[12px] font-medium transition-colors duration-150 ease-craft ${
                active ? "text-[var(--text-primary)]" : "text-[var(--text-muted)]"
              }`}
            >
              <Icon className="h-[18px] w-[18px]" strokeWidth={1.5} />
              <span>{label}</span>
            </Link>
          );
        })}
        <button
          type="button"
          onClick={() => setSyncOpen(true)}
          className={`flex h-14 flex-col items-center justify-center gap-1 text-[12px] font-medium transition-colors duration-150 ease-craft ${
            account ? "text-[var(--text-primary)]" : "text-[var(--text-muted)]"
          }`}
        >
          <Cloud className="h-[18px] w-[18px]" strokeWidth={1.5} />
          <span>{account ? "Synced" : "Sync"}</span>
        </button>
      </nav>

      {/* Toast Notification */}
      {toastMessage && (
        <div
          role="status"
          className="fixed bottom-20 left-1/2 z-50 flex -translate-x-1/2 items-center gap-3 rounded-[10px] border border-[var(--border-strong)] bg-[var(--bg-raised)] px-4 py-2.5 text-[13px] text-[var(--text-primary)] lg:bottom-6"
        >
          <span>{toastMessage}</span>
          <button
            type="button"
            onClick={dismissToast}
            aria-label="Dismiss notification"
            className="text-[var(--text-muted)] hover:text-[var(--text-primary)]"
          >
            <X className="h-3.5 w-3.5" strokeWidth={1.5} />
          </button>
        </div>
      )}

      <SyncDialog open={syncOpen} onClose={() => setSyncOpen(false)} />
    </div>
  );
}

