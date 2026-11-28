import { formatPrice } from "./formatPrice";

/** Currencies offered in the properties panel (ISO 4217). */
export const CURRENCIES = [
  { code: "EUR", label: "Euro (EUR)" },
  { code: "USD", label: "US dollar (USD)" },
  { code: "GBP", label: "British pound (GBP)" },
  { code: "PLN", label: "Polish złoty (PLN)" },
  { code: "UAH", label: "Ukrainian hryvnia (UAH)" },
  { code: "CHF", label: "Swiss franc (CHF)" },
] as const;

/**
 * Number formats, as locales. The panel labels each one with a live preview of the
 * current price (e.g. "€1,234.56" vs "1.234,56 €"), which is clearer than locale names.
 */
export const PRICE_LOCALES = [
  "en-IE",
  "en-US",
  "en-GB",
  "de-DE",
  "fr-FR",
  "pl-PL",
  "uk-UA",
  "de-CH",
] as const;

/**
 * Number-format options for a price, labelled with a live preview of it. Several
 * locales often format a currency identically (en-IE, en-US and en-GB all give
 * "€1,299.50"), so options with the same preview are merged into one. The locale the
 * price currently uses always stays in the list, also if it's not one of ours.
 */
export function priceFormatOptions(
  amount: number,
  currency: string,
  currentLocale: string,
): { value: string; label: string }[] {
  const locales: string[] = [...PRICE_LOCALES];
  if (!locales.includes(currentLocale)) locales.push(currentLocale);

  const byLabel = new Map<string, string>();
  for (const locale of locales) {
    const label = formatPrice(amount, currency, locale);
    // Prefer the current locale when several share a label, so the select shows it.
    if (!byLabel.has(label) || locale === currentLocale) byLabel.set(label, locale);
  }
  return [...byLabel].map(([label, value]) => ({ value, label }));
}
