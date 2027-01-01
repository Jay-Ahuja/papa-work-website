import { readFile } from "node:fs/promises";
import { addProduct, expect, shopCard, test, unique } from "./fixtures";

test.describe.configure({ mode: "serial" });

test("a backup brings products and categories back, and can itself be undone", async ({ page }) => {
  const kept = unique("KEPT");
  await addProduct(page, { name: `Kept ${kept}`, sku: kept, price: "10" });
  const editUrl = page.url();

  await page.goto("/admin/backups");
  await page.getByRole("button", { name: "Back up now" }).click();
  await expect(page.getByText("Made by hand")).toHaveCount(1);

  const added = unique("LATER");
  await addProduct(page, { name: `Later ${added}`, sku: added });
  await page.goto(editUrl);
  await page.getByLabel("Price (USD)").fill("99");
  await page.getByRole("button", { name: "Save changes" }).click();
  await expect(page.getByText("Changes saved.")).toBeVisible();

  await page.goto("/admin/backups");
  await page.getByRole("button", { name: "Restore" }).click();
  await page.getByRole("button", { name: "Restore backup" }).click();
  await expect(page.getByText("Made just before a restore")).toHaveCount(1);
  await page.goto(`/shop?search=${kept}`);
  await expect(shopCard(page, kept)).toContainText("$10.00");
  await page.goto(`/shop?search=${added}`);
  await expect(page.getByText("NO PRODUCTS FOUND")).toBeVisible();

  // New products must not collide with restored ones.
  const fresh = unique("FRESH");
  await addProduct(page, { name: `Fresh ${fresh}`, sku: fresh });

  await page.goto("/admin/backups");
  await page
    .getByRole("row", { name: /just before a restore/ })
    .getByRole("button", { name: "Restore" })
    .click();
  await page.getByRole("button", { name: "Restore backup" }).click();
  await expect(page.getByText("Made just before a restore")).toHaveCount(2);
  await page.goto(`/shop?search=${added}`);
  await expect(shopCard(page, added)).toBeVisible();
});

test("a backup can be downloaded and holds no customer details", async ({ page, request }) => {
  const quote = { name: "Secret Customer", email: "secret@example.com", items: [{ sku: "TONBAGSAND", qty: 1 }] };
  expect((await request.post("/api/quote", { data: quote })).status()).toBe(200);
  await page.goto("/admin/backups");
  await page.getByRole("button", { name: "Back up now" }).click();
  await expect(page.getByText("Made by hand")).toHaveCount(2);
  const started = page.waitForEvent("download");
  await page.getByRole("link", { name: "Download" }).first().click();
  const text = await readFile(await (await started).path(), "utf8");
  expect(JSON.parse(text).tables.products.length).toBeGreaterThanOrEqual(1987);
  expect(text).not.toContain("Secret Customer");
});

test("the nightly backup needs its secret", async ({ page, request }) => {
  const url = "/api/cron/backup";
  expect((await request.get(url)).status()).toBe(401);
  expect((await request.get(url, { headers: { authorization: "Bearer wrong" } })).status()).toBe(401);
  await page.goto("/admin/backups");
  await expect(page.getByText("Daily backup")).toHaveCount(0);
  expect((await request.get(url, { headers: { authorization: "Bearer test-cron-secret" } })).status()).toBe(200);
  await page.reload();
  await expect(page.getByText("Daily backup")).toHaveCount(1);
});
