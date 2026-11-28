# Poster Generator

Design ad posters on a free-form canvas and export them as print-ready vector PDFs.
Place and style a product image, title, description, labels, price and QR code, then download the result.
It runs entirely in your browser, with no sign-up.

**Live demo:** _coming soon_

<!-- TODO (Phase 6): screenshot / GIF of the editor -->

## Features

_Work in progress. See the roadmap in [`CLAUDE.md`](./CLAUDE.md)._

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
| Hosting / CI  | Vercel (preview deploy per PR), GitHub Actions   |

## Architecture

<!-- TODO (Phase 6): diagram and explanation -->

One JSON **poster document** is the single source of truth. It's drawn by two pure renderers:
Konva for the interactive editor and react-pdf for the exported PDF. All units are PDF points,
so what you see on screen maps 1:1 to the PDF.

## Getting started

Requirements: Node.js 22+ (see `.nvmrc`) and [pnpm](https://pnpm.io).

```bash
pnpm install
pnpm dev          # http://localhost:3000
```

## Scripts

| Command           | What it does                   |
| ----------------- | ------------------------------ |
| `pnpm dev`        | Start the dev server           |
| `pnpm build`      | Production build               |
| `pnpm start`      | Serve the production build     |
| `pnpm lint`       | ESLint                         |
| `pnpm format`     | Format all files with Prettier |
| `pnpm typecheck`  | TypeScript type check          |
| `pnpm test`       | Unit tests (Vitest)            |
| `pnpm test:watch` | Unit tests in watch mode       |
| `pnpm test:e2e`   | End-to-end tests (Playwright)  |

Before the first e2e run, install the browser once: `pnpm exec playwright install chromium`.
