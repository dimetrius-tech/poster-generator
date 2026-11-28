const HEX = /^#(?:[0-9a-f]{3}|[0-9a-f]{6}|[0-9a-f]{8})$/i;

/** Normalizes user input like "f00", "#F00" or "#ff0000" to "#ff0000"; null if invalid. */
export function parseHexColor(input: string): string | null {
  const raw = input.trim();
  const value = (raw.startsWith("#") ? raw : `#${raw}`).toLowerCase();
  if (!HEX.test(value)) return null;
  if (value.length === 4) {
    const [, r, g, b] = value;
    return `#${r}${r}${g}${g}${b}${b}`;
  }
  return value;
}

/** The native colour picker only understands #rrggbb, so drop alpha and expand short forms. */
export function toPickerColor(color: string): string {
  return (parseHexColor(color) ?? "#000000").slice(0, 7);
}
