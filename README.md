# Poster Generator

Design ad posters in your browser and download them as print-ready **vector PDFs**. Place a
product photo, headline, labels, price and QR code on a free-form canvas, or start from a
template. No sign-up: everything stays in your browser.

**Live demo:** https://poster-generator-2wo9.netlify.app

![Demo: open a template, edit the headline and price, snap the badge to the centre, download the PDF](docs/media/demo.gif)

## Features

- **Free-form canvas:** move, resize and rotate text, images, prices, labels, QR codes and shapes;
  snapping and equal-spacing guides; undo/redo; keyboard shortcuts; layers with hide and lock.
- **Templates and drafts:** three starter templates, autosave in the browser, a list of your
  posters (rename, duplicate, delete), and import/export as a single `.poster.json` file.
- **Print-ready PDF:** vector text with the fonts embedded, vector QR codes, A3/A4/A5/US Letter in
  portrait or landscape. The export is blocked until the poster is complete (e.g. an empty image
  box), with a list of what to fix.
- **Images:** PNG and JPEG are supported directly, WebP/GIF/AVIF are converted in the browser,
  large photos are scaled down, and phone-photo rotation is baked in (PDF viewers ignore it).
- **Accessible:** checked with axe (WCAG 2.1 AA) on every view, usable with the keyboard alone,
  respects "reduce motion".

| Start screen                                 | Editor                           | Exported PDF               |
| -------------------------------------------- | -------------------------------- | -------------------------- |
| ![Start screen](docs/media/start-screen.png) | ![Editor](docs/media/editor.png) | ![PDF](docs/media/pdf.png) |

Elements snap to the page's centre and edges and to each other, with guides showing what they line
up with:

