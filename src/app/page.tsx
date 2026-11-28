export default function Home() {
  return (
    <main className="flex flex-1 flex-col items-center justify-center gap-4 px-6 text-center">
      <h1 className="text-4xl font-semibold tracking-tight">Poster Generator</h1>
      <p className="max-w-md text-lg text-zinc-600 dark:text-zinc-400">
        Design ad posters on a free-form canvas and export them as print-ready PDFs.
      </p>
      <p className="text-sm text-zinc-500">The editor is coming soon.</p>
    </main>
  );
}
