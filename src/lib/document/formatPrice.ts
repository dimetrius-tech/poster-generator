const formatters = new Map<string, Intl.NumberFormat>();

/** Formats a price for display, e.g. (19.99, "EUR", "de-DE") → "19,99 €". */
export function formatPrice(amount: number, currency: string, locale: string): string {
  const key = `${locale}|${currency}`;
  let formatter = formatters.get(key);
  if (!formatter) {
    try {
      formatter = new Intl.NumberFormat(locale, { style: "currency", currency });
    } catch {
      // Invalid locale or currency code: fall back to a plain format instead of crashing the canvas.
      return `${amount.toFixed(2)} ${currency}`;
    }
    formatters.set(key, formatter);
  }
  return formatter.format(amount);
}
