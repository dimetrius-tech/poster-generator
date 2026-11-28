import { describe, expect, it } from "vitest";

import { formatPrice } from "./formatPrice";

// Intl inserts non-breaking spaces in some locales; normalize them for readable assertions.
const fmt = (...args: Parameters<typeof formatPrice>) =>
  formatPrice(...args).replace(/[\u00a0\u202f]/g, " ");

describe("formatPrice", () => {
  it("formats by currency and locale", () => {
    expect(fmt(19.99, "EUR", "en-IE")).toBe("€19.99");
    expect(fmt(19.99, "EUR", "de-DE")).toBe("19,99 €");
    expect(fmt(1299, "USD", "en-US")).toBe("$1,299.00");
  });

  it("falls back to a plain format for an invalid currency instead of throwing", () => {
    expect(fmt(5, "XYZ1", "en-US")).toBe("5.00 XYZ1");
  });
});
