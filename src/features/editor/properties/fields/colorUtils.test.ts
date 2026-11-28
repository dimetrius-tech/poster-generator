import { describe, expect, it } from "vitest";

import { parseHexColor, toPickerColor } from "./colorUtils";

describe("parseHexColor", () => {
  it.each([
    ["#FF0000", "#ff0000"],
    ["ff0000", "#ff0000"],
    ["#f00", "#ff0000"],
    [" abc ", "#aabbcc"],
    ["#11223344", "#11223344"],
  ])("%j → %j", (input, expected) => {
    expect(parseHexColor(input)).toBe(expected);
  });

  it.each(["", "red", "#12", "#12345", "#gggggg"])("rejects %j", (input) => {
    expect(parseHexColor(input)).toBeNull();
  });
});

describe("toPickerColor", () => {
  it("gives the native picker a 6-digit color", () => {
    expect(toPickerColor("#abc")).toBe("#aabbcc");
    expect(toPickerColor("#11223344")).toBe("#112233");
    expect(toPickerColor("nonsense")).toBe("#000000");
  });
});
