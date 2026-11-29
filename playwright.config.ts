import { defineConfig, devices } from "@playwright/test";

const PORT = 3100;
const isCI = !!process.env.CI;

export default defineConfig({
  testDir: "./tests/e2e",
  fullyParallel: true,
  forbidOnly: isCI,
  retries: isCI ? 2 : 0,
  // Retries keep CI from failing on a one-off hiccup, but a test that only passes on a
  // retry is still reported as a failure: flaky tests must be fixed, not hidden.
  failOnFlakyTests: isCI,
  reporter: isCI ? [["github"], ["html", { open: "never" }]] : "list",
  use: {
    baseURL: `http://localhost:${PORT}`,
    trace: "on-first-retry",
    launchOptions: {
      // Linux Chrome without a fontconfig setup (as on CI) uses full hinting, which snaps
      // each glyph to whole pixels; text then drifts along a line and the PDF-vs-canvas
      // test sees it. Without hinting, glyphs are placed precisely, as on macOS, Windows
      // and typical Linux desktops. No effect on macOS.
      args: ["--font-render-hinting=none"],
    },
  },
  projects: [{ name: "chromium", use: { ...devices["Desktop Chrome"] } }],
  // Test the production build, which is what users get.
  webServer: {
    command: `pnpm build && pnpm start --port ${PORT}`,
    url: `http://localhost:${PORT}`,
    reuseExistingServer: !isCI,
    // Exposes window.__editor for tests (see src/features/editor/testHooks.ts).
    env: { NEXT_PUBLIC_E2E: "1" },
    timeout: 180_000,
  },
});
