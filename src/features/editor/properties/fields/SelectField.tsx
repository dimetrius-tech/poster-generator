"use client";

import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

import { FieldRow } from "./FieldRow";

type Option<V extends string> = { value: V; label: string };

type SelectFieldProps<V extends string> = {
  id: string;
  label: string;
  value: V;
  options: readonly Option<V>[];
  onChange: (value: V) => void;
  /** Optional per-option style, e.g. to preview a font. */
  optionStyle?: (value: V) => React.CSSProperties | undefined;
};

export function SelectField<V extends string>({
  id,
  label,
  value,
  options,
  onChange,
  optionStyle,
}: SelectFieldProps<V>) {
  return (
    <FieldRow id={id} label={label}>
      <Select
        items={options}
        value={value}
        onValueChange={(next) => {
          if (typeof next === "string" && next !== value) onChange(next as V);
        }}
      >
        <SelectTrigger id={id} size="sm" className="w-full">
          <SelectValue />
        </SelectTrigger>
        <SelectContent>
          {options.map((option) => (
            <SelectItem key={option.value} value={option.value} style={optionStyle?.(option.value)}>
              {option.label}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
    </FieldRow>
  );
}
