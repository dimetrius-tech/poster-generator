import { describe, expect, it } from "vitest";

import { formatEdited } from "./formatEdited";

const now = Date.UTC(2026, 10, 28, 12, 0, 0);
const ago = (seconds: number) => now - seconds * 1000;

describe("formatEdited", () => {
  it.each([
    [10, "Edited just now"],
    [5 * 60, "Edited 5 minutes ago"],
    [2 * 3600, "Edited 2 hours ago"],
    [26 * 3600, "Edited yesterday"],
    [3 * 24 * 3600, "Edited 3 days ago"],
    [14 * 24 * 3600, "Edited 2 weeks ago"],
    [400 * 24 * 3600, "Edited last year"],
  ])("%d s ago → %s", (seconds, expected) => {
    expect(formatEdited(ago(seconds), now)).toBe(expected);
  });
});
