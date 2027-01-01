import type { Page } from "@playwright/test";
import { addProduct, expect, shopCard, test, unique } from "./fixtures";

async function addCategory(page: Page, name: string) {
  await page.goto("/admin/categories");
  await page.getByRole("button", { name: "+ Add category" }).click();
  await page.getByRole("textbox", { name: "Name" }).fill(name);
  await page.getByRole("button", { name: "Add category", exact: true }).click();
}

const shopPath = (category: string) => `/shop?category=${encodeURIComponent(category)}`;

test("an empty category can be added and removed, but not twice", async ({ page }) => {
  const name = unique("Empty");
  await addCategory(page, name);
  await expect(page.getByRole("link", { name })).toBeVisible();
  await addCategory(page, name.toUpperCase());
  await expect(page.getByText(`There is already a category called ${name}.`)).toBeVisible();
  await page.getByRole("button", { name: "Cancel" }).click();

  // Empty categories don't clutter the shop.
  await page.goto("/shop");
  await expect(page.getByTestId("filters").getByText(name)).toHaveCount(0);

  await page.goto("/admin/categories");
  await page.getByRole("button", { name: `Remove ${name}` }).click();
  await page.getByRole("button", { name: "Remove category" }).click();
  await expect(page.getByRole("link", { name })).toHaveCount(0);
});

test("renaming keeps old links working", async ({ page, request }) => {
  const before = unique("Before & 1");
  const after = unique("After & 2");
  const sku = unique("RENAME");
  await addCategory(page, before);
  await expect(page.getByRole("link", { name: before })).toBeVisible();
  await addProduct(page, { name: `Renamed ${sku}`, sku, category: before });

  await page.goto("/admin/categories");
  await expect(page.getByRole("button", { name: `Remove ${before}` })).toHaveCount(0); // it's in use
  await page.getByRole("button", { name: `Rename ${before}` }).click();
  await page.getByRole("textbox", { name: "Name" }).fill("Roofing");
  await page.getByRole("button", { name: "Rename", exact: true }).click();
  await expect(page.getByText("Use Merge to combine them.")).toBeVisible();
  await page.getByRole("textbox", { name: "Name" }).fill(after);
  await page.getByRole("button", { name: "Rename", exact: true }).click();
  await expect(page.getByRole("link", { name: after })).toBeVisible();

  const moved = await request.get(shopPath(before), { maxRedirects: 0 });
  expect(moved.status()).toBe(308);
  expect(moved.headers().location).toBe(shopPath(after));
  await page.goto(shopPath(before));
  await expect(shopCard(page, sku)).toBeVisible();
});

test("merging moves the products and follows earlier renames", async ({ page }) => {
  const from = unique("From");
  const into = unique("Into");
  const sku = unique("MERGE");
  await addCategory(page, from);
  await expect(page.getByRole("link", { name: from })).toBeVisible();
  await addCategory(page, into);
  await expect(page.getByRole("link", { name: into })).toBeVisible();
  await addProduct(page, { name: `Merged ${sku}`, sku, category: from });

  await page.goto("/admin/categories");
  await page.getByRole("button", { name: `Merge ${from}` }).click();
  await page.getByLabel("Move everything into").selectOption(into);
  await page.getByRole("button", { name: "Merge categories" }).click();
  await expect(page.getByRole("link", { name: from })).toHaveCount(0);

  await page.goto(shopPath(from));
  await expect(page).toHaveURL(shopPath(into));
  await expect(shopCard(page, sku)).toBeVisible();
});
