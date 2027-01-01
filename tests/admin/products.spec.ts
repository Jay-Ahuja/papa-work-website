import sharp from "sharp";
import { addProduct, expect, fillProduct, save, shopCard, test, unique } from "./fixtures";

/** Random noise hardly compresses, like a detailed phone photo. */
const noisyPhoto = (width: number, height: number) =>
  sharp({
    create: { width, height, channels: 3, background: "#888", noise: { type: "gaussian", mean: 128, sigma: 60 } },
  });

test("a new product shows up everywhere in the shop", async ({ page, request }) => {
  const sku = unique("NEW");
  const name = `Cedar Board ${sku}`;
  const photo = await noisyPhoto(4000, 3000)
    .withExif({ IFD3: { GPSLatitudeRef: "N", GPSLatitude: "40/1 41/1 0/1" } })
    .jpeg({ quality: 95 })
    .toBuffer();
  expect(photo.length).toBeGreaterThan(4_500_000); // more than Vercel accepts in one request

  await page.goto("/admin");
  await page.getByRole("link", { name: "+ Add product" }).click();
  await fillProduct(page, { name, sku, category: "Lumber & Plywood", price: "$1,012.50" });
  await page.getByLabel("Previous price (optional)").fill("1,200");
  await page.getByLabel("Sold per").fill("bundle");
  await page.getByLabel("Upload a photo").setInputFiles({ name: "IMG_1.jpg", mimeType: "image/jpeg", buffer: photo });

  const preview = page.getByRole("complementary", { name: "Preview" });
  await expect(preview).toContainText("$1012.50");
  await expect(preview.locator("img")).toHaveAttribute("src", /^blob:/);

  await page.getByRole("button", { name: "Add product" }).click();
  await expect(page.getByText("Product added.")).toBeVisible();

  await page.goto(`/shop?category=${encodeURIComponent("Lumber & Plywood")}&search=${sku}`);
  const card = shopCard(page, sku);
  for (const text of [name, "$1012.50", "per bundle", "$1200.00", "SALE", "In stock"])
    await expect(card).toContainText(text);

  const src = await card.locator("img").getAttribute("src");
  expect(src).toMatch(/^\/photos\/[0-9a-f]{32}\.webp$/);
  const stored = await request.get(src!);
  expect(stored.headers()["cache-control"]).toContain("immutable");
  const info = await sharp(await stored.body()).metadata();
  expect(info).toMatchObject({ format: "webp", width: 1200, height: 900 });
  expect(info.exif).toBeUndefined();

  await card.getByRole("button", { name: "+ Add to quote" }).click();
  await expect(page.getByTestId("quote-bar")).toContainText("1 ITEM IN QUOTE");

  await page.goto(`/product/${sku}`);
  await expect(page.getByRole("heading", { level: 1 })).toHaveText(name);
  await expect(page.getByText("PER BUNDLE")).toBeVisible();
  expect(await (await request.get("/sitemap.xml")).text()).toContain(`/product/${sku}<`);
});

test("editing changes the shop, and the old SKU's link still works", async ({ page, request }) => {
  const sku = unique("OLD");
  await addProduct(page, { name: `Before ${sku}`, sku });
  const newSku = unique("NEWER");
  await page.getByLabel("Name", { exact: true }).fill(`After ${newSku}`);
  await page.getByLabel("SKU", { exact: true }).fill(newSku);
  await expect(page.getByText("Links to the old SKU will lead to the new one.")).toBeVisible();
  await page.getByLabel("Category", { exact: true }).selectOption("Siding");
  await page.getByLabel("Price (USD)").fill("22.5");
  await page.getByText("Call for availability", { exact: true }).first().click();
  await save(page);

  const moved = await request.get(`/product/${sku}`, { maxRedirects: 0 });
  expect(moved.status()).toBe(308);
  expect(moved.headers().location).toBe(`/product/${newSku}`);
  // A browser must not remember it: the old SKU may be used again.
  expect(moved.headers()["cache-control"]).toContain("no-store");

  await page.goto(`/shop?category=Siding&search=${newSku}`);
  for (const text of [`After ${newSku}`, "$22.50", "Call for availability"])
    await expect(shopCard(page, newSku)).toContainText(text);
  await page.goto(`/shop?category=Roofing&search=${newSku}`);
  await expect(shopCard(page, newSku)).toHaveCount(0);

  // The old SKU can go to another product, which then wins over the old link.
  await addProduct(page, { name: `Reuses ${sku}`, sku });
  await page.goto(`/product/${sku}`);
  await expect(page.getByRole("heading", { level: 1 })).toHaveText(`Reuses ${sku}`);
});