![Dragging the "Limited offer" badge: it snaps to the page's centre line, and a guide shows it lines up with the headline](docs/media/snapping.png)

## Architecture

One JSON **poster document** is the single source of truth. Two pure renderers draw it: Konva
for the interactive editor, and react-pdf for the exported PDF. All lengths are PDF points
(1 pt = 1/72 inch), so what you see on screen maps 1:1 to the PDF.

```mermaid
flowchart LR
  UI["Editor UI<br/>(React, shadcn/ui)"] -- actions --> Store["Zustand store<br/>+ zundo undo/redo"]
  Store --> Doc["Poster document<br/>(JSON, Zod schema, versioned)"]
  Doc --> Konva["Konva renderer<br/>interactive canvas"]
  Doc --> PDF["react-pdf renderer<br/>vector PDF, in the browser"]
  Doc <--> Drafts[("localStorage<br/>drafts")]
  Images[("IndexedDB<br/>image blobs")] --> Konva
  Images --> PDF
```

- **No backend.** Drafts live in `localStorage` (one key per poster, validated with Zod on the way
  back in), image blobs in IndexedDB, referenced from the document by id. The PDF is generated in
  the browser; react-pdf is downloaded only when needed (when the pointer reaches the Download PDF
  button).
- **Versioned document.** Every stored or imported poster goes through `parseDocument`, which
  migrates old versions (`src/lib/document/migrations.ts`) before validating, so a schema change
  never breaks saved work.
- **Shared rules, not shared drawing code.** Both renderers use the same pure functions for the
  tricky parts: how an image fits its box (contain/cover), the QR module grid, price formatting,
  and the font registry with the same TTF files.

```
src/
  app/            routes: / (start screen), /editor, 404, error page, metadata
  features/
    editor/       canvas, toolbar, layers, properties, shortcuts, snapping
    pdf/          react-pdf document, element mappers, export checks
    drafts/       the "Your posters" list
    templates/    template gallery and "create from template"
    posterFile/   .poster.json import and export
  lib/
    document/     schema, migrations, factories, layout maths (pure, unit-tested)
    store/        Zustand store + undo history
    storage/      localStorage / IndexedDB helpers
    fonts/        shared font registry and metrics
  templates/      starter templates (JSON) and their SVG illustrations
```

## How the PDF matches the canvas

![The same poster in the editor and in the exported PDF, side by side](docs/media/pdf-vs-canvas.png)

Konva draws with the browser's text engine; react-pdf lays text out itself with fontkit. Out of
the box, the PDF differed from the canvas in several ways. Each was measured and fixed:

- **Text height.** Konva centres the font's ascent + descent in each line; react-pdf puts the
  baseline at the ascent. The PDF shifts text by `(lineHeight − ascent − descent) / 2`, using
  each font's metrics (checked against the TTF files by a unit test). Measured afterwards: within
  0.5 pt for every font at line heights 1.0–1.6.
- **Kerning across spaces.** Browsers shape text word by word, so they never kern a letter
  against a space. The PDF gives react-pdf one text run per word and space, so lines are exactly
  as wide as on screen and wrap at the same words.
- **Double kerning.** fontkit applied a kerning lookup as often as a font lists it, and Inter lists
  its lookups twice, so pairs like "9." were kerned double. A one-line patch
  (`patches/fontkit@3.0.0.patch`) applies each lookup once, as HarfBuzz does, and a unit test
  fails if the patch is lost.
- **Rotated, cropped images.** react-pdf clips a box before rotating it, so the clip for "cover"
  images sits in a box inside the rotated one.

A **visual test** (`tests/e2e/pdfVisual.spec.ts`) keeps it that way. It exports each template and a
stress-test poster, renders the PDF with pdf.js, and compares it with the canvas pixel by pixel,
ignoring anti-aliasing. Matching posters differ by 0–0.08 % of pixels; undoing any one of the
fixes above makes it fail (0.5–10.9 %).

## Testing

| Kind             | What                                                                                    |
| ---------------- | --------------------------------------------------------------------------------------- |
| Unit (Vitest)    | Document maths, migrations, storage, PDF layout and rendering, font metrics: 280+ tests |
| E2E (Playwright) | Editing, snapping, undo, drafts, templates, import/export, PDF export: 100+ tests       |
| Visual           | The exported PDF compared with the canvas, pixel by pixel                               |
| Accessibility    | axe on every view, a keyboard-only walkthrough, focus handling, reduced motion          |
| Smoke            | `pnpm test:smoke` checks a deployed site through the UI                                 |

Key tests are mutation-checked: the fix they guard is undone on purpose to confirm the test
fails. CI runs lint, types, unit and e2e tests on every pull request, and treats a test that only
passes on retry as a failure.

## Decisions and trade-offs

- **Browser-only storage (v1).** Nothing to sign up for, nothing to host, and no personal data on
  a server. The cost: posters live in one browser. The `.poster.json` export moves them between
  browsers, and the architecture leaves room for accounts later.
- **Client-side PDF.** No server to run or pay for, and the PDF is drawn from the same document
  as the canvas. The cost: react-pdf is a large download (~1.3 MB), so it's loaded only when
  needed.
- **Points everywhere.** The editor only applies a zoom factor for display. No unit conversions,
  so the PDF mapping is 1:1.
- **Smaller screens.** The editor hides panels on tablets and phones, so the poster stays
  visible and exportable, but full editing needs a laptop or desktop.

## Tech stack

| Area          | Choice                                           |
| ------------- | ------------------------------------------------ |
| Framework     | Next.js (App Router), React, TypeScript (strict) |
| Styling / UI  | Tailwind CSS, shadcn/ui (Base UI)                |
| Canvas editor | Konva (`react-konva`)                            |
| State         | Zustand + zundo (undo/redo)                      |
| Validation    | Zod                                              |
| PDF export    | `@react-pdf/renderer` (client-side)              |
| Storage       | Browser only: localStorage + IndexedDB           |
| Tests         | Vitest, Playwright, axe, pdf.js                  |
| CI / hosting  | GitHub Actions, Netlify                          |

## Getting started

Requirements: Node.js 22+ (see `.nvmrc`) and [pnpm](https://pnpm.io).

```bash
pnpm install
pnpm dev          # http://localhost:3000
```

Before the first e2e run, install the browser once: `pnpm exec playwright install chromium`.

## Scripts

| Command                        | What it does                                               |
| ------------------------------ | ---------------------------------------------------------- |
| `pnpm dev`                     | Start the dev server                                       |
| `pnpm build` / `pnpm start`    | Production build / serve it                                |
| `pnpm lint`                    | ESLint                                                     |
| `pnpm format`                  | Format all files with Prettier                             |
| `pnpm typecheck`               | TypeScript type check                                      |
| `pnpm test`                    | Unit tests (Vitest); `pnpm test:watch` in watch mode       |
| `pnpm test:e2e`                | End-to-end, visual and accessibility tests (Playwright)    |
| `pnpm test:smoke`              | Smoke test a deployed site (set `SMOKE_URL`)               |
| `pnpm templates:illustrations` | Render the template illustrations (SVG → PNG)              |
| `pnpm templates:previews`      | Render the template gallery previews (needs the e2e build) |
| `pnpm landing:images`          | Render the landing screenshot, link preview and touch icon |
| `pnpm readme:media`            | Record this README's GIF and screenshots                   |

The image scripts use the real app: start a build on port 3100 first (`pnpm build && pnpm start
--port 3100`; for `templates:previews`, build with `NEXT_PUBLIC_E2E=1`).

## Deployment

The site is hosted on [Netlify](https://www.netlify.com), which builds `main` on every merge and gives
each pull request a preview link. Build settings live in `netlify.toml`, security headers in
`next.config.ts`. To check a deployed site:

```bash
SMOKE_URL=https://poster-generator-2wo9.netlify.app pnpm test:smoke
```

## Roadmap

- **AI copywriting:** generate or improve the headline, description and labels from a few
  keywords (Claude API, through a server route that keeps the API key private).
- **Background removal** for product photos.
- **Layout and colour suggestions** based on the product image or category.
- Optional accounts and cloud-saved posters.

## License

[MIT](./LICENSE). The bundled fonts (Inter, Oswald, Playfair Display) are under the SIL Open
Font License; see `public/fonts/*-OFL.txt`.
