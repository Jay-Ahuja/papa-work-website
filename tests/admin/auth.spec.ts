import { expect, logIn, PASSWORD, test, addProduct, unique, shopCard } from "./fixtures";

const loggedOut = { storageState: { cookies: [], origins: [] } };

test.describe("logged out", () => {
  test.use(loggedOut);

  for (const path of [
    "/admin",
    "/admin?q=sand",
    "/admin/products/new",
    "/admin/products/1",
    "/admin/categories",
    "/admin/deleted",
    "/admin/backups",
    "/admin/backups/download?name=x",
  ]) {
    test(`${path} leads to the login page and shows nothing`, async ({ request }) => {
      const response = await request.get(path, { maxRedirects: 0 });
      expect(response.status()).toBe(307);
      expect(response.headers().location).toBe("/admin/login");
      expect(await response.text()).not.toContain("TONBAGSAND");
    });
  }

  test("a wrong password is refused and the right one opens the product list", async ({ page }) => {
    await logIn(page, "wrong-password");
    await expect(page.getByText("That password isn't right.")).toBeVisible();
    await page.getByLabel("Password").fill(PASSWORD);
    await page.getByRole("button", { name: "Log in" }).click();
    await expect(page.getByRole("heading", { name: "PRODUCTS" })).toBeVisible();

    const [cookie] = await page.context().cookies();
    expect(cookie).toMatchObject({ name: "nyl_admin", httpOnly: true, secure: true, sameSite: "Lax", path: "/admin" });
  });

  test("logging out closes the panel again", async ({ page }) => {
    await logIn(page);
    await page.getByRole("button", { name: "Log out" }).click();
    await expect(page).toHaveURL(/\/admin\/login$/);
    await page.goto("/admin");
    await expect(page).toHaveURL(/\/admin\/login$/);
  });

  test("an invented session cookie is refused", async ({ request }) => {
    const headers = { cookie: `nyl_admin=${Date.now() + 1e9}.${"A".repeat(43)}` };
    expect((await request.get("/admin", { headers, maxRedirects: 0 })).status()).toBe(307);
  });
});

test.describe("too many guesses", () => {
  // Its own address, so the other tests aren't locked out.
  test.use({ ...loggedOut, extraHTTPHeaders: { "x-forwarded-for": "203.0.113.77" } });

  test("the eleventh attempt is blocked, even with the right password", async ({ page }) => {
    await page.goto("/admin/login");
    for (let n = 1; n <= 10; n++) {
      await page.getByLabel("Password").fill(`guess ${n}`);
      const answered = page.waitForResponse((r) => r.request().method() === "POST");
      await page.getByRole("button", { name: "Log in" }).click();
      await (await answered).finished();
      await expect(page.getByText("That password isn't right.")).toBeVisible();
      await expect(page.getByRole("button", { name: "Log in" })).toBeEnabled();
    }
    await page.getByLabel("Password").fill(PASSWORD);
    await page.getByRole("button", { name: "Log in" }).click();
    await expect(page.getByText("Too many attempts.")).toBeVisible();
  });
});

test("changes sent without a login are refused by the server", async ({ page, playwright, baseURL }) => {
  test.slow();
  const sku = unique("GUARD");
  await addProduct(page, { name: `Guarded ${sku}`, sku });
  const editUrl = page.url();

  // Record the real requests the panel would send, without letting them through.
  const recorded: { what: string; url: string; headers: Record<string, string>; body: Buffer }[] = [];
  let what = "";
  await page.route("**/admin**", async (route) => {
    const request = route.request();
    if (request.method() !== "POST") return route.fallback();
    const { cookie: _, "content-length": __, ...headers } = await request.allHeaders();
    recorded.push({
      what,
      url: request.url(),
      headers: Object.fromEntries(Object.entries(headers).filter(([name]) => !name.startsWith(":"))),
      body: request.postDataBuffer()!,
    });
    await route.abort();
  });
  const record = async (label: string, url: string, act: () => Promise<void>) => {
    what = label;
    const before = recorded.length;
    await page.goto(url);
    await act();
    await expect.poll(() => recorded.length).toBeGreaterThan(before);
  };
  page.on("dialog", (dialog) => dialog.accept()); // the unsaved-changes warning

  await record("save", editUrl, async () => {
    await page.getByLabel("Price (USD)").fill("0.01");
    await page.getByRole("button", { name: "Save changes" }).click();
  });
  await record("stock", `/admin?q=${sku}`, () => page.getByRole("switch").click());
  const fromMenu = async (item: string) => {
    await page.getByRole("button", { name: /^Actions for/ }).click();
    await page.getByRole("menuitem", { name: item }).click();
  };
  await record("menu: draft", `/admin?q=${sku}`, () => fromMenu("Move to drafts"));
  await record("menu: price", `/admin?q=${sku}`, async () => {
    await fromMenu("Change price");
    await page.getByLabel("Price (USD)").fill("0.01");
    await page.getByRole("button", { name: "Save price" }).click();
  });
  await record("menu: delete", `/admin?q=${sku}`, async () => {
    await fromMenu("Delete");
    await page.getByRole("button", { name: "Delete product" }).click();
  });
  await record("delete", editUrl, async () => {
    await page.getByRole("button", { name: "Delete" }).click();
    await page.getByRole("button", { name: "Delete product" }).click();
  });
  await record("rename category", "/admin/categories", async () => {
    await page.getByRole("button", { name: "Rename Roofing" }).click();
    await page.getByRole("textbox", { name: "Name" }).fill("Hacked");
    await page.getByRole("button", { name: "Rename", exact: true }).click();
  });
  await record("merge category", "/admin/categories", async () => {
    await page.getByRole("button", { name: "Merge Roofing" }).click();
    await page.getByLabel("Move everything into").selectOption("Siding");
    await page.getByRole("button", { name: "Merge categories" }).click();
  });
  await record("photo search", editUrl, () => page.getByRole("button", { name: "Reuse a photo" }).click());
  await record("backup", "/admin/backups", () => page.getByRole("button", { name: "Back up now" }).click());
  await page.unroute("**/admin**");

  // Without an explicit empty state, Playwright hands this client the logged-in cookie.
  const stranger = await playwright.request.newContext({ baseURL, storageState: { cookies: [], origins: [] } });
  for (const { what, url, headers, body } of recorded) {
    const response = await stranger.post(url, { headers, data: body, maxRedirects: 0 });
    const text = await response.text();
    if (what === "save" || what === "photo search") expect(text, what).toContain("You've been logged out");
    else expect(response.headers()["x-action-redirect"] ?? response.headers().location, what).toContain("/admin/login");
    expect(text, what).not.toContain("/media/");
  }
  await stranger.dispose();

  await page.goto(`/shop?category=Roofing&search=${sku}`);
  await expect(shopCard(page, sku)).toContainText("$10.00");
  await expect(shopCard(page, sku)).toContainText("In stock");
  await page.goto("/admin/backups");
  await expect(page.getByText("There are no backups yet.")).toBeVisible();
});

test("search engines are told to stay out", async ({ page }) => {
  await page.goto("/admin/login");
  await expect(page.locator('meta[name="robots"]')).toHaveAttribute("content", "noindex, nofollow");
});
