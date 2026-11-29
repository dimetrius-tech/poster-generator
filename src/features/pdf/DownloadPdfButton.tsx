"use client";

import { DownloadIcon, Loader2Icon } from "lucide-react";
import { useRef, useState } from "react";

import { Button } from "@/components/ui/button";
import { useEditorStore } from "@/lib/store/editorStore";
import { useUiStore } from "@/lib/store/uiStore";

// react-pdf is large, so the export code is loaded on demand. Starting the download
// on hover or focus makes the first click feel instant.
const loadExporter = () => import("./exportPdf");

/** The editor's main action: check the poster, then download it as a vector PDF. */
export function DownloadPdfButton() {
  const [busy, setBusy] = useState(false);
  // A ref, not the state: a fast double click runs twice before React re-renders.
  const running = useRef(false);

  const download = async () => {
    if (running.current) return;
    running.current = true;
    setBusy(true);
    const ui = useUiStore.getState();
    ui.setNotice(null);
    ui.setExportCheck(null);
    try {
      const { exportPdf } = await loadExporter();
      const result = await exportPdf(useEditorStore.getState().document);
      if (!result.ok) ui.setExportCheck({ missingAssets: [...result.missingAssets] });
    } catch (error) {
      console.error("PDF export failed", error);
      ui.setNotice("Couldn't create the PDF. Please try again.");
    } finally {
      running.current = false;
      setBusy(false);
    }
  };

  return (
    <Button
      size="sm"
      onClick={download}
      onPointerEnter={() => void loadExporter()}
      onFocus={() => void loadExporter()}
      disabled={busy}
      aria-busy={busy}
    >
      {busy ? (
        <Loader2Icon aria-hidden="true" className="animate-spin" />
      ) : (
        <DownloadIcon aria-hidden="true" />
      )}
      {busy ? "Preparing PDF…" : "Download PDF"}
    </Button>
  );
}
