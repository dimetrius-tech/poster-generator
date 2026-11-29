"use client";

import { DraftCard } from "./DraftCard";
import { ImportPosterButton } from "./ImportPosterButton";
import { useDrafts } from "./useDrafts";

/** "Your posters": the drafts saved in this browser. */
export function DraftsSection() {
  const drafts = useDrafts();

  return (
    <section aria-labelledby="drafts-heading" className="space-y-4">
      <div className="flex items-start justify-between gap-4">
        <div>
          <h2 id="drafts-heading" className="text-lg font-semibold">
            Your posters
          </h2>
          <p className="text-sm text-muted-foreground">Saved in this browser</p>
        </div>
        <ImportPosterButton />
      </div>
      {drafts === null ? (
        <div className="h-40 animate-pulse rounded-lg bg-muted" aria-hidden="true" />
      ) : drafts.length === 0 ? (
        <p className="rounded-lg border border-dashed p-6 text-center text-sm text-muted-foreground">
          No posters yet. Start with a blank page or a template above; your work is saved
          automatically in this browser.
        </p>
      ) : (
        <ul
          aria-label="Your posters"
          className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4"
        >
          {drafts.map((draft) => (
            <DraftCard key={draft.id} draft={draft} />
          ))}
        </ul>
      )}
    </section>
  );
}
