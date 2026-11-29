"use client";

import type { LucideIcon } from "lucide-react";

import { Toggle } from "@/components/ui/toggle";

import { FieldRow } from "./FieldRow";

type ToggleFieldProps = {
  id: string;
  label: string;
  /** Text on the button itself, e.g. "Old price". */
  text: string;
  icon?: LucideIcon;
  pressed: boolean;
  onChange: (pressed: boolean) => void;
};

/** An on/off button (e.g. strikethrough). Screen readers announce it as pressed or not. */
export function ToggleField({ id, label, text, icon: Icon, pressed, onChange }: ToggleFieldProps) {
  return (
    <FieldRow id={id} label={label}>
      <Toggle
        id={id}
        variant="outline"
        size="sm"
        className="w-full justify-start"
        pressed={pressed}
        onPressedChange={onChange}
      >
        {Icon && <Icon aria-hidden="true" />}
        {text}
      </Toggle>
    </FieldRow>
  );
}
