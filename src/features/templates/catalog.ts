/**
 * The starter templates shown on the start screen. Only names and preview images live
 * here, so the start screen stays small; the documents themselves (src/templates) are
 * loaded when someone picks a template.
 */
export const TEMPLATES = [
  {
    id: "electronics-deal",
    name: "Electronics deal",
    description: "Bold sale price with the old price struck through",
  },
  {
    id: "cafe-special",
    name: "Café drink special",
    description: "Warm drink of the week with a menu QR code",
  },
  {
    id: "fashion-collection",
    name: "Fashion new collection",
    description: "Minimal landscape layout for a new arrival",
  },
] as const;

export type TemplateId = (typeof TEMPLATES)[number]["id"];
export type TemplateInfo = (typeof TEMPLATES)[number];

/** Preview image of a template (rendered by `pnpm templates:previews`). */
export const templatePreviewUrl = (id: TemplateId) => `/templates/previews/${id}.png`;
