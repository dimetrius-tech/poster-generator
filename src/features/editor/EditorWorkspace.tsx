"use client";

import { ArrowLeftIcon } from "lucide-react";
import Link from "next/link";
import { useRef, useState } from "react";

import { buttonVariants } from "@/components/ui/button";
import { DownloadPdfButton } from "@/features/pdf/DownloadPdfButton";
import { ExportProblemsPanel } from "@/features/pdf/ExportProblemsPanel";
import { fitZoom, zoomIn, zoomOut } from "@/lib/document/zoom";
import { useEditorStore } from "@/lib/store/editorStore";

import { Canvas, CANVAS_PADDING } from "./Canvas";
import { CanvasErrorBoundary } from "./CanvasErrorBoundary";
import { CanvasNotice } from "./CanvasNotice";
import { FileMenu } from "./FileMenu";
import { HistoryControls } from "./HistoryControls";
import { SaveStatus } from "./SaveStatus";
import { useAutosave } from "./useAutosave";
import { SnapToggle } from "./SnapToggle";
import { LayersPanel } from "./layers/LayersPanel";
import { PropertiesPanel } from "./properties/PropertiesPanel";
import { ToolRail } from "./ToolRail";
import { useEditorShortcuts } from "./useEditorShortcuts";
import { useElementSize } from "./useElementSize";
import { ZoomControls } from "./ZoomControls";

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

  return (
    <div className="flex h-dvh flex-col">
      <header className="flex h-12 shrink-0 items-center gap-2 border-b px-2">
        <Link
          href="/"
          className={buttonVariants({ variant: "ghost", size: "icon" })}
          aria-label="All posters"
        >
          <ArrowLeftIcon aria-hidden="true" />
        </Link>
        <h1 className="truncate text-sm font-medium">{name}</h1>
        <div className="ml-4">
          <HistoryControls />
        </div>
        <SaveStatus />
        <div className="ml-auto flex items-center gap-2">
          <FileMenu />
          <SnapToggle />
          <ZoomControls
            zoom={zoom}
            isFit={manualZoom === null}
            onZoomIn={() => setManualZoom(zoomIn(zoom))}
            onZoomOut={() => setManualZoom(zoomOut(zoom))}
            onFit={() => setManualZoom(null)}
          />
          <DownloadPdfButton />
        </div>
      </header>

      <div className="flex min-h-0 flex-1">
        <ToolRail />
        <LayersPanel />
        <main
          ref={viewportRef}
          className="relative min-w-0 flex-1 overflow-auto bg-muted"
          aria-label="Poster canvas"
        >
          {/* Messages over the canvas, stacked so they never cover each other. */}
          <div className="pointer-events-none absolute inset-x-0 top-3 z-10 flex flex-col items-center gap-2 px-3 *:pointer-events-auto">
            <CanvasNotice />
            <ExportProblemsPanel />
          </div>
          <CanvasErrorBoundary>
            {viewport && <Canvas viewport={viewport} zoom={zoom} />}
          </CanvasErrorBoundary>
        </main>
        <PropertiesPanel />
      </div>
    </div>
  );
}
