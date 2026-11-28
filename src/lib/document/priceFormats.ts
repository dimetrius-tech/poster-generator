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
