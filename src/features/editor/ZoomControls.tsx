"use client";

import { ZoomInIcon, ZoomOutIcon } from "lucide-react";

import { Button } from "@/components/ui/button";
import { MAX_ZOOM, MIN_ZOOM } from "@/lib/document/zoom";

type ZoomControlsProps = {
  zoom: number;
  isFit: boolean;
  onZoomIn: () => void;
  onZoomOut: () => void;
  onFit: () => void;
};

export function ZoomControls({ zoom, isFit, onZoomIn, onZoomOut, onFit }: ZoomControlsProps) {
  return (
    <div className="flex items-center gap-1" role="group" aria-label="Zoom">
      <Button
        variant="ghost"
        size="icon"
        aria-label="Zoom out"
        onClick={onZoomOut}
        disabled={zoom <= MIN_ZOOM}
      >
        <ZoomOutIcon aria-hidden="true" />
      </Button>
      <Button
        variant="ghost"
        size="sm"
        className="w-16 tabular-nums"
        onClick={onFit}
        aria-label={isFit ? `Zoom ${Math.round(zoom * 100)}%, fitted to screen` : "Fit to screen"}
        title="Fit to screen"
      >
        {Math.round(zoom * 100)}%
      </Button>
      <Button
        variant="ghost"
        size="icon"
        aria-label="Zoom in"
        onClick={onZoomIn}
        disabled={zoom >= MAX_ZOOM}
      >
        <ZoomInIcon aria-hidden="true" />
      </Button>
    </div>
  );
}
