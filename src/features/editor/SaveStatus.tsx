"use client";

import { CloudAlertIcon, CloudCheckIcon, LoaderCircleIcon } from "lucide-react";

import { useUiStore } from "@/lib/store/uiStore";

/** "Saved" / "Saving…" / "Couldn't save" next to the poster name. */
export function SaveStatus() {
  const status = useUiStore((s) => s.saveStatus);
  if (status === "idle") return null;

  const {
    icon: Icon,
    text,
    className,
  } = {
    saving: { icon: LoaderCircleIcon, text: "Saving…", className: "text-muted-foreground" },
    saved: { icon: CloudCheckIcon, text: "Saved", className: "text-muted-foreground" },
    error: {
      icon: CloudAlertIcon,
      text: "Couldn't save. Your browser storage may be full or disabled.",
      className: "text-destructive",
    },
  }[status];

  return (
    <p role="status" className={`flex items-center gap-1.5 text-xs ${className}`}>
      <Icon
        aria-hidden="true"
        className={`size-3.5 ${status === "saving" ? "animate-spin" : ""}`}
      />
      {text}
    </p>
  );
}
