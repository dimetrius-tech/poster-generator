# Poster Generator

A web app for designing ad posters on a free-form canvas and exporting them as print-ready PDFs.
A user places and styles elements (product image, title, description, labels, price, QR code)
and downloads the poster as a vector PDF.

- **Origin:** built at a previous job for a sales team to customize ad posters quickly.
- **Now:** a rebuilt **portfolio project**. It should be easy for a recruiter to try:
  no sign-up, a fast first load, polished UI, and clean code and git history.
- **Owner context:** the owner is still learning modern web and AI-assisted development.
  Explain key decisions briefly in plain language (why a library or pattern was chosen,
  and what the trade-offs are). Don't over-explain basics unless asked.

## Tech stack

| Area              | Choice                                                                               |
| ----------------- | ------------------------------------------------------------------------------------ |
| Framework         | Next.js (App Router), React, TypeScript (`strict: true`)                             |
| Package manager   | pnpm                                                                                 |
| Styling / UI      | Tailwind CSS + shadcn/ui (components live in `src/components/ui`)                    |
| Canvas editor     | Konva via `react-konva` (Transformer for resize and rotate)                          |
| State             | Zustand + `zundo` (undo/redo); persist middleware for drafts                         |
| Schema validation | Zod (poster document schema, persisted and imported data)                            |
| PDF export        | `@react-pdf/renderer`, generated **client-side**                                     |
| QR codes          | `qrcode` (generated in the browser from a user-entered URL or text)                  |
| Storage (v1)      | Browser only: document JSON in localStorage, image blobs in IndexedDB (`idb-keyval`) |
| Tests             | Vitest (unit) + Playwright (end-to-end)                                              |
| Hosting / CI      | Netlify (`netlify.toml`; previews per PR); GitHub Actions (lint, typecheck, test)    |

No backend, database or auth in v1. Next.js route handlers will be used later only for AI features
(to keep API keys server-side).

## Core architecture: one document, two renderers

The **poster document** (plain JSON) is the single source of truth. It is drawn twice:

```
PosterDocument (JSON, Zustand store)
   ├── Konva renderer     → interactive editor on screen
   └── react-pdf renderer → exported PDF
```

Rules:

- **All units are PDF points** (1 pt = 1/72 inch). A4 = 595.28 × 841.89 pt. The editor only
  applies a zoom/scale factor for display; it never stores pixels. This keeps the PDF mapping 1:1.
- Every element has `id`, `type`, `x`, `y`, `width`, `height`, `rotation`, `zIndex`, `locked`,
  `hidden`, and type-specific props. Element types: `text`, `image`, `price`, `label`, `qr`, `shape`.
- The document has a `version` field. Changes to the schema need a migration in `src/lib/document/migrations.ts`.
- Renderers are **pure functions of the document**. Neither one holds its own copy of element data.
- Fonts are registered once in a shared font registry used by **both** Konva and react-pdf
  (`Font.register` with TTF files in `public/fonts`), so text looks the same in both.
- Rotation: Konva rotates around the node's (x, y) origin by default. The PDF mapping must use
  the same origin (set `transformOrigin` explicitly). This mapping must have unit tests.
- Images: react-pdf supports only PNG/JPEG. Convert other formats (WebP, HEIC…) on upload.
  Store image blobs in IndexedDB and reference them by `assetId` from the document. Never put
  large data URLs in localStorage (~5 MB limit).
- Konva and react-pdf are browser-only. Load the editor and the PDF export with
  `next/dynamic` and `ssr: false`, and keep them in `"use client"` components.
- Text in the PDF must match Konva. Three rules keep it so (see `src/features/pdf/layout.ts`):
  text is moved by `textOffsetY` (font metrics in `FONT_METRICS`), it's shaped word by word
  (`wordRuns`, as browsers do), and fontkit is patched to apply each kerning lookup once
  (`patches/fontkit@3.0.0.patch`, guarded by `fontkitPatch.test.ts`).
- `tests/e2e/pdfVisual.spec.ts` compares the exported PDF with the canvas pixel by pixel. Run
  `pnpm test:e2e` whenever text, fonts or any renderer changes. Adding a font means adding its
  metrics to `FONT_METRICS` (a unit test checks them against the TTF).

## Project structure (target)

