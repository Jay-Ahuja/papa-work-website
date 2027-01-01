import type { Page } from "@playwright/test";
import { addProduct, expect, shopCard, test, unique } from "./fixtures";

const openMenu = (page: Page, name: string) => page.getByRole("button", { name: `Actions for ${name}` }).click();
const choose = (page: Page, item: string) => page.getByRole("menuitem", { name: item, exact: true }).click();

async function setUp(page: Page, label: string) {
  const sku = unique(label);
  const name = `Menu ${sku}`;
  await addProduct(page, { name, sku });
  await page.goto(`/admin?q=${sku}`);
  return { sku, name };
}

test("Edit and View in shop open the right pages", async ({ page }) => {
  const { sku, name } = await setUp(page, "VIEW");
  await openMenu(page, name);
  const opened = page.waitForEvent("popup");
  await choose(page, "View in shop");
  await expect((await opened).getByRole("heading", { level: 1 })).toHaveText(name);
  await expect(page.getByRole("menu")).toHaveCount(0);

  await openMenu(page, name);
  await choose(page, "Edit");
  await expect(page.getByLabel("SKU", { exact: true })).toHaveValue(sku);
});

test("Change price updates the shop and explains mistakes", async ({ page }) => {
  const { sku, name } = await setUp(page, "PRICE");
  await openMenu(page, name);
  await choose(page, "Change price");
  await expect(page.getByLabel("Price (USD)")).toHaveValue("10.00");
  await page.getByLabel("Price (USD)").fill("free");
  await page.getByRole("button", { name: "Save price" }).click();
  await expect(page.getByText("Enter a price, such as 12.99.")).toBeVisible();
  await page.getByLabel("Price (USD)").fill("8.50");
  await page.getByLabel("Previous price").fill("8");
  await page.getByRole("button", { name: "Save price" }).click();
  await expect(page.getByText("The previous price must be higher than the current one.")).toBeVisible();
  await page.getByLabel("Previous price").fill("10");
  await page.getByRole("button", { name: "Save price" }).click();
  await expect(page.getByRole("dialog")).toHaveCount(0);
  await expect(page.getByRole("row", { name })).toContainText("$8.50");

  await page.goto(`/shop?search=${sku}`);
  for (const text of ["$8.50", "$10.00", "SALE"]) await expect(shopCard(page, sku)).toContainText(text);
});

test("Move to drafts hides a product and Publish brings it back", async ({ page, request }) => {
  const { sku, name } = await setUp(page, "HIDE");
  const inShop = async () => (await request.get(`/product/${sku}`)).status();
  await openMenu(page, name);
  await choose(page, "Move to drafts");
  await expect(page.getByText("DRAFT", { exact: true })).toBeVisible();
  expect(await inShop()).toBe(404);

  await openMenu(page, name);
  await expect(page.getByRole("menuitem", { name: "View in shop" })).toHaveCount(0);
  await choose(page, "Publish");
  await expect(page.getByText("DRAFT", { exact: true })).toHaveCount(0);
  expect(await inShop()).toBe(200);
});

test("Duplicate starts a new product with everything but the SKU", async ({ page }) => {
  await page.goto("/admin?q=TONBAGSAND");
  await openMenu(page, "1 Ton Bag Sand");
  await choose(page, "Duplicate");
  await expect(page.getByText("Copied from 1 Ton Bag Sand.")).toBeVisible();
  await expect(page.getByLabel("SKU", { exact: true })).toHaveValue("");
  await expect(page.getByLabel("SKU", { exact: true })).toBeFocused();
  await expect(page.getByLabel("Price (USD)")).toHaveValue("74.99");
  await expect(page.getByLabel("Category", { exact: true }).locator("option:checked")).toHaveText(
    "Brick, Block & Sand",
  );

  const sku = unique("COPY");
  await page.getByLabel("Name", { exact: true }).fill(`Copy ${sku}`);
  await page.getByLabel("SKU", { exact: true }).fill(sku);
  await page.getByRole("button", { name: "Add product" }).click();
  await expect(page.getByText("Product added.")).toBeVisible();
  await page.goto("/shop?search=TONBAGSAND");
  const photo = await shopCard(page, "TONBAGSAND").locator("img").getAttribute("src");
  await page.goto(`/shop?search=${sku}`);
  await expect(shopCard(page, sku).locator("img")).toHaveAttribute("src", photo!);
});

