import type { TemplateId } from "@/features/templates/catalog";

import cafeSpecial from "./cafe-special.json";
import electronicsDeal from "./electronics-deal.json";
import fashionCollection from "./fashion-collection.json";

export type TemplateSource = {
  /** A poster document. Checked by parseDocument when used (and by a unit test). */
  document: unknown;
  /**
   * The template's images: the `assetId` used in the document → the PNG in /public.
   * They're copied into the asset store when a poster is created from the template.
   */
  assets: Record<string, string>;
};

export const TEMPLATE_SOURCES: Record<TemplateId, TemplateSource> = {
  "electronics-deal": {
    document: electronicsDeal,
    assets: { "template:headphones": "/templates/headphones.png" },
  },
  "cafe-special": {
    document: cafeSpecial,
    assets: { "template:coffee-cup": "/templates/coffee-cup.png" },
  },
  "fashion-collection": {
    document: fashionCollection,
    assets: { "template:coat": "/templates/coat.png" },
  },
};