```
src/
  app/                      # Routes: / (landing), /editor (the app)
  components/ui/            # shadcn/ui components (generated, editable)
  features/
    editor/                 # Canvas, Toolbar, PropertiesPanel, LayersPanel, shortcuts, snapping
    pdf/                    # react-pdf document + element mappers, export action
    templates/              # Starter template gallery
  lib/
    document/               # Types, Zod schema, element factories, migrations, page sizes
    store/                  # Zustand store (+ zundo), selectors
    storage/                # localStorage / IndexedDB helpers
    fonts/                  # Shared font registry
  templates/                # Starter templates as JSON documents
tests/
  e2e/                      # Playwright specs
```

Unit tests sit next to the code they test (`*.test.ts`).

## Commands

(Set these up as `package.json` scripts during Phase 0.)

```
pnpm dev            # start dev server
pnpm build          # production build
pnpm lint           # ESLint
pnpm typecheck      # tsc --noEmit
pnpm test           # Vitest unit tests
pnpm test:e2e       # Playwright end-to-end tests
SMOKE_URL=… pnpm test:smoke   # smoke test a deployed site (UI only)
pnpm templates:illustrations / templates:previews / landing:images / readme:media
                    # re-render generated images from the real app (see README → Scripts);
                    # run the matching one after UI or template changes
```

Before saying a task is done, run `pnpm lint && pnpm typecheck && pnpm test`. Also run
`pnpm test:e2e` when editor interactions or PDF export changed.

## Roadmap

**v1 (portfolio MVP)**

- [x] **Phase 0 – Setup:** scaffold Next.js, Tailwind, shadcn/ui, ESLint/Prettier, Vitest, Playwright,
      GitHub Actions CI, README skeleton. Hosted on Netlify (set up in Phase 6):
      https://poster-generator-2wo9.netlify.app
- [x] **Phase 1 – Document model & canvas:** schema + store, a page at a preset size, and adding, selecting,
      moving, resizing and rotating every element type (text, image, price, label, QR, shape).
      The image element is a placeholder until upload lands in Phase 4.
- [x] **Phase 2 – Editing UX:** properties panel (fonts, colors, alignment, price formatting, QR URL),
      undo/redo, layers panel (show/hide, lock, z-order), keyboard shortcuts
      (undo/redo, delete, duplicate, arrow-key nudge).
- [x] **Phase 3 – Layout tools:** snapping and alignment guides (page center/edges, other elements),
      page sizes A3/A4/A5/US Letter in portrait and landscape.
- [x] **Phase 4 – Templates & persistence:** image upload (PNG/JPEG, other formats converted; blobs in
      IndexedDB), 3–5 starter templates, autosaved drafts, a drafts list, JSON import/export of a poster.
- [x] **Phase 5 – PDF export:** react-pdf mapping for all element types, embedded fonts,
      export button with a loading state.
- [x] **Phase 6 – Polish:**
  - [x] Landing page (#19)
  - [x] Empty states (#20)
  - [x] Accessibility (#21)
  - [x] A "desktop recommended" notice on small screens (#20)
  - [x] README with screenshots/GIF and an architecture section (#22)

**Later (not in v1, keep the architecture ready for them)**

- AI copywriting: generate or improve the title, description and labels from keywords (Claude API via a route handler).
- Background removal for product photos.
- AI suggestions for layout and color scheme based on the product image or category.
- Optional: accounts + database for cloud-saved posters.

Update the checkboxes as phases are completed.

## How we work

1. **Plan first.** For any non-trivial feature, propose a short plan in plan mode (files to touch,
   approach, open questions) and wait for approval before writing code.
2. **Small steps.** Build in small, reviewable increments, and keep the app working after each one.
3. **Verify.** Run lint, typecheck and tests before reporting done. Say plainly if something fails or was skipped.
4. **Git:** one feature branch + PR per feature (`feat/layers-panel`, `fix/pdf-rotation`).
   Use Conventional Commits (`feat:`, `fix:`, `refactor:`, `test:`, `docs:`, `chore:`).
   Never commit directly to `main`. Never commit secrets (`.env*` stays git-ignored).
5. **Explain key decisions** briefly, especially new libraries, patterns or trade-offs.
6. **Ask, don't guess,** when a product or design decision is unclear.

## Code conventions

- TypeScript strict. No `any`; use `unknown` + Zod parsing at boundaries (localStorage, file import).
- Function components and named exports. One component per file, files in `PascalCase.tsx`,
  utilities in `camelCase.ts`.
- Server Components by default. Use `"use client"` only where needed (editor, export, interactive UI).
- Keep business logic (document math, snapping, PDF mapping) in plain TS functions outside
  components, so it's unit-testable.
- Use Tailwind utility classes. No inline style objects except for Konva/react-pdf props.
- Don't add new dependencies without mentioning why in the plan.
