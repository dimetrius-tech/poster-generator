"use client"; // Error boundaries must be Client Components.

import { useEffect } from "react";

import { buttonVariants } from "@/components/ui/button";

/**
 * Shown when a page throws while rendering. Kept bare for the same reason as
 * not-found.tsx: Next.js loads it (and its imports) on every page.
 * The poster itself is safe: drafts are saved in the browser as you edit.
 */
export default function Error({ error, retry }: { error: unknown; retry: () => void }) {
  useEffect(() => {
    console.error(error);
  }, [error]);

  return (
    <main className="flex flex-1 flex-col items-center justify-center gap-4 px-6 py-16 text-center">
      <h1 className="text-2xl font-semibold tracking-tight">Something went wrong</h1>
      <p className="max-w-sm text-muted-foreground">
        This page ran into a problem. Your posters are saved in this browser, so nothing is lost.
      </p>
      <div className="flex flex-wrap justify-center gap-3">
        <button type="button" onClick={retry} className={buttonVariants()}>
          Try again
        </button>
        {/* A full page load on purpose: it starts the app afresh. */}
        {/* eslint-disable-next-line @next/next/no-html-link-for-pages */}
        <a href="/" className={buttonVariants({ variant: "outline" })}>
          Back to your posters
        </a>
      </div>
    </main>
  );
}
