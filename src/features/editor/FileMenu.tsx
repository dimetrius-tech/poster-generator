"use client";

import { ChevronDownIcon, FileDownIcon, FileUpIcon } from "lucide-react";

import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { usePosterFileImport } from "@/features/posterFile/usePosterFileImport";
import { useEditorStore } from "@/lib/store/editorStore";
import { useUiStore } from "@/lib/store/uiStore";

/** "File" menu: open a poster file as a new poster, or save this one as a file. */
export function FileMenu() {
  const setNotice = useUiStore((s) => s.setNotice);
  const { pick, importing, inputProps } = usePosterFileImport(setNotice);

  const saveAsFile = async () => {
    try {
      const { exportPosterFile } = await import("@/features/posterFile/exportPosterFile");
      await exportPosterFile(useEditorStore.getState().document);
    } catch (error) {
      console.error("Export failed", error);
      setNotice("Couldn't save the poster file. Please try again.");
    }
  };

  return (
    <>
      <input {...inputProps} />
      <DropdownMenu>
        <DropdownMenuTrigger render={<Button variant="ghost" size="sm" disabled={importing} />}>
          {importing ? "Opening…" : "File"}
          <ChevronDownIcon aria-hidden="true" />
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end" className="w-auto min-w-52">
          <DropdownMenuItem onClick={pick}>
            <FileUpIcon aria-hidden="true" />
            Open poster file…
          </DropdownMenuItem>
          <DropdownMenuItem onClick={saveAsFile}>
            <FileDownIcon aria-hidden="true" />
            Save as poster file
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>
    </>
  );
}
