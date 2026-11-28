import Link from "next/link";

import { buttonVariants } from "@/components/ui/button";

/** Shown when /editor?draft=<id> points at a draft this browser doesn't have. */
export function DraftNotFound({ message }: { message: string }) {
  return (
    <main className="flex h-dvh flex-col items-center justify-center gap-4 px-6 text-center">
      <h1 className="text-2xl font-semibold">Poster not found</h1>
      <p className="max-w-md text-muted-foreground">
        {message} Drafts are saved in the browser where they were made.
      </p>
      <div className="flex gap-2">
        <Link href="/" className={buttonVariants({ variant: "outline" })}>
          All posters
        </Link>
        {/* A full page load, not a client-side <Link>: see openSession. */}
        <a href="/editor" className={buttonVariants()}>
          New poster
        </a>
      </div>
    </main>
  );
}