test("a product can be deleted, undone, deleted again, restored and erased", async ({ page, request }) => {
  const sku = unique("DEL");
  const name = `Short-lived ${sku}`;
  const inShop = async () => (await request.get(`/product/${sku}`)).status();
  const remove = async () => {
    await page.goto(`/admin?q=${sku}`);
    await page.getByRole("link", { name }).click();
    await page.getByRole("button", { name: "Delete" }).click();
    await page.getByRole("button", { name: "Delete product" }).click();
    await expect(page.getByText(`${name} was deleted and is no longer in the shop.`)).toBeVisible();
  };
  await addProduct(page, { name, sku });
  expect(await inShop()).toBe(200);

  await remove();
  expect(await inShop()).toBe(404);
  await page.getByRole("button", { name: "Undo" }).click();
  await expect(page.getByText(`${name} was deleted`)).toBeHidden();
  expect(await inShop()).toBe(200);

  await remove();
  await page.getByRole("link", { name: "Deleted" }).click();
  await page.getByRole("button", { name: `Restore ${name}` }).click();
  await expect(page.getByText(name)).toHaveCount(0);
  expect(await inShop()).toBe(200);

  await remove();
  await page.goto("/admin/deleted");
  await page.getByRole("button", { name: `Erase ${name}` }).click();
  await page.getByRole("button", { name: "Erase product" }).click();
  await expect(page.getByText(name)).toHaveCount(0);
  expect(await inShop()).toBe(404);
});

test("a deleted product can't come back while its SKU is taken", async ({ page }) => {
  const sku = unique("TAKEN");
  await addProduct(page, { name: `First ${sku}`, sku });
  await page.getByRole("button", { name: "Delete" }).click();
  await page.getByRole("button", { name: "Delete product" }).click();
  await expect(page.getByText("was deleted")).toBeVisible();
  await addProduct(page, { name: `Second ${sku}`, sku });
  await page.goto("/admin/deleted");
  await page.getByRole("button", { name: `Restore First ${sku}` }).click();
  await expect(page.getByText(`This SKU is already used by Second ${sku}.`)).toBeVisible();
});

test("drafts stay out of the shop until they're published", async ({ page, request }) => {
  const sku = unique("DRAFT");
  await page.goto("/admin/products/new");
  await fillProduct(page, { name: `Draft ${sku}`, sku });
  await page.getByText("Draft", { exact: true }).click();
  await page.getByRole("button", { name: "Add product" }).click();
  await expect(page.getByText("It's a draft, so it isn't in the shop yet.")).toBeVisible();
  await expect(page.getByRole("link", { name: "View in shop" })).toBeHidden();
  expect((await request.get(`/product/${sku}`)).status()).toBe(404);
  await page.goto(`/shop?search=${sku}`);
  await expect(page.getByText("NO PRODUCTS FOUND")).toBeVisible();

  await page.goto(`/admin?q=${sku}&show=drafts`);
  await page.getByRole("link", { name: `Draft ${sku}` }).click();
  await page.getByText("Published", { exact: true }).click();
  await save(page);
  expect((await request.get(`/product/${sku}`)).status()).toBe(200);
});

test("the form explains what's wrong and keeps what was typed", async ({ page }) => {
  await page.goto("/admin/products/new");
  await page.getByRole("button", { name: "Add product" }).click();
  for (const text of ["Enter a name.", "Enter a SKU.", "Choose a category.", "Enter a price, such as 12.99."])
    await expect(page.getByText(text)).toBeVisible();
  await expect(page.getByLabel("Name", { exact: true })).toBeFocused();

  // The same SKU in other capitals would be confusing, so it counts as taken.
  await fillProduct(page, { name: "Copycat", sku: "tonbagsand", price: "5" });
  await page.getByLabel("Previous price (optional)").fill("4");
  await page.getByRole("button", { name: "Add product" }).click();
  await expect(page.getByText("The previous price must be higher than the current one.")).toBeVisible();
  await page.getByLabel("Previous price (optional)").fill("");
  await page.getByRole("button", { name: "Add product" }).click();
  await expect(page.getByText("This SKU is already used by 1 Ton Bag Sand.")).toBeVisible();
  await expect(page.getByLabel("SKU", { exact: true })).toHaveValue("tonbagsand");

  await page.getByLabel("SKU", { exact: true }).fill("a/b");
  await page.getByRole("button", { name: "Add product" }).click();
  await expect(page.getByText("A SKU can't contain")).toBeVisible();
});

