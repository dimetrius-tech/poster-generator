export function EditorSkeleton() {
  return (
    <div className="flex h-dvh flex-col" aria-busy="true" aria-label="Loading editor">
      <div className="h-12 border-b" />
      <div className="flex flex-1">
        <div className="w-14 border-r" />
        <div className="flex flex-1 items-center justify-center bg-muted">
          <div className="aspect-[1/1.414] h-3/4 animate-pulse rounded-sm bg-background shadow-sm" />
        </div>
      </div>
    </div>
  );
}
