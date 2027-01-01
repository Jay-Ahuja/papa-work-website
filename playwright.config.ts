import { defineConfig } from "@playwright/test";

/**
 *   npm test                                every test of this app
 *   npx playwright test --project=live      the public-site specs against the original site, for reference
 * tests/servers.mjs builds the app and serves it with throwaway databases. To test a
 * copy that is already running, set CLONE_URL or ADMIN_URL; admin tests change its data.
 */
const adminUrl = process.env.ADMIN_URL ?? "http://127.0.0.1:4011";
const projects = process.argv.filter((arg) => arg.startsWith("--project="));
const needsServers =
  !process.env.CLONE_URL &&
  !process.env.ADMIN_URL &&
  !(projects.length > 0 && projects.every((arg) => /=(unit|live)$/.test(arg)));

export default defineConfig({
  timeout: 30_000,
  fullyParallel: true,
  workers: 4,
  reporter: "list",
  use: { viewport: { width: 1440, height: 900 } },
  projects: [
    { name: "unit", testDir: "./tests/unit" },
    { name: "clone", testDir: "./tests/e2e", use: { baseURL: process.env.CLONE_URL ?? "http://127.0.0.1:4010" } },
    { name: "live", testDir: "./tests/e2e", use: { baseURL: "https://nylumberbs.com" } },
    { name: "admin", testDir: "./tests/admin", testIgnore: /backups/, use: { baseURL: adminUrl } },
    // Restoring a backup replaces the whole catalogue, so it waits for the others.
    {
      name: "backups",
      testDir: "./tests/admin",
      testMatch: /backups/,
      dependencies: ["admin"],
      use: { baseURL: adminUrl },
    },
  ],
  webServer: needsServers
    ? {
        command: "node tests/servers.mjs",
        url: adminUrl,
        reuseExistingServer: true,
        timeout: 120_000,
        gracefulShutdown: { signal: "SIGTERM", timeout: 5_000 },
      }
    : undefined,
});
