"use client";

import { useRef, useState, type KeyboardEvent } from "react";

import { Input } from "@/components/ui/input";
import { beginGesture, endGesture } from "@/lib/store/history";

import { FieldRow } from "./FieldRow";
import { useFinishOnHide } from "./useFinishOnHide";

type NumberFieldProps = {
  id: string;
  label: string;
  value: number;
  onCommit: (value: number) => void;
  min?: number;
  max?: number;
  step?: number;
  /** Decimal places shown and stored. */
  precision?: number;
  unit?: string;
  disabled?: boolean;
};

const clamp = (n: number, min: number, max: number) => Math.min(max, Math.max(min, n));

/**
 * A number input that keeps a local draft while typing and commits on Enter or blur.
 * Invalid input reverts. ↑/↓ step by `step` (×10 with Shift) and commit immediately.
 */
export function NumberField({
  id,
  label,
  value,
  onCommit,
  min = -Infinity,
  max = Infinity,
  step = 1,
  precision = 2,
  unit,
  disabled,
}: NumberFieldProps) {
  const format = (n: number) => String(Number(n.toFixed(precision)));
  // A draft exists only while the field is focused. Otherwise the field shows the store
  // value, so outside changes (canvas drags, undo) appear without any syncing.
  const [draft, setDraft] = useState<string | null>(null);
  const shown = draft ?? format(value);
  // Escape blurs the field, and the blur handler runs before React applies setState,
  // so a ref (updated immediately) tells it to discard the draft.
  const cancelled = useRef(false);

  /** Commits `raw` if it's a valid number; returns the text the field should now show. */
  const commit = (raw: string): string => {
    // Untouched text is the *rounded* display of the value. Committing it would silently
    // round the value (e.g. 100.1234 → 100.12) and add an undo step just for focusing.
    if (raw === format(value)) return raw;
    const parsed = Number(raw.replace(",", "."));
    if (raw.trim() === "" || !Number.isFinite(parsed)) return format(value);
    const next = Number(clamp(parsed, min, max).toFixed(precision));
    if (next !== value) onCommit(next);
    return format(next);
  };

  /** Done editing (blur): commit the draft unless Escape cancelled it. */
  const finish = () => {
    if (draft !== null && !cancelled.current) commit(draft);
    cancelled.current = false;
    setDraft(null);
    endGesture();
  };
  const inputRef = useRef<HTMLInputElement>(null);
  useFinishOnHide(inputRef, finish);

  const onKeyDown = (e: KeyboardEvent<HTMLInputElement>) => {
    if (e.key === "Enter") {
      setDraft(commit(shown));
      e.currentTarget.select();
    } else if (e.key === "Escape") {
      cancelled.current = true;
      e.currentTarget.blur();
    } else if (e.key === "ArrowUp" || e.key === "ArrowDown") {
      e.preventDefault();
      const delta = (e.key === "ArrowUp" ? step : -step) * (e.shiftKey ? 10 : 1);
      // Step from the real value unless the user typed something: the display is
      // rounded, and stepping from it would also shift the value by the rounding.
      const typed = Number(shown.replace(",", "."));
      const base = shown === format(value) || !Number.isFinite(typed) ? value : typed;
      setDraft(commit(String(base + delta)));
    }
  };

  return (
    <FieldRow id={id} label={label}>
      <div className="relative">
        <Input
          ref={inputRef}
          id={id}
          inputMode="decimal"
          autoComplete="off"
          value={shown}
          disabled={disabled}
          className="h-7 pr-7 text-sm tabular-nums"
          onChange={(e) => setDraft(e.target.value)}
          onFocus={(e) => {
            setDraft(format(value));
            beginGesture("field");
            e.currentTarget.select();
          }}
          onBlur={finish}
          onKeyDown={onKeyDown}
        />
        {unit && (
          <span className="pointer-events-none absolute top-1/2 right-2 -translate-y-1/2 text-xs text-muted-foreground">
            {unit}
          </span>
        )}
      </div>
    </FieldRow>
  );
}
