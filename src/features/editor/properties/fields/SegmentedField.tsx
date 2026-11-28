"use client";

import type { LucideIcon } from "lucide-react";

import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group";

import { FieldRow } from "./FieldRow";

type Segment<V extends string> = { value: V; label: string; icon?: LucideIcon };

type SegmentedFieldProps<V extends string> = {
  id: string;
  label: string;
  value: V;
  options: readonly Segment<V>[];
  onChange: (value: V) => void;
};

/** A row of mutually exclusive buttons (e.g. text alignment). One is always pressed. */
export function SegmentedField<V extends string>({
  id,
  label,
  value,
  options,
  onChange,
}: SegmentedFieldProps<V>) {
  return (
    <FieldRow id={id} label={label}>
      <ToggleGroup
        id={id}
        aria-label={label}
        variant="outline"
        size="sm"
        spacing={0}
        className="w-full"
        value={[value]}
        onValueChange={(values) => {
          // Clicking the pressed button would leave nothing pressed; ignore that.
          const next = values[0] as V | undefined;
          if (next && next !== value) onChange(next);
        }}
      >
        {options.map(({ value: v, label: optionLabel, icon: Icon }) => (
          <ToggleGroupItem
            key={v}
            value={v}
            aria-label={optionLabel}
            title={optionLabel}
            className="flex-1"
          >
            {Icon ? <Icon aria-hidden="true" /> : optionLabel}
          </ToggleGroupItem>
        ))}
      </ToggleGroup>
    </FieldRow>
  );
}
