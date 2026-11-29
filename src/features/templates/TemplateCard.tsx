"use client";

import { Loader2Icon } from "lucide-react";
import Image from "next/image";
import { useRouter } from "next/navigation";
import { useRef, useState } from "react";

import { useResetOnReturn } from "@/lib/useResetOnReturn";

import { templatePreviewUrl, type TemplateInfo } from "./catalog";

/** A start-screen card that creates a new poster from a template and opens it. */
export function TemplateCard({ template }: { template: TemplateInfo }) {
  const router = useRouter();
  const [status, setStatus] = useState<"idle" | "opening" | "error">("idle");
  const opening = status === "opening";
  // A ref, not the state: a fast double click runs twice before React re-renders.
  const busy = useRef(false);
  // The card stays "Opening…" when we navigate to the editor; coming back must not find
  // it still busy (it would ignore clicks).
  useResetOnReturn(() => {
    busy.current = false;
    setStatus("idle");
  });

  const open = async () => {
    if (busy.current) return;
    busy.current = true;
    setStatus("opening");
    try {
      // Loaded on demand, so the template documents aren't part of the start screen.
      const { createFromTemplate } = await import("./createFromTemplate");
      const id = await createFromTemplate(template.id);
      router.push(`/editor?draft=${encodeURIComponent(id)}`);
    } catch (error) {
      console.error(`Couldn't create a poster from "${template.id}"`, error);
      busy.current = false;
      setStatus("error");
    }
  };

  return (
    <li className="flex flex-col gap-2">
      <button
        type="button"
        onClick={open}
        aria-label={`Use the "${template.name}" template`}
        aria-describedby={`template-${template.id}-description`}
        aria-busy={opening}
        className="group relative flex aspect-[4/3] items-center justify-center overflow-hidden rounded-lg border bg-muted p-3 transition-colors outline-none hover:border-primary focus-visible:ring-2 focus-visible:ring-ring"
      >
        <span className="relative size-full">
          <Image
            src={templatePreviewUrl(template.id)}
            alt=""
            fill
            sizes="(min-width: 1024px) 240px, (min-width: 640px) 33vw, 50vw"
            className="object-contain drop-shadow-sm transition-transform group-hover:scale-[1.02]"
          />
        </span>
        {opening && (
          <span className="absolute inset-0 flex items-center justify-center gap-2 bg-background/70 text-sm font-medium">
            <Loader2Icon aria-hidden="true" className="size-4 animate-spin" />
            Opening…
          </span>
        )}
      </button>
      <div>
        <p className="text-sm font-medium">{template.name}</p>
        <p id={`template-${template.id}-description`} className="text-xs text-muted-foreground">
          {template.description}
        </p>
        {status === "error" && (
          <p role="alert" className="mt-1 text-xs text-destructive">
            Couldn&apos;t open this template. Please try again.
          </p>
        )}
      </div>
    </li>
  );
}
