"use client";

import { CopyIcon, PencilIcon } from "lucide-react";
import Link from "next/link";
import { useState } from "react";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { duplicateDraft, renameDraft, type DraftMeta } from "@/lib/storage/drafts";

import { DeleteDraftButton } from "./DeleteDraftButton";
import { formatEdited } from "./formatEdited";
import { notifyDraftsChanged } from "./useDrafts";
import { useThumbnail } from "./useThumbnail";

export function DraftCard({ draft }: { draft: DraftMeta }) {
  const thumbnail = useThumbnail(draft.id, draft.updatedAt);
  const [renaming, setRenaming] = useState(false);
  const href = `/editor?draft=${encodeURIComponent(draft.id)}`;

  const finishRename = (name: string | null) => {
    setRenaming(false);
    if (name !== null && name.trim() !== draft.name) {
      renameDraft(draft.id, name);
      notifyDraftsChanged();
    }
  };

  return (
    <li className="group flex flex-col overflow-hidden rounded-lg border bg-card">
      <Link
        href={href}
        aria-label={`Open "${draft.name}"`}
        className="flex aspect-[4/3] items-center justify-center bg-muted p-3 outline-none focus-visible:ring-2 focus-visible:ring-ring"
      >
        {thumbnail ? (
          // A local blob URL: next/image can't optimize it, so a plain img is right here.
          // eslint-disable-next-line @next/next/no-img-element
          <img src={thumbnail} alt="" className="max-h-full max-w-full shadow-sm" />
        ) : (
          <div className="aspect-[1/1.414] h-full rounded-sm bg-background shadow-sm" />
        )}
      </Link>
      <div className="flex items-center gap-1 p-2">
        <div className="min-w-0 flex-1">
          {renaming ? (
            <Input
              autoFocus
              aria-label="Poster name"
              defaultValue={draft.name}
              className="h-7 text-sm"
              onBlur={(e) => finishRename(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter") e.currentTarget.blur();
                if (e.key === "Escape") finishRename(null);
              }}
            />
          ) : (
            <p className="truncate text-sm font-medium">{draft.name}</p>
          )}
          <p className="text-xs text-muted-foreground">{formatEdited(draft.updatedAt)}</p>
        </div>
        <Button
          variant="ghost"
          size="icon-sm"
          aria-label={`Rename "${draft.name}"`}
          onClick={() => setRenaming(true)}
        >
          <PencilIcon aria-hidden="true" />
        </Button>
        <Button
          variant="ghost"
          size="icon-sm"
          aria-label={`Duplicate "${draft.name}"`}
          onClick={() => {
            duplicateDraft(draft.id);
            notifyDraftsChanged();
          }}
        >
          <CopyIcon aria-hidden="true" />
        </Button>
        <DeleteDraftButton id={draft.id} name={draft.name} />
      </div>
    </li>
  );
}
