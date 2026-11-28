"use client";

import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";

import { FieldRow } from "./FieldRow";
import { gestureHandlers } from "./gestureHandlers";

type TextFieldProps = {
  id: string;
  label: string;
  value: string;
  onChange: (value: string) => void;
  multiline?: boolean;
  placeholder?: string;
  /** Shown under the field, e.g. why a QR value can't be encoded. */
  hint?: string;
};

/**
 * A text field that updates the poster live as you type. Everything typed between
 * focus and blur is one undo step.
 */
export function TextField({
  id,
  label,
  value,
  onChange,
  multiline,
  placeholder,
  hint,
}: TextFieldProps) {
  const hintId = hint ? `${id}-hint` : undefined;
  const common = {
    id,
    value,
    placeholder,
    "aria-describedby": hintId,
    "aria-invalid": hint ? true : undefined,
    spellCheck: true,
    ...gestureHandlers,
  };

  return (
    <FieldRow id={id} label={label}>
      {multiline ? (
        <Textarea
          {...common}
          rows={3}
          className="min-h-16 text-sm"
          onChange={(e) => onChange(e.target.value)}
        />
      ) : (
        <Input {...common} className="h-7 text-sm" onChange={(e) => onChange(e.target.value)} />
      )}
      {hint && (
        <p id={hintId} className="mt-1 text-xs text-destructive">
          {hint}
        </p>
      )}
    </FieldRow>
  );
}