test("Delete keeps your place in the list and can be undone", async ({ page, request }) => {
  const { sku, name } = await setUp(page, "GONE");
  await page.getByLabel("Show").selectOption("In stock");
  await expect(page).toHaveURL(/show=in-stock/);

  await openMenu(page, name);
  await choose(page, "Delete");
  await page.getByRole("button", { name: "Cancel" }).click();
  await expect(page.getByRole("button", { name: `Actions for ${name}` })).toBeFocused();

  await openMenu(page, name);
  await choose(page, "Delete");
  await page.getByRole("button", { name: "Delete product" }).click();
  await expect(page.getByText(`${name} was deleted and is no longer in the shop.`)).toBeInViewport();
  await expect(page).toHaveURL(new RegExp(`q=${sku}.*show=in-stock.*deleted=`));
  expect((await request.get(`/product/${sku}`)).status()).toBe(404);

  await page.getByRole("button", { name: "Undo" }).click();
  await expect(page.getByRole("button", { name: `Actions for ${name}` })).toBeVisible();
  expect((await request.get(`/product/${sku}`)).status()).toBe(200);
});

test("the menu works from the keyboard", async ({ page }) => {
  await page.goto("/admin?q=TONBAGSAND");
  const trigger = page.getByRole("button", { name: "Actions for 1 Ton Bag Sand" });
  const item = (name: string) => page.getByRole("menuitem", { name });
  await trigger.focus();
  await page.keyboard.press("Enter");
  await expect(trigger).toHaveAttribute("aria-expanded", "true");
  await expect(item("Edit")).toBeFocused();
  await page.keyboard.press("ArrowDown");
  await expect(item("View in shop")).toBeFocused();
  await page.keyboard.press("End");
  await expect(item("Delete")).toBeFocused();
  await page.keyboard.press("ArrowDown");
  await expect(item("Edit")).toBeFocused();
  await page.keyboard.press("ArrowUp");
  await expect(item("Delete")).toBeFocused();
  await page.keyboard.press("Escape");
  await expect(page.getByRole("menu")).toHaveCount(0);
  await expect(trigger).toBeFocused();
});

test("the menu closes on a second click, a click elsewhere and scrolling", async ({ page }) => {
  await page.goto("/admin");
  const menu = page.getByRole("menu");
  const trigger = page.getByRole("button", { name: /^Actions for/ }).first();
  await trigger.click();
  await expect(menu).toBeVisible();
  await trigger.click();
  await expect(menu).toHaveCount(0);
  await trigger.click();
  await page.getByRole("heading", { name: "PRODUCTS" }).click();
  await expect(menu).toHaveCount(0);
  await trigger.click();
  await page.mouse.wheel(0, 300);
  await expect(menu).toHaveCount(0);
});

for (const width of [1440, 375]) {
  test(`the whole menu fits on screen at ${width}px, also for the last row`, async ({ page }) => {
    await page.setViewportSize({ width, height: 700 });
    await page.goto("/admin");
    const triggers = page.getByRole("button", { name: /^Actions for/ });
    for (const trigger of [triggers.first(), triggers.last()]) {
      await trigger.scrollIntoViewIfNeeded();
      await expect(trigger).toBeInViewport({ ratio: 1 });
      await trigger.click();
      await expect(page.getByRole("menu")).toBeInViewport({ ratio: 1 });
      await page.keyboard.press("Escape");
    }
  });
}
