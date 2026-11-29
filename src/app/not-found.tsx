import type { Metadata } from "next";

import { buttonVariants } from "@/components/ui/button";

export const metadata: Metadata = { title: "Page not found" };

/**
 * Kept deliberately bare: Next.js ships the root not-found page's imports to the
 * browser on *every* page (it can be shown after any navigation). An icon and
 * next/link added ~10 KB of JavaScript to the start screen; a plain link costs
 * nothing, and a full page load is fine when leaving a 404.
 */
export default function NotFound() {
  return (
    <main className="flex flex-1 flex-col items-center justify-center gap-4 px-6 py-16 text-center">
      <h1 className="text-2xl font-semibold tracking-tight">Page not found</h1>
      <p className="max-w-sm text-muted-foreground">
        There&apos;s nothing at this address. Your posters are on the start screen.
      </p>
      {/* eslint-disable-next-line @next/next/no-html-link-for-pages -- see above */}
      <a href="/" className={buttonVariants()}>
        Go to the start screen
      </a>
    </main>
  );
}
