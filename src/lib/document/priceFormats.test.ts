import { describe, expect, it } from "vitest";

import { priceFormatOptions } from "./priceFormats";

const labels = (options: { label: string }[]) => options.map((o) => o.label.replace(/[  ]/g, " "));

describe("priceFormatOptions", () => {
  it("merges locales that format the price identically", () => {
    const options = priceFormatOptions(1299.5, "EUR", "en-IE");
    expect(new Set(labels(options)).size).toBe(options.length);
    expect(labels(options)).toContain("€1,299.50");
    expect(labels(options)).toContain("1.299,50 €");
  });

  it("keeps the current locale selectable when it shares a label", () => {
    // en-GB formats EUR like en-IE, which comes first in the list.
    const options = priceFormatOptions(5, "EUR", "en-GB");
    expect(options.map((o) => o.value)).toContain("en-GB");
    expect(options.map((o) => o.value)).not.toContain("en-IE");
  });

  it("keeps a locale from an older poster that isn't in the list", () => {
    const options = priceFormatOptions(5, "EUR", "nl-NL");
    expect(options.map((o) => o.value)).toContain("nl-NL");
  });
});