test("an older open form can't overwrite a newer change", async ({ page, context }) => {
  const sku = unique("RACE");
  await addProduct(page, { name: `Race ${sku}`, sku });
  const other = await context.newPage();
  await other.goto(page.url());
  await other.getByLabel("Price (USD)").fill("20");
  await save(other);

  await page.getByLabel("Price (USD)").fill("30");
  await page.getByRole("button", { name: "Save changes" }).click();
  await expect(page.getByText("This product was changed somewhere else")).toBeVisible();
  await other.goto(`/shop?search=${sku}`);
  await expect(shopCard(other, sku)).toContainText("$20.00");
});

test("the switch in the list changes availability in the shop", async ({ page }) => {
  const sku = unique("SWITCH");
  await addProduct(page, { name: `Switch ${sku}`, sku });
  await page.goto(`/admin?q=${sku}`);
  const toggle = page.getByRole("switch", { name: `Switch ${sku} is in stock` });
  await expect(toggle).toBeChecked();
  const saved = page.waitForResponse((r) => r.request().method() === "POST");
  await toggle.click();
  await expect(toggle).not.toBeChecked();
  await (await saved).finished();
  await page.goto(`/shop?search=${sku}`);
  await expect(shopCard(page, sku)).toContainText("Call for availability");
  await page.goto(`/admin?q=${sku}`);
  await expect(toggle).not.toBeChecked();
});

