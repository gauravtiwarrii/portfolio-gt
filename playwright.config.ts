import { defineConfig, devices } from "@playwright/test";

const PORT = Number(process.env.E2E_PORT ?? 3210);
const MOCK_PORT = PORT + 1;
const baseURL = `http://localhost:${PORT}`;

const desktop = { ...devices["Desktop Chrome"], viewport: { width: 1440, height: 900 } };

/** Runs against a production build, which it makes itself. A server that already runs on the port is used as it is. */
export default defineConfig({
  testDir: "tests/e2e",
  outputDir: "test-results",
  fullyParallel: true,
  workers: 4,
  retries: process.env.CI ? 1 : 0,
  timeout: 30_000,
  expect: { timeout: 7_000 },
  reporter: process.env.CI ? [["github"], ["html", { open: "never" }]] : [["list"]],
  use: { baseURL, actionTimeout: 8_000, trace: "retain-on-failure", reducedMotion: "reduce", locale: "en-GB" },
  projects: [
    { name: "desktop", use: desktop, testIgnore: /admin\.spec\.ts/ },
    { name: "phone", use: { ...devices["Pixel 7"] }, testMatch: /(navigation|accessibility|assistant|experience|voyage)\.spec\.ts/ },
    // This one publishes an article for a moment, so nothing else may be reading the blog.
    { name: "admin", use: desktop, testMatch: /admin\.spec\.ts/, dependencies: ["desktop", "phone"] },
  ],
  webServer: [
    { command: "node tests/mocks/services.mjs", port: MOCK_PORT, env: { PORT: String(MOCK_PORT) }, reuseExistingServer: true },
    {
      command: `npx next build && npx next start -p ${PORT}`,
      url: baseURL,
      timeout: 240_000,
      reuseExistingServer: true,
      // Test values only. They win over .env.local, so nothing real is used. The build needs them
      // as well, because a static page already knows whether its form can send.
      env: {
        RESEND_API_KEY: "re_test",
        RESEND_BASE_URL: `http://localhost:${MOCK_PORT}`,
        ADMIN_PASSWORD: "e2e-password",
        AI_API_KEY: "",
        GROQ_API_KEY: "",
      },
    },
  ],
});
