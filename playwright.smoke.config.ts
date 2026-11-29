import { defineConfig, devices } from "@playwright/test";

// Smoke test of a deployed site, through the UI only (production builds have no test
// hooks). Usage: SMOKE_URL=https://… pnpm test:smoke
const baseURL = process.env.SMOKE_URL;
if (!baseURL) throw new Error("Set SMOKE_URL to the deployed site, e.g. SMOKE_URL=https://…");

export default defineConfig({
  testDir: "./tests/smoke",
  reporter: "list",
  timeout: 60_000,
  use: { baseURL, trace: "retain-on-failure" },
  projects: [{ name: "chromium", use: { ...devices["Desktop Chrome"] } }],
});
