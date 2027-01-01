import { test as base } from "@playwright/test";

/**
 * Blocks analytics and maps, and makes sure no test can ever submit anything to
 * the live business: on the "live" project every non-GET request that a spec has
 * not mocked with page.route() is aborted.
 */
export const test = base.extend({
  context: async ({ context }, use, testInfo) => {
    await context.route(/googletagmanager|doubleclick|googleadservices|google\.com|cloudflareinsights/, (r) => r.abort());
    if (testInfo.project.name === "live") {
      await context.route("**/*", (r) => (r.request().method() === "GET" ? r.fallback() : r.abort()));
    }
    await use(context);
  },
});

export { expect } from "@playwright/test";