test("a photo can be reused, and changing a shared photo affects one product only", async ({ page }) => {
  const sku = unique("PHOTO");
  await page.goto("/admin/products/new");
  await fillProduct(page, { name: `Photo ${sku}`, sku });
  await page.getByRole("button", { name: "Reuse a photo" }).click();
  await page.getByLabel("Search photos by product name or SKU").fill("TONBAGSAND");
  const choice = page.getByRole("dialog").getByRole("button", { name: /1 Ton Bag Sand/ });
  await expect(page.getByRole("dialog").getByRole("button", { name: /product/ })).toHaveCount(1);
  const original = await choice.locator("img").getAttribute("src");
  await choice.click();
  await page.getByRole("button", { name: "Add product" }).click();
  await expect(page.getByText(/other products? uses? this photo/)).toBeVisible();

  await page.getByLabel("Upload a photo").setInputFiles({
    name: "a.png",
    mimeType: "image/png",
    buffer: await noisyPhoto(300, 200).png().toBuffer(),
  });
  await save(page);
  await page.goto(`/shop?search=${sku}`);
  await expect(shopCard(page, sku).locator("img")).toHaveAttribute("src", /^\/photos\//);
  await page.goto("/shop?search=TONBAGSAND");
  await expect(shopCard(page, "TONBAGSAND").locator("img")).toHaveAttribute("src", original!);
});

test("without a photo the shop says one is coming", async ({ page }) => {
  const sku = unique("NOPHOTO");
  await addProduct(page, { name: `Plain ${sku}`, sku });
  await page.goto(`/shop?search=${sku}`);
  await expect(shopCard(page, sku)).toContainText("Photo coming soon");
  await page.goto(`/product/${sku}`);
  await expect(page.getByText("Photo coming soon")).toBeVisible();
});

test("a file that isn't a photo is refused", async ({ page }) => {
  await page.goto("/admin/products/new");
  await page
    .getByLabel("Upload a photo")
    .setInputFiles({ name: "x.jpg", mimeType: "image/jpeg", buffer: Buffer.from("not a photo") });
  await expect(page.getByText("That file couldn't be read as a photo.")).toBeVisible();
});

test("a category can be created from the product form", async ({ page }) => {
  const sku = unique("CAT");
  const category = `Fresh ${sku}`;
  await page.goto("/admin/products/new");
  await fillProduct(page, { name: `In new category ${sku}`, sku, category: "+ New category…" });
  await page.getByLabel("New category name").fill(category);
  await page.getByRole("button", { name: "Add product" }).click();
  await expect(page.getByLabel("Category", { exact: true }).locator("option:checked")).toHaveText(category);
  await page.goto("/shop");
  await page
    .getByTestId("filters")
    .getByRole("link", { name: `${category} (1)` })
    .click();
  await expect(shopCard(page, sku)).toBeVisible();
});

test("the list can be searched, filtered and paged", async ({ page }) => {
  await page.goto("/admin");
  await expect(page.getByRole("row")).toHaveCount(51);
  await page.getByRole("link", { name: "Next →" }).click();
  await expect(page.getByText(/^Page 2 of/)).toBeVisible();

  await page.getByLabel("Search by name or SKU").fill("tonbagsand");
  await page.getByRole("button", { name: "Search" }).click();
  await expect(page.getByRole("link", { name: "1 Ton Bag Sand" })).toBeVisible();
  await page.getByRole("link", { name: "Clear filters" }).click();
  await expect(page.getByLabel("Search by name or SKU")).toHaveValue("");

  await page.getByLabel("Category").selectOption("Drywall");
  await expect(page).toHaveURL(/category=\d+/);
  await page.getByLabel("Show").selectOption("Call for availability");
  await expect(page).toHaveURL(/show=call/);
  await expect(page.getByRole("switch").first()).not.toBeChecked();
  await expect(page.getByRole("switch", { checked: true })).toHaveCount(0);
});

test("leaving with unsaved changes asks first", async ({ page }) => {
  await page.goto("/admin/products/1");
  await page.getByLabel("Name", { exact: true }).fill("Half-typed");
  const asked = page.waitForEvent("dialog");
  const clicked = page.getByRole("link", { name: "Categories" }).click(); // finishes once the question is answered
  const dialog = await asked;
  expect(dialog.type()).toBe("beforeunload");
  await dialog.dismiss();
  await clicked;
  await expect(page.getByLabel("Name", { exact: true })).toHaveValue("Half-typed");
});

test("the panel works on a phone", async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 740 });
  for (const path of ["/admin", "/admin/products/1", "/admin/categories", "/admin/deleted", "/admin/backups"]) {
    await page.goto(path);
    expect(await page.evaluate(() => document.documentElement.scrollWidth), path).toBeLessThanOrEqual(375);
  }
  await page.goto("/admin");
  await expect(page.getByRole("switch").first()).toBeInViewport({ ratio: 1 });
});

test("a lost connection keeps what was typed, and saving again works", async ({ page }) => {
  const sku = unique("OFFLINE");
  await page.goto("/admin/products/new");
  await fillProduct(page, { name: `Offline ${sku}`, sku });
  await page.route("**/admin/**", (route) => (route.request().method() === "POST" ? route.abort() : route.fallback()));
  await page.getByRole("button", { name: "Add product" }).click();
  await expect(page.getByText("That didn't go through.")).toBeVisible();
  await expect(page.getByLabel("SKU", { exact: true })).toHaveValue(sku);
  await page.unroute("**/admin/**");
  await page.getByRole("button", { name: "Add product" }).click();
  await expect(page.getByText("Product added.")).toBeVisible();

  await page.goto(`/admin?q=${sku}`);
  await page.route("**/admin**", (route) => (route.request().method() === "POST" ? route.abort() : route.fallback()));
  await page.getByRole("switch").click();
  await expect(page.getByText("That didn't go through.")).toBeVisible();
  await expect(page.getByRole("switch")).toBeChecked();
});

test("being logged out while a product is open doesn't lose what was typed", async ({ page }) => {
  await page.goto("/admin/products/1");
  await page.getByLabel("Name", { exact: true }).fill("Still here");
  await page.context().clearCookies();
  await page.getByRole("button", { name: "Reuse a photo" }).click();
  await expect(page.getByRole("dialog").getByText("You've been logged out.")).toBeVisible();
  await page.getByRole("button", { name: "Cancel" }).click();
  await page.getByRole("button", { name: "Save changes" }).click();
  await expect(page.getByText("You've been logged out.").first()).toBeVisible();
  await expect(page.getByLabel("Name", { exact: true })).toHaveValue("Still here");
});
