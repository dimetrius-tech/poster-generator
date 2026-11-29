# Poster Generator

Design ad posters on a free-form canvas and export them as print-ready vector PDFs.
Place and style a product image, title, description, labels, price and QR code, then download the result.
It runs entirely in your browser, with no sign-up.

**Live demo:** https://poster-generator-2wo9.netlify.app

![Picking a template, editing the headline and price, snapping the badge to the centre and downloading the PDF](docs/images/demo.gif)

## Features

![The editor: layers on the left, the poster in the middle, the selected headline's properties on the right](docs/images/editor.png)

- **Free-form canvas:** add text, images, prices, labels, QR codes and shapes; move, resize and
  rotate them with handles, the arrow keys or exact numbers.
- **Properties and layers:** fonts, colours, alignment and price formats (currency, old price
  struck through); a layers list to reorder, hide and lock elements.
- **Undo and redo** for every change, with keyboard shortcuts.
- **Starter templates**, and posters saved automatically in your browser, with a drafts list.
  A poster can also be saved as a file and opened elsewhere.
- **Page sizes:** A3, A4, A5 and US Letter, portrait or landscape.
- **Accessible:** every action works from the keyboard, and the app is tested with axe.

### Snapping and alignment guides

Elements snap to the page's centre and edges and to each other, with guides showing what they
line up with. Equal spacing between elements is marked too.

![Dragging the "Limited offer" badge: it snaps to the page's centre line, and a guide shows it lines up with the headline](docs/images/snapping.png)

### Print-ready PDF that matches the screen

The PDF is made in the browser, as vectors with the fonts embedded, so it stays sharp at any print
size. It matches the editor: an end-to-end test compares the two pixel by pixel.

![The same poster in the editor and in the exported PDF, side by side](docs/images/pdf-vs-canvas.png)

## Tech stack

| Area          | Choice                                           |
| ------------- | ------------------------------------------------ |
| Framework     | Next.js (App Router), React, TypeScript (strict) |
| Styling / UI  | Tailwind CSS, shadcn/ui                          |
| Canvas editor | Konva (`react-konva`)                            |
| State         | Zustand + zundo (undo/redo)                      |
| Validation    | Zod                                              |
| PDF export    | `@react-pdf/renderer` (client-side)              |
| Storage       | Browser only: localStorage + IndexedDB           |
| Tests         | Vitest (unit), Playwright (end-to-end)           |
| CI / hosting  | GitHub Actions, Netlify                          |

## Architecture

One JSON **poster document** is the single source of truth. It's drawn by two pure renderers:
Konva for the interactive editor and react-pdf for the exported PDF.

```mermaid
flowchart LR
  doc["Poster document<br/>(JSON, Zustand store)"]
  doc --> konva["Konva renderer<br/>interactive editor"]
  doc --> pdf["react-pdf renderer<br/>exported PDF"]
  doc <--> storage["Browser storage<br/>localStorage + IndexedDB"]
```

- **One unit: PDF points.** Every position and size is stored in points (1/72 inch). The editor
  only zooms for display, so the canvas maps 1:1 to the PDF.
- **Renderers hold no data of their own.** Each is a function of the document. Undo/redo
  ([zundo](https://github.com/charkour/zundo)) works on the document, so both renderers follow it.
- **Text looks the same in both.** One font registry feeds Konva and react-pdf. Text in the PDF is
  laid out like the browser does it (shifted by each font's metrics and shaped word by word), and
  a small patch to fontkit fixes kerning that was applied twice. The visual test guards all of it.
- **Validated at the edges.** Zod checks everything read from storage or from an imported file.
  The document has a version number, and older versions are migrated on load.
- **Browser only.** No backend or sign-up: posters live in localStorage and images in IndexedDB.
  Konva and react-pdf load only in the editor, so the start screen stays light.

The code follows the same split: `src/lib/document` (schema, factories, migrations),
`src/lib/store` (state and undo), `src/features/editor` (the canvas and panels) and
`src/features/pdf` (the PDF mapping).

## Getting started

Requirements: Node.js 22+ (see `.nvmrc`) and [pnpm](https://pnpm.io).

```bash
pnpm install
pnpm dev          # http://localhost:3000
```

## Scripts

| Command              | What it does                   |
| -------------------- | ------------------------------ |
| `pnpm dev`           | Start the dev server           |
| `pnpm build`         | Production build               |
| `pnpm start`         | Serve the production build     |
| `pnpm lint`          | ESLint                         |
| `pnpm format`        | Format all files with Prettier |
| `pnpm typecheck`     | TypeScript type check          |
| `pnpm test`          | Unit tests (Vitest)            |
| `pnpm test:watch`    | Unit tests in watch mode       |
| `pnpm test:e2e`      | End-to-end tests (Playwright)  |
| `pnpm test:smoke`    | Smoke test a deployed site     |
| `pnpm readme:images` | Redo the README's images       |

Before the first e2e run, install the browser once: `pnpm exec playwright install chromium`.

## Deployment

The site is hosted on [Netlify](https://www.netlify.com), which builds `main` on every merge and gives
each pull request a preview link. Build settings live in `netlify.toml`. To check a deployed site:

```bash
SMOKE_URL=https://poster-generator-2wo9.netlify.app pnpm test:smoke
```
