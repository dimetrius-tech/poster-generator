// @vitest-environment node
import path from "node:path";

import { renderToBuffer } from "@react-pdf/renderer";
import { beforeAll, describe, expect, it } from "vitest";

import { createDocument, createElement } from "@/lib/document/factories";
import type { PosterDocument } from "@/lib/document/schema";

import { registerPdfFonts } from "./fonts";
import { PosterPdf } from "./PosterPdf";

beforeAll(() => {
  registerPdfFonts((src) => path.join(process.cwd(), "public", src));
});

function posterWithEverything(): PosterDocument {
  const doc = createDocument("Smoke test");
  const add = (type: Parameters<typeof createElement>[0], patch: object = {}) =>
    doc.elements.push({ ...createElement(type, doc.page, doc.elements), ...patch } as never);
  add("text", { fontFamily: "Oswald", fontWeight: "bold", rotation: 30 });
  add("price", { strikethrough: true, fontFamily: "Playfair Display" });
  add("label");
  add("shape", { shape: "ellipse", strokeWidth: 4 });
  add("shape", { cornerRadius: 12, hidden: true });
  return doc;
}

const render = (doc: PosterDocument) =>
  renderToBuffer(<PosterPdf document={doc} />).then((b) => b.toString("latin1"));

describe("PosterPdf", () => {
  it("renders a one-page PDF at the poster's size, with the fonts embedded", async () => {
    const pdf = await render(posterWithEverything());
    expect(pdf.startsWith("%PDF-")).toBe(true);
    expect(pdf.match(/\/Type \/Page\b/g)).toHaveLength(1);
    expect(pdf).toMatch(/\/MediaBox \[0 0 595\.28\d* 841\.89\d*\]/);
    // TrueType fonts are embedded (as subsets), so the PDF prints the same everywhere.
    expect(pdf).toMatch(/\/FontFile2/);
    // The factory defaults make the price and label bold.
    for (const name of ["Oswald-Bold", "PlayfairDisplay-Bold", "Inter-Bold"]) {
      expect(pdf).toMatch(new RegExp(`/BaseFont /[A-Z]{6}\\+${name}`));
    }
    // The title is stored as its own object: "/Title 17 0 R" … "17 0 obj (Smoke test)".
    expect(pdf).toMatch(/\/Title \d+ 0 R/);
    expect(pdf).toContain("(Smoke test)");
  });

  it("uses landscape page sizes as they are", async () => {
    const doc = createDocument();
    doc.page = { ...doc.page, orientation: "landscape", width: 841.89, height: 595.28 };
    expect(await render(doc)).toMatch(/\/MediaBox \[0 0 841\.89\d* 595\.28\d*\]/);
  });
});
