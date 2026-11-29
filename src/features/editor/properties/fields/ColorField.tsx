"use client";

import { useRef, useState } from "react";

import { Input } from "@/components/ui/input";
import { beginGesture, endGesture } from "@/lib/store/history";

import { parseHexColor, toPickerColor } from "./colorUtils";
import { FieldRow } from "./FieldRow";
import { useFinishOnHide } from "./useFinishOnHide";

type ColorFieldProps = {
  id: string;
  label: string;
  value: string;
  onChange: (color: string) => void;
};

/**
 * The browser's native colour picker (no library needed) plus a hex text field.
 * The picker updates live while dragging; the whole pick is one undo step.
 */
export function ColorField({ id, label, value, onChange }: ColorFieldProps) {
  // A draft exists only while the hex field is focused (see NumberField).
  const [draft, setDraft] = useState<string | null>(null);
  const cancelled = useRef(false); // see NumberField: Escape must not commit on blur

  const commit = () => {
    if (draft === null) return;
    const parsed = parseHexColor(draft);
    if (parsed && parsed !== value) onChange(parsed);
    setDraft(parsed ?? value);
  };

  /** Done editing the hex field (blur): commit unless Escape cancelled it. */
  const finishHex = () => {
    if (!cancelled.current) commit();
    cancelled.current = false;
    setDraft(null);
  };
  const pickerRef = useRef<HTMLInputElement>(null);
  const hexRef = useRef<HTMLInputElement>(null);
  useFinishOnHide(pickerRef, endGesture);
  useFinishOnHide(hexRef, finishHex);

  return (
    <FieldRow id={id} label={label}>
      <div className="flex items-center gap-1.5">
        <input
          ref={pickerRef}
          type="color"
          aria-label={`${label} picker`}
          value={toPickerColor(value)}
          onChange={(e) => onChange(e.target.value)}
          onFocus={() => beginGesture("field")}
          onBlur={endGesture}
          className="size-7 shrink-0 cursor-pointer rounded-md border bg-transparent p-0.5"
        />
        <Input
          ref={hexRef}
          id={id}
          value={draft ?? value}
          spellCheck={false}
          autoComplete="off"
          className="h-7 font-mono text-xs uppercase"
          onChange={(e) => setDraft(e.target.value)}
          onFocus={() => setDraft(value)}
          onBlur={finishHex}
          onKeyDown={(e) => {
            if (e.key === "Enter") commit();
            if (e.key === "Escape") {
              cancelled.current = true;
              e.currentTarget.blur();
            }
          }}
        />
      </div>
    </FieldRow>
  );
}
