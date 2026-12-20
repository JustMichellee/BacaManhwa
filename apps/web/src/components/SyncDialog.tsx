"use client";

import React, { useState } from "react";
import { X, Cloud, LogOut, Mail } from "lucide-react";
import { useGuestStore } from "@/lib/guest-store";

interface SyncDialogProps {
  open: boolean;
  onClose: () => void;
}

export function SyncDialog({ open, onClose }: SyncDialogProps) {
  const { account, bookmarks, history, signInAndSync, signOut } = useGuestStore();
  const [email, setEmail] = useState("");

  if (!open) return null;

  const bookmarkCount = Object.keys(bookmarks).length;
  const historyCount = Object.keys(history).length;

  function handleMagicLink(e: React.FormEvent) {
    e.preventDefault();
    const cleaned = email.trim();
    if (!cleaned || !cleaned.includes("@")) return;
    signInAndSync(cleaned, "magic_link");
    setEmail("");
    onClose();
  }

  function handleGoogle() {
    signInAndSync("reader@gmail.com", "google");
    onClose();
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-black/60 p-0 sm:items-center sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="sync-dialog-title"
    >
      <div className="w-full max-w-[420px] rounded-t-[16px] border border-[var(--border-strong)] bg-[var(--bg-surface)] p-6 sm:rounded-[16px]">
        <div className="flex items-center justify-between">
          <h2
            id="sync-dialog-title"
            className="text-[18px] font-medium text-[var(--text-primary)]"
          >
            Cross-device sync
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close dialog"
            className="flex h-8 w-8 items-center justify-center rounded-[8px] text-[var(--text-muted)] transition-colors duration-150 ease-craft hover:bg-[var(--bg-raised)] hover:text-[var(--text-primary)]"
          >
            <X className="h-4 w-4" strokeWidth={1.5} />
          </button>
        </div>

        {account ? (
          <div className="mt-5 flex flex-col gap-4">
            <div className="rounded-[10px] border border-[var(--border-hairline)] bg-[var(--bg-raised)] p-4">
              <div className="flex items-center gap-2 text-[14px] font-medium text-[var(--text-primary)]">
                <span className="h-2 w-2 rounded-full bg-[var(--status-healthy)]" />
                <span>{account.email}</span>
              </div>
              <p className="mt-1.5 font-mono text-[12px] text-[var(--text-muted)] tabular-nums">
                {bookmarkCount} bookmarks · {historyCount} reading records synced
              </p>
            </div>
            <button
              type="button"
              onClick={() => {
                signOut();
                onClose();
              }}
              className="flex h-11 w-full items-center justify-center gap-2 rounded-[8px] border border-[var(--border-strong)] bg-[var(--bg-raised)] text-[14px] font-medium text-[var(--text-primary)] transition-colors duration-150 ease-craft hover:bg-[var(--bg-page)]"
            >
              <LogOut className="h-4 w-4 text-[var(--text-secondary)]" strokeWidth={1.5} />
              <span>Sign out</span>
            </button>
          </div>
        ) : (
          <div className="mt-4 flex flex-col gap-4">
            <p className="text-[14px] leading-[20px] text-[var(--text-secondary)]">
              You can keep reading as a guest on this device. Sign in to merge and sync your{" "}
              <span className="font-mono text-[var(--text-primary)] tabular-nums">
                {bookmarkCount}
              </span>{" "}
              bookmarks and{" "}
              <span className="font-mono text-[var(--text-primary)] tabular-nums">
                {historyCount}
              </span>{" "}
              reading records across phone, tablet, and desktop.
            </p>

            <button
              type="button"
              onClick={handleGoogle}
              className="flex h-11 w-full items-center justify-center gap-2 rounded-[8px] bg-[var(--btn-primary-bg)] text-[14px] font-medium text-[var(--btn-primary-fg)] transition-opacity duration-150 ease-craft hover:opacity-90"
            >
              <Cloud className="h-4 w-4" strokeWidth={1.5} />
              <span>Continue with Google</span>
            </button>

            <div className="flex items-center gap-3">
              <div className="h-px flex-1 bg-[var(--border-hairline)]" />
              <span className="text-[12px] text-[var(--text-muted)]">or magic link</span>
              <div className="h-px flex-1 bg-[var(--border-hairline)]" />
            </div>

            <form onSubmit={handleMagicLink} className="flex flex-col gap-2.5">
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@example.com"
                className="h-11 w-full rounded-[8px] border border-[var(--border-strong)] bg-[var(--bg-raised)] px-3 text-[14px] text-[var(--text-primary)] placeholder:text-[var(--text-muted)]"
              />
              <button
                type="submit"
                className="flex h-11 w-full items-center justify-center gap-2 rounded-[8px] border border-[var(--border-strong)] bg-[var(--bg-raised)] text-[14px] font-medium text-[var(--text-primary)] transition-colors duration-150 ease-craft hover:bg-[var(--bg-page)]"
              >
                <Mail className="h-4 w-4 text-[var(--text-secondary)]" strokeWidth={1.5} />
                <span>Send sign-in link</span>
              </button>
            </form>
          </div>
        )}
      </div>
    </div>
  );
}

