import { test as base, expect, type Page } from "@playwright/test";

export const PASSWORD = "test-password-123"; // also in tests/servers.mjs

export async function logIn(page: Page, password = PASSWORD) {
  await page.goto("/admin/login");
  await page.getByLabel("Password").fill(password);
  await page.getByRole("button", { name: "Log in" }).click();
}

/** Each page starts logged in; the login itself happens once per worker. */
export const test = base.extend<object, { session: Awaited<ReturnType<ReturnType<Page["context"]>["storageState"]>> }>({
  session: [
    async ({ browser }, use, info) => {
      const page = await browser.newPage({ baseURL: info.project.use.baseURL });
      await logIn(page);
      await page.waitForURL("**/admin");
      await use(await page.context().storageState());
      await page.close();
    },
    { scope: "worker" },
  ],
  storageState: ({ session }, use) => use(session),
});

export { expect };

let counter = 0;
/** A name or SKU no other test uses. */
export const unique = (label: string) => `${label}-${process.pid}-${Date.now().toString(36)}-${counter++}`;

export interface NewProduct {
  name: string;
  sku: string;
  category?: string;
  price?: string;
}

export async function fillProduct(page: Page, p: NewProduct) {
  await page.getByLabel("Name", { exact: true }).fill(p.name);
  await page.getByLabel("SKU", { exact: true }).fill(p.sku);
  await page.getByLabel("Category", { exact: true }).selectOption(p.category ?? "Roofing");
  await page.getByLabel("Price (USD)").fill(p.price ?? "10.00");
}

/** Leaves the page on the new product's edit screen. */
export async function addProduct(page: Page, p: NewProduct) {
  await page.goto("/admin/products/new");
  await fillProduct(page, p);
  await page.getByRole("button", { name: "Add product" }).click();
  await expect(page.getByText("Product added.")).toBeVisible();
}

export async function save(page: Page) {
  await page.getByRole("button", { name: "Save changes" }).click();
  await expect(page.getByText("Changes saved.")).toBeVisible();
}

export const shopCard = (page: Page, sku: string) => page.locator(`[data-testid="product-card"][data-sku="${sku}"]`);
