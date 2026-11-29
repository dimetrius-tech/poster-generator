import { PlusIcon } from "lucide-react";
import Link from "next/link";

import { DraftsSection } from "@/features/drafts/DraftsSection";
import { Hero } from "@/features/landing/Hero";
import { HowItWorks } from "@/features/landing/HowItWorks";
import { TEMPLATES } from "@/features/templates/catalog";
import { TemplateCard } from "@/features/templates/TemplateCard";

/**
 * The home page: a short pitch, then the start screen (new poster, templates, drafts).
 * A Server Component (fast first load). Only the template cards and the drafts list
 * run in the browser, because drafts live in the browser's storage.
 */
export default function Home() {
  return (
    <main className="mx-auto w-full max-w-6xl flex-1 space-y-12 px-6 py-8 sm:py-12">
      <p className="text-sm font-semibold tracking-tight">Poster Generator</p>
      <Hero />
      <HowItWorks />

      <section id="start" aria-labelledby="new-heading" className="scroll-mt-6 space-y-4">
        <h2 id="new-heading" className="text-lg font-semibold">
          Start a new poster
        </h2>
        <ul className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4">
          <li className="flex flex-col gap-2">
            <Link
              href="/editor"
              className="flex aspect-[4/3] flex-col items-center justify-center gap-2 rounded-lg border-2 border-dashed text-sm font-medium transition-colors hover:border-primary hover:bg-muted focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none"
            >
              <PlusIcon aria-hidden="true" className="size-6" />
              Blank poster
            </Link>
            <p className="text-xs text-muted-foreground">An empty A4 page</p>
          </li>
          {TEMPLATES.map((template) => (
            <TemplateCard key={template.id} template={template} />
          ))}
        </ul>
      </section>

      <DraftsSection />
    </main>
  );
}
