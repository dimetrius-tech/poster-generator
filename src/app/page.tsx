import Link from "next/link";

import { buttonVariants } from "@/components/ui/button";

export default function Home() {
  return (
    <main className="flex flex-1 flex-col items-center justify-center gap-6 px-6 text-center">
      <h1 className="text-4xl font-semibold tracking-tight">Poster Generator</h1>
      <p className="max-w-md text-lg text-muted-foreground">
        Design ad posters on a free-form canvas and export them as print-ready PDFs.
      </p>
      <Link href="/editor" className={buttonVariants({ size: "lg" })}>
        Open editor
      </Link>
    </main>
  );
}
