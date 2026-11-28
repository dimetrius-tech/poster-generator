import { PlusIcon } from "lucide-react";
import Link from "next/link";

import { DraftsSection } from "@/features/drafts/DraftsSection";

/**
 * The start screen. A Server Component (fast first load); only the drafts list runs in
 * the browser, because drafts live in the browser's storage.
 */
export default function Home() {
  return (
    <main className="mx-auto w-full max-w-5xl flex-1 space-y-10 px-6 py-10">
      <header className="space-y-2">
        <h1 className="text-3xl font-semibold tracking-tight">Poster Generator</h1>
        <p className="max-w-xl text-muted-foreground">
          Design ad posters on a free-form canvas and export them as print-ready PDFs. No sign-up:
          everything stays in your browser.
        </p>
      </header>

      <section aria-labelledby="new-heading" className="space-y-4">
        <h2 id="new-heading" className="text-lg font-semibold">
          Start a new poster
        </h2>
        <ul className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4">
          <li>
            <Link
              href="/editor"
              className="flex aspect-[4/3] flex-col items-center justify-center gap-2 rounded-lg border-2 border-dashed text-sm font-medium transition-colors hover:border-primary hover:bg-muted focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none"
            >
              <PlusIcon aria-hidden="true" className="size-6" />
              Blank poster
            </Link>
          </li>
        </ul>
      </section>

      <DraftsSection />
    </main>
  );
}
