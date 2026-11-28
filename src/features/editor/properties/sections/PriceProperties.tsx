"use client";

import { formatPrice } from "@/lib/document/formatPrice";
import { CURRENCIES, PRICE_LOCALES } from "@/lib/document/priceFormats";
import type { PriceElement } from "@/lib/document/schema";
import { useEditorStore } from "@/lib/store/editorStore";

import { NumberField } from "../fields/NumberField";
import { SelectField } from "../fields/SelectField";
import { PanelSection } from "../PanelSection";
import { PRIMARY_FIELD_ID } from "../primaryField";
import { TypographyFields } from "./TypographyFields";

const CURRENCY_OPTIONS = CURRENCIES.map(({ code, label }) => ({ value: code, label }));

export function PriceProperties({ element }: { element: PriceElement }) {
  const updateElement = useEditorStore((s) => s.updateElement);

  // Label each number format with a live preview of this price, e.g. "€1,234.50" vs "1.234,50 €".
  // A locale saved in an older poster stays selectable even if it's not in the list.
  const locales = PRICE_LOCALES.includes(element.locale as (typeof PRICE_LOCALES)[number])
    ? PRICE_LOCALES
    : [...PRICE_LOCALES, element.locale];
  const formatOptions = locales.map((locale) => ({
    value: locale,
    label: formatPrice(element.amount, element.currency, locale),
  }));
  const currencyOptions = CURRENCY_OPTIONS.some((o) => o.value === element.currency)
    ? CURRENCY_OPTIONS
    : [...CURRENCY_OPTIONS, { value: element.currency, label: element.currency }];

  return (
    <PanelSection title="Price">
      <NumberField
        id={PRIMARY_FIELD_ID}
        label="Amount"
        value={element.amount}
        min={0}
        max={1_000_000_000}
        step={1}
        precision={2}
        onCommit={(amount) => updateElement(element.id, { amount })}
      />
      <SelectField
        id="prop-currency"
        label="Currency"
        value={element.currency}
        options={currencyOptions}
        onChange={(currency) => updateElement(element.id, { currency })}
      />
      <SelectField
        id="prop-number-format"
        label="Format"
        value={element.locale}
        options={formatOptions}
        onChange={(locale) => updateElement(element.id, { locale })}
      />
      {/* The box hugs the number, so alignment and line height don't apply. */}
      <TypographyFields element={element} showAlign={false} showLineHeight={false} />
    </PanelSection>
  );
}
