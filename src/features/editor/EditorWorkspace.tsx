"use client";

import { ArrowLeftIcon } from "lucide-react";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";

import { buttonVariants } from "@/components/ui/button";
import { DownloadPdfButton } from "@/features/pdf/DownloadPdfButton";
import { ExportProblemsPanel } from "@/features/pdf/ExportProblemsPanel";
import { fitZoom, zoomIn, zoomOut } from "@/lib/document/zoom";
import { useEditorStore } from "@/lib/store/editorStore";

import { Canvas, CANVAS_PADDING } from "./Canvas";
import { CanvasErrorBoundary } from "./CanvasErrorBoundary";
import { CanvasNotice } from "./CanvasNotice";
import { CANVAS_REGION_ID } from "./deleteWithFocus";
import { EmptyCanvasHint } from "./EmptyCanvasHint";
import { FileMenu } from "./FileMenu";
import { HistoryControls } from "./HistoryControls";
import { SaveStatus } from "./SaveStatus";
import { useAutosave } from "./useAutosave";
import { SmallScreenNotice } from "./SmallScreenNotice";
import { SnapToggle } from "./SnapToggle";
import { LayersPanel } from "./layers/LayersPanel";
import { PropertiesPanel } from "./properties/PropertiesPanel";
import { ToolRail } from "./ToolRail";
import { useEditorShortcuts } from "./useEditorShortcuts";
import { useElementSize } from "./useElementSize";
import { ZoomControls } from "./ZoomControls";

const SKIP_LINK =
  "sr-only focus:not-sr-only focus:absolute focus:top-2 focus:left-2 focus:z-50 focus:rounded-md focus:bg-background focus:px-3 focus:py-2 focus:text-sm focus:font-medium focus:shadow-md focus:ring-2 focus:ring-ring";

/** Header, tool rail and canvas. Rendered once the fonts are ready. */
export function EditorWorkspace() {
  const name = useEditorStore((s) => s.document.name);
  const page = useEditorStore((s) => s.document.page);

  const viewportRef = useRef<HTMLDivElement>(null);
  const viewport = useElementSize(viewportRef);
  // `null` means "fit to screen", which follows window resizes.
  const [manualZoom, setManualZoom] = useState<number | null>(null);
  const zoom = manualZoom ?? (viewport ? fitZoom(viewport, page, CANVAS_PADDING) : 1);
  useEditorShortcuts();
  useAutosave();

  // Arriving from the start screen, the focused template card or link is gone, and the
  // browser would continue Tab from where it was, mid-page. Focusing the top for a
  // moment moves Tab's starting point there, so the first Tab reaches the skip links;
  // blurring right away leaves nothing focused (a focused, unnamed container can make
  // some screen readers read out the whole editor).
  const rootRef = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const root = rootRef.current;
    if (!root || document.activeElement !== document.body) return;
    root.focus({ preventScroll: true });
    root.blur();
  }, []);

  return (
    <div ref={rootRef} tabIndex={-1} className="flex h-dvh flex-col outline-none">
      {/* Skip links: invisible until focused. Each exists only where its panel is shown. */}
      <a href="#layers" className={`${SKIP_LINK} max-lg:hidden`}>
        Skip to layers
      </a>
      <a href="#properties" className={`${SKIP_LINK} max-md:hidden`}>
        Skip to properties
      </a>
      <SmallScreenNotice />
      <header className="flex h-12 shrink-0 items-center gap-2 border-b px-2">
        <Link
          href="/"
          className={buttonVariants({ variant: "ghost", size: "icon" })}
          aria-label="All posters"
        >
          <ArrowLeftIcon aria-hidden="true" />
        </Link>
        <h1 className="min-w-0 truncate text-sm font-medium">{name}</h1>
        <div className="ml-1 shrink-0 sm:ml-4">
          <HistoryControls />
        </div>
        {/* Narrow screens keep only what fits: undo/redo, File and Download PDF. */}
        <div className="hidden md:block">
          <SaveStatus />
        </div>
        <div className="ml-auto flex shrink-0 items-center gap-2">
          <FileMenu />
          <div className="hidden md:block">
            <SnapToggle />
          </div>
          <div className="hidden sm:block">
            <ZoomControls
              zoom={zoom}
              isFit={manualZoom === null}
              onZoomIn={() => setManualZoom(zoomIn(zoom))}
              onZoomOut={() => setManualZoom(zoomOut(zoom))}
              onFit={() => setManualZoom(null)}
            />
          </div>
          <DownloadPdfButton />
        </div>
      </header>

      <div className="flex min-h-0 flex-1">
        <ToolRail />
        <LayersPanel />
        <main
          ref={viewportRef}
          id={CANVAS_REGION_ID}
          tabIndex={-1}
          className="relative min-w-0 flex-1 overflow-auto bg-muted outline-none"
          aria-label="Poster canvas"
          aria-describedby="canvas-help"
        >
          <p id="canvas-help" className="sr-only">
            The poster is drawn as a picture. To select an element with the keyboard, use the layers
            list; the arrow keys then move it, and Delete removes it.
          </p>
          {/* Messages over the canvas, stacked so they never cover each other. */}
          <div className="pointer-events-none absolute inset-x-0 top-3 z-10 flex flex-col items-center gap-2 px-3 *:pointer-events-auto">
            <CanvasNotice />
            <ExportProblemsPanel />
          </div>
          <EmptyCanvasHint />
          <CanvasErrorBoundary>
            {viewport && <Canvas viewport={viewport} zoom={zoom} />}
          </CanvasErrorBoundary>
        </main>
        <PropertiesPanel />
      </div>
    </div>
  );
}
