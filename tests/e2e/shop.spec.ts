import type { Locator, Page, Route } from "@playwright/test";
import { expect, test } from "./fixtures";

/**
 * /shop and the quote request flow. All expected values were observed on the
 * live site on 2027-01-01; the catalogue numbers go stale when its stock does.
 */
const TOTAL = 1987;
const PAGES = 42;
const CHIPS = [
  "All",
  "Tools & Trowels (454)",
  "Hardware & Misc (257)",
  "Concrete & Masonry (256)",
  "Screws & Fasteners (175)",
  "Brick, Block & Sand (155)",
  "Plumbing (142)",
  "Paint & Supplies (129)",
  "Lumber & Plywood (86)",
  "Cleaning & Safety (76)",
  "Electrical (55)",
  "Siding (53)",
  "Roofing (52)",
  "Tapes (39)",
  "Doors & Windows (22)",
  "Drywall (18)",
  "Insulation (11)",
  "Fasteners & Hardware (3)",
  "Tools & Safety (3)",
  "Lumber & Studs (1)",
];
const STUDS = ["2410458DFP", "35825S", "21225S", "15825S", "METALSDD", "THREDEDRDA307A"];
const ERROR = "Something went wrong. Please call us at (718) 559-0094.";

const skuLabels = (page: Page) => page.getByText(/^SKU /);
const skus = (page: Page) =>
  skuLabels(page).evaluateAll((els) => els.map((e) => (e.textContent ?? "").replace("SKU ", "")));
const card = (page: Page, sku: string) =>
  page.getByText(`SKU ${sku}`, { exact: true }).locator("xpath=../..");
const heading = (page: Page) => page.locator("h1");
const pageText = (page: Page) => page.getByText(/^Page \d+ of \d+ · \d+ products$/);
const next = (page: Page) => page.getByRole("link", { name: "Next →" });
const previous = (page: Page) => page.getByRole("link", { name: "← Previous" });
const barCount = (page: Page) => page.getByText(/^\d+ ITEMS? IN QUOTE$/);
const bar = (page: Page) => barCount(page).locator("xpath=..");
const modalTitle = (page: Page) => page.getByText("REQUEST A QUOTE", { exact: true });
const modal = (page: Page) => modalTitle(page).locator("xpath=../..");
const button = (scope: Page | Locator, name: string) => scope.getByRole("button", { name, exact: true });

// The live labels are not tied to their inputs, so address the inputs by order.
const FIELDS = ["name", "company", "email", "phone", "address", "date", "notes"] as const;
const field = (page: Page, name: (typeof FIELDS)[number]) => modal(page).locator("input").nth(FIELDS.indexOf(name));

/** Opens a shop URL and waits until React runs (the cart effect writes its key on mount). */
async function open(page: Page, url = "/shop") {
  await page.goto(url, { waitUntil: "domcontentloaded" });
  await page.waitForFunction(() => sessionStorage.getItem("nyl_quote") !== null);
}
const add = (page: Page, sku: string) => button(card(page, sku), "+ Add to quote").click();
const savedQuote = (page: Page) => page.evaluate(() => JSON.parse(sessionStorage.getItem("nyl_quote") ?? "null"));

const styles = (locator: Locator, ...names: string[]) =>
  locator.evaluate((el, props) => {
    const computed = getComputedStyle(el) as unknown as Record<string, string>;
    return props.map((p) => computed[p]);
  }, names);

/** scroll-behavior is smooth on both sites: wait until the position stops changing. */
async function settledScroll(page: Page) {
  let last = -1;
  let same = 0;
  while (same < 5) {
    const y = await page.evaluate(() => window.scrollY);
    same = y === last ? same + 1 : 0;
    last = y;
    await page.waitForTimeout(100);
  }
  return last;
}

// Safety net on both projects: no quote is ever sent unless a test mocks it.
test.beforeEach(({ page }) => page.route("**/api/quote", (r) => r.abort()));

test.describe("browsing", () => {
  test("default listing", async ({ page }) => {
    await open(page);
    await expect(heading(page)).toHaveText("ALL PRODUCTS");
    await expect(page.getByText("CONTRACTOR PRICING", { exact: true })).toBeVisible();
    const list = await skus(page);
    expect(list).toHaveLength(48);
    expect(list.slice(0, 5)).toEqual(["TONBAGSAND", "1TONSAND", "TONGRAVEL", "GRAVEL", "039725997487"]);
    expect(list.at(-1)).toBe("UP25129413");
    await expect(pageText(page)).toHaveText(`Page 1 of ${PAGES} · ${TOTAL} products`);
  });

  test("filter chips: order, counts and links", async ({ page }) => {
    await open(page);
    const chips = page.getByRole("link", { name: "All", exact: true }).locator("xpath=..").getByRole("link");
    await expect(chips).toHaveText(CHIPS);
    const hrefs = await chips.evaluateAll((els) => els.map((e) => e.getAttribute("href")));
    expect(hrefs).toEqual(
      CHIPS.map((c) => (c === "All" ? "/shop" : `/shop?category=${encodeURIComponent(c.replace(/ \(\d+\)$/, ""))}`)),
    );
  });

  test("active and inactive chip styling", async ({ page }) => {
    const look = (name: string) =>
      styles(page.getByRole("link", { name, exact: true }), "backgroundColor", "color", "fontWeight", "borderTopColor");
    const active = ["rgb(26, 25, 24)", "rgb(255, 255, 255)", "700", "rgb(26, 25, 24)"];
    const inactive = ["rgb(255, 255, 255)", "rgb(58, 56, 50)", "500", "rgb(224, 223, 219)"];
    await open(page);
    expect(await look("All")).toEqual(active);
    expect(await look("Drywall (18)")).toEqual(inactive);
    await page.getByRole("link", { name: "Drywall (18)" }).click();
    await expect(heading(page)).toHaveText("DRYWALL");
    expect(await look("All")).toEqual(inactive);
    expect(await look("Drywall (18)")).toEqual(active);
  });

  for (const c of [
    { name: "Drywall", count: 18, shown: 18, first: "022332885070", last: "081099027833" },
    { name: "Roofing", count: 52, shown: 48, first: "025056031105", last: undefined },
    { name: "Brick, Block & Sand", count: 155, shown: 48, first: "TONBAGSAND", last: "UP25129413" },
  ]) {
    test(`category ${c.name}`, async ({ page }) => {
      await open(page);
      await page.getByRole("link", { name: `${c.name} (${c.count})`, exact: true }).click();
      await expect(heading(page)).toHaveText(c.name.toUpperCase());
      await expect(page).toHaveURL(`/shop?category=${encodeURIComponent(c.name)}`);
      const list = await skus(page);
      expect(list).toHaveLength(c.shown);
      expect(list[0]).toBe(c.first);
      if (c.last) expect(list.at(-1)).toBe(c.last);
      if (c.count > 48) {
        await expect(pageText(page)).toHaveText(`Page 1 of ${Math.ceil(c.count / 48)} · ${c.count} products`);
      } else {
        await expect(page.getByRole("navigation", { name: "Pages" })).toHaveCount(0);
      }
    });
  }

  for (const [category, title] of [
    ["Plywood & OSB", "PLYWOOD & OSB"],
    ["lumber & plywood", "LUMBER & PLYWOOD"], // category match is case-sensitive
  ]) {
    test(`empty category ${category}`, async ({ page }) => {
      await open(page, `/shop?category=${encodeURIComponent(category)}`);
      await expect(heading(page)).toHaveText(title);
      await expect(page.getByText("NO PRODUCTS FOUND", { exact: true })).toBeVisible();
      await expect(skuLabels(page)).toHaveCount(0);
      const [weight] = await styles(page.getByRole("link", { name: "All", exact: true }), "fontWeight");
      expect(weight).toBe("500");
      await page.getByRole("link", { name: "← Back to all products" }).click();
      await expect(heading(page)).toHaveText("ALL PRODUCTS");
      await expect(page).toHaveURL("/shop");
    });
  }

  test("card: category label only without active category, price, link", async ({ page }) => {
    await open(page);
    const sand = card(page, "TONBAGSAND");
    await expect(sand.getByText("Brick, Block & Sand", { exact: true })).toBeVisible();
    await expect(sand.getByText("$74.99", { exact: true })).toBeVisible();
    await expect(sand.getByText("per ea", { exact: true })).toBeVisible();
    await expect(sand.getByRole("img")).toHaveAttribute("alt", "1 Ton Bag Sand");
    await expect(card(page, "TONGRAVEL").getByText("$91.00", { exact: true })).toBeVisible();

    await page.getByRole("link", { name: "Brick, Block & Sand (155)" }).click();
    await expect(heading(page)).toHaveText("BRICK, BLOCK & SAND");
    await expect(sand).toBeVisible();
    await expect(sand.getByText("Brick, Block & Sand", { exact: true })).toHaveCount(0);

    await sand.getByRole("link", { name: "1 Ton Bag Sand" }).last().click();
    await expect(page).toHaveURL("/product/TONBAGSAND");
  });

  test("availability badges", async ({ page }) => {
    await open(page);
    const look = (l: Locator) => styles(l, "backgroundColor", "color", "textTransform");
    expect(await look(card(page, "TONBAGSAND").getByText("In stock", { exact: true }))).toEqual([
      "rgb(22, 163, 74)",
      "rgb(255, 255, 255)",
      "uppercase",
    ]);
    expect(await look(card(page, "039725997487").getByText("Call for availability", { exact: true }))).toEqual([
      "rgb(87, 83, 78)",
      "rgb(255, 255, 255)",
      "uppercase",
    ]);
    await page.getByRole("link", { name: "Drywall (18)" }).click();
    await expect(heading(page)).toHaveText("DRYWALL");
    await expect(page.getByText("In stock", { exact: true })).toHaveCount(9);
    await expect(page.getByText("Call for availability", { exact: true })).toHaveCount(9);
  });

  test("mobile: SKU hidden, two columns, chips scroll sideways", async ({ page }) => {
    await page.setViewportSize({ width: 375, height: 812 });
    await open(page);
    await expect(page.getByText("SKU TONBAGSAND", { exact: true })).toBeHidden();
    const [a, b] = [await card(page, "TONBAGSAND").boundingBox(), await card(page, "1TONSAND").boundingBox()];
    expect(a!.y).toBe(b!.y);
    expect(a!.width).toBeCloseTo(166.5, 0);
    const chips = page.getByRole("link", { name: "All", exact: true }).locator("xpath=..");
    expect(await chips.evaluate((e) => e.scrollWidth > e.clientWidth)).toBe(true);
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(375);
  });
});

test.describe("search", () => {
  test("search box: case-insensitive, heading keeps the typed text, box is emptied", async ({ page }) => {
    await open(page, "/shop?category=Roofing");
    const box = page.getByPlaceholder("Search products...");
    await box.fill("StUd");
    await box.press("Enter");
    await expect(page).toHaveURL("/shop?search=StUd"); // the category is dropped
    await expect(heading(page)).toHaveText('SEARCH: "StUd"');
    expect(await skus(page)).toEqual(STUDS);
    await expect(box).toHaveValue("");
    await expect(page.getByRole("navigation", { name: "Pages" })).toHaveCount(0);
  });

  test("by SKU, by category name and by part of a fraction", async ({ page }) => {
    await open(page, "/shop?search=tonbagsand");
    expect(await skus(page)).toEqual(["TONBAGSAND"]);
    await open(page, "/shop?search=brick%2C%20block");
    await expect(pageText(page)).toHaveText("Page 1 of 4 · 155 products");
    await open(page, "/shop?search=1%2F2");
    await expect(pageText(page)).toHaveText("Page 1 of 4 · 175 products");
  });

  test("leading space is not significant for 'stud' but is shown in the heading", async ({ page }) => {
    await open(page, "/shop?search=%20stud");
    expect(await heading(page).textContent()).toBe('SEARCH: " stud"');
    expect(await skus(page)).toEqual(STUDS);
  });

  test("trailing and double surrounding spaces are part of the search term", async ({ page }) => {
    await open(page, "/shop?search=stud%20");
    expect(await heading(page).textContent()).toBe('SEARCH: "stud "');
    expect.soft(await skus(page)).toEqual(["2410458DFP", "35825S"]);
    await open(page, "/shop?search=%20%20stud%20%20");
    expect.soft(await skus(page)).toEqual([]);
    await expect.soft(page.getByText("NO PRODUCTS FOUND", { exact: true })).toBeVisible();
  });

  test("no results and back to all products", async ({ page }) => {
    await open(page, "/shop?search=zzzzqq");
    await expect(heading(page)).toHaveText('SEARCH: "zzzzqq"');
    await expect(page.getByText("NO PRODUCTS FOUND", { exact: true })).toBeVisible();
    await expect(page.getByText("Try a different search or browse all products.")).toBeVisible();
    await page.getByRole("link", { name: "← Back to all products" }).click();
    await expect(page).toHaveURL("/shop");
    await expect(skuLabels(page)).toHaveCount(48);
  });

  for (const [term, expected] of [
    ["%", ["4X4X18SOLIDBLOCK"]],
    ["_", []],
    ["\\", ["885911266598"]],
    ["<b>&", []],
    ['"', "Page 1 of 10 · 457 products"],
    ["&", "Page 1 of 34 · 1618 products"],
  ] as const) {
    test(`special characters: ${term}`, async ({ page }) => {
      await open(page, `/shop?search=${encodeURIComponent(term)}`);
      expect(await heading(page).textContent()).toBe(`SEARCH: "${term}"`);
      if (typeof expected === "string") await expect(pageText(page)).toHaveText(expected);
      else expect(await skus(page)).toEqual(expected);
    });
  }

  test("category and search combined", async ({ page }) => {
    await open(page, "/shop?category=Roofing&search=ROOF");
    await expect(heading(page)).toHaveText('SEARCH: "ROOF"');
    await expect(pageText(page)).toHaveText("Page 1 of 2 · 52 products");
    const [weight] = await styles(page.getByRole("link", { name: "Roofing (52)" }), "fontWeight");
    expect(weight).toBe("700");
    await next(page).click();
    await expect(page).toHaveURL("/shop?category=Roofing&search=ROOF&page=2");
    await expect(skuLabels(page)).toHaveCount(4);
    await open(page, "/shop?category=Drywall&search=stud");
    await expect(page.getByText("NO PRODUCTS FOUND", { exact: true })).toBeVisible();
  });
});

test.describe("paging", () => {
  test("next and previous", async ({ page }) => {
    await open(page);
    await expect(previous(page)).toHaveCount(0);
    await next(page).click();
    await expect(pageText(page)).toHaveText(`Page 2 of ${PAGES} · ${TOTAL} products`);
    await expect(page).toHaveURL("/shop?page=2");
    const list = await skus(page);
    expect([list.length, list[0], list.at(-1)]).toEqual([48, "BRBEDFORD", "884350331522"]);
    await previous(page).click();
    await expect(pageText(page)).toHaveText(`Page 1 of ${PAGES} · ${TOTAL} products`);
    await expect(page).toHaveURL("/shop"); // page 1 has no page parameter
  });

  test("URLs keep category and search", async ({ page }) => {
    await open(page, "/shop?category=Brick%2C%20Block%20%26%20Sand&page=2");
    await expect(next(page)).toHaveAttribute("href", "/shop?category=Brick%2C+Block+%26+Sand&page=3");
    await expect(previous(page)).toHaveAttribute("href", "/shop?category=Brick%2C+Block+%26+Sand");
    await open(page, "/shop?search=screw&page=2");
    await expect(pageText(page)).toHaveText("Page 2 of 4 · 179 products");
    await expect(next(page)).toHaveAttribute("href", "/shop?search=screw&page=3");
    await expect(previous(page)).toHaveAttribute("href", "/shop?search=screw");
  });

  test("odd page values that fall back to the first page", async ({ page }) => {
    for (const value of ["0", "-3", "abc", "1.5", "2abc"]) {
      await open(page, `/shop?page=${value}`);
      await expect(pageText(page), value).toHaveText(`Page 1 of ${PAGES} · ${TOTAL} products`);
      await expect(previous(page)).toHaveCount(0);
    }
  });

  test("too high is clamped to the last page, fractions are floored", async ({ page }) => {
    await open(page, "/shop?page=9999");
    await expect(pageText(page)).toHaveText(`Page ${PAGES} of ${PAGES} · ${TOTAL} products`);
    await expect(next(page)).toHaveCount(0);
    await expect(previous(page)).toHaveAttribute("href", `/shop?page=${PAGES - 1}`);
    const list = await skus(page);
    expect([list.length, list[0], list.at(-1)]).toEqual([19, "8795862503227", "781499350066"]);
    await open(page, "/shop?page=2.9");
    await expect(pageText(page)).toHaveText(`Page 2 of ${PAGES} · ${TOTAL} products`);
  });

  test("scrolls to the top after paging, browser back restores the position", async ({ page }) => {
    await open(page);
    await next(page).scrollIntoViewIfNeeded();
    const before = await settledScroll(page);
    expect(before).toBeGreaterThan(3000);
    await next(page).click();
    await expect(pageText(page)).toHaveText(/^Page 2 /);
    expect(await settledScroll(page)).toBe(0);
    await page.goBack();
    await expect(pageText(page)).toHaveText(/^Page 1 /);
    expect(Math.abs((await settledScroll(page)) - before)).toBeLessThan(5);
  });
});

test.describe("quote cart", () => {
  test("add, plus, minus, minus to zero, remove", async ({ page }) => {
    await open(page);
    const sand = card(page, "TONBAGSAND");
    const more = button(sand, "One more 1 Ton Bag Sand");
    const less = button(sand, "One less 1 Ton Bag Sand");
    await expect(barCount(page)).toHaveCount(0);

    await add(page, "TONBAGSAND");
    await expect(barCount(page)).toHaveText("1 ITEM IN QUOTE");
    await expect(bar(page)).toContainText("EST. $74.99");
    await expect(button(sand, "+ Add to quote")).toHaveCount(0);
    await expect(sand.getByText("1", { exact: true })).toBeVisible();
    await expect.poll(() => styles(sand, "borderTopColor")).toEqual(["rgb(0, 0, 214)"]);

    await more.click();
    await expect(sand.getByText("2", { exact: true })).toBeVisible();
    await expect(barCount(page)).toHaveText("1 ITEM IN QUOTE"); // counts products, not pieces
    await expect(bar(page)).toContainText("EST. $149.98");

    await less.click();
    await less.click();
    await expect(button(sand, "+ Add to quote")).toBeVisible();
    await expect(barCount(page)).toHaveCount(0);
    expect(await savedQuote(page)).toEqual([]);

    await add(page, "TONBAGSAND");
    await add(page, "TONGRAVEL");
    await more.click();
    await expect(barCount(page)).toHaveText("2 ITEMS IN QUOTE");
    await button(sand, "Remove").click();
    await expect(barCount(page)).toHaveText("1 ITEM IN QUOTE");
    await expect(bar(page)).toContainText("EST. $91.00");
    await expect(button(sand, "+ Add to quote")).toBeVisible();
  });

  test("total is formatted with thousands separators", async ({ page }) => {
    await open(page, "/shop?search=11316EVS");
    await add(page, "11316EVS");
    await expect(bar(page)).toContainText("EST. $749.00");
    await page.getByRole("button", { name: /^One more / }).click();
    await expect(bar(page)).toContainText("EST. $1,498.00");
    await button(page, "REVIEW QUOTE").click();
    await expect(modal(page)).toContainText("1 ITEM · EST. $1,498.00");
    await expect(modal(page).getByText("$1498.00", { exact: true })).toBeVisible(); // the line total has none
    await expect(modal(page).getByText("$1,498.00", { exact: true })).toBeVisible();
  });

  for (const v of [
    { name: "desktop", width: 1440, height: 900, top: 72 },
    { name: "375px", width: 375, height: 812, top: 56 },
  ]) {
    test(`quote bar sticks under the header while scrolling (${v.name})`, async ({ page }) => {
      await page.setViewportSize({ width: v.width, height: v.height });
      await open(page);
      await add(page, "TONBAGSAND");
      await expect(bar(page)).toBeVisible();
      expect((await bar(page).boundingBox())!.y).toBeGreaterThan(v.top);
      await page.evaluate(() => window.scrollTo(0, 1500));
      expect(await settledScroll(page)).toBe(1500);
      expect(await bar(page).boundingBox()).toEqual({ x: 0, y: v.top, width: v.width, height: 44 });
      await button(page, "REVIEW QUOTE").click();
      await expect(modalTitle(page)).toBeVisible();
    });
  }

  test("survives category change, paging, back, forward and reload", async ({ page }) => {
    await open(page);
    await add(page, "TONBAGSAND");
    await next(page).click();
    await expect(pageText(page)).toHaveText(/^Page 2 /);
    await expect(barCount(page)).toHaveText("1 ITEM IN QUOTE");
    await add(page, "BRBEDFORD");
    await page.getByRole("link", { name: "Drywall (18)" }).click();
    await expect(heading(page)).toHaveText("DRYWALL");
    await expect(barCount(page)).toHaveText("2 ITEMS IN QUOTE");
    await add(page, "15825T");
    await expect(barCount(page)).toHaveText("3 ITEMS IN QUOTE");

    await page.goBack();
    await expect(pageText(page)).toHaveText(/^Page 2 /);
    await expect(barCount(page)).toHaveText("3 ITEMS IN QUOTE");
    await expect(button(card(page, "BRBEDFORD"), "Remove")).toBeVisible();
    await page.goBack();
    await expect(pageText(page)).toHaveText(/^Page 1 /);
    await expect(button(card(page, "TONBAGSAND"), "Remove")).toBeVisible();
    await page.goForward();
    await expect(pageText(page)).toHaveText(/^Page 2 /);
    await expect(barCount(page)).toHaveText("3 ITEMS IN QUOTE");

    await page.reload();
    await expect(barCount(page)).toHaveText("3 ITEMS IN QUOTE");
    await expect(button(card(page, "BRBEDFORD"), "Remove")).toBeVisible();
  });

  test("survives a visit to a product page", async ({ page }) => {
    await open(page, "/shop?category=Drywall");
    await add(page, "15825T");
    await page.getByRole("link", { name: "Drywall Track 1-5/8, 10ft" }).first().click();
    await expect(page).toHaveURL("/product/15825T");
    await expect(heading(page)).toHaveText(/Drywall Track 1-5\/8, 10ft/i);
    await page.goBack();
    await expect(barCount(page)).toHaveText("1 ITEM IN QUOTE");
    await expect(button(card(page, "15825T"), "Remove")).toBeVisible();
    await page.goto("/product/15825T");
    await page.goto("/shop");
    await expect(barCount(page)).toHaveText("1 ITEM IN QUOTE");
  });

  test("sessionStorage shape, and damaged data is ignored", async ({ page }) => {
    await open(page);
    expect(await savedQuote(page)).toEqual([]);
    await add(page, "GRAVEL");
    await add(page, "TONBAGSAND");
    await button(card(page, "TONBAGSAND"), "One more 1 Ton Bag Sand").click();
    await expect(bar(page)).toContainText("EST. $223.98");
    expect(await savedQuote(page)).toEqual([
      { sku: "GRAVEL", description: '1 Yard 3/4" Crush Stone', qty: 1, unit: "ea", unit_price: 74 },
      { sku: "TONBAGSAND", description: "1 Ton Bag Sand", qty: 2, unit: "ea", unit_price: 74.99 },
    ]);

    const good = { sku: "TONBAGSAND", description: "x", qty: 3, unit: "ea", unit_price: 1000.5 };
    await page.evaluate(
      (saved) => sessionStorage.setItem("nyl_quote", saved),
      JSON.stringify([{ sku: "X", qty: 0 }, { sku: 5, qty: 2 }, null, good]),
    );
    await page.reload();
    await expect(barCount(page)).toHaveText("1 ITEM IN QUOTE");
    await expect(bar(page)).toContainText("EST. $3,001.50");
    await expect.poll(() => savedQuote(page)).toEqual([good]);

    await page.evaluate(() => sessionStorage.setItem("nyl_quote", "not json"));
    await page.reload();
    await expect.poll(() => page.evaluate(() => sessionStorage.getItem("nyl_quote"))).toBe("[]");
    await expect(barCount(page)).toHaveCount(0);
  });

  test("utm parameters are stored, and kept when later URLs have none", async ({ page }) => {
    const utm = () => page.evaluate(() => sessionStorage.getItem("nyl_utm"));
    await open(page);
    expect(await utm()).toBeNull();
    await page.goto("/shop?utm_campaign=spring%20sale&utm_source=google&utm_term=x&gclid=1");
    await expect.poll(utm).toBe("source=google;campaign=spring sale");
    await page.goto("/shop");
    await expect(skuLabels(page)).toHaveCount(48);
    expect(await utm()).toBe("source=google;campaign=spring sale");
    await page.goto(`/shop?utm_source=a&utm_medium=b&utm_campaign=${"c".repeat(200)}`);
    await expect.poll(utm).toBe(`source=a;medium=b;campaign=${"c".repeat(200)}`.slice(0, 120));
  });
});

/** Two products in the cart (total 240.98), modal open. */
async function openModal(page: Page, url = "/shop") {
  await open(page, url);
  await add(page, "TONGRAVEL");
  await add(page, "TONBAGSAND");
  await button(card(page, "TONBAGSAND"), "One more 1 Ton Bag Sand").click();
  await button(page, "REVIEW QUOTE").click();
  await expect(modalTitle(page)).toBeVisible();
}

test.describe("modal", () => {
  test("contents", async ({ page }) => {
    await openModal(page);
    const text = (await modal(page).evaluate((e) => (e as HTMLElement).innerText)).split(/\n+/);
    expect(text).toEqual([
      "REQUEST A QUOTE",
      "2 ITEMS · EST. $240.98",
      "YOUR ITEMS",
      "1 Ton Gravel In Bag",
      "TONGRAVEL · 1 ea",
      "$91.00",
      "1 Ton Bag Sand",
      "TONBAGSAND · 2 ea",
      "$149.98",
      "ESTIMATED TOTAL",
      "$240.98",
      "CONTACT INFO",
      "FULL NAME *",
      "COMPANY",
      "EMAIL *",
      "PHONE",
      "DELIVERY DETAILS",
      "DELIVERY ADDRESS",
      "PREFERRED DATE",
      "NOTES",
      "Prices shown are retail estimates. Contractor pricing may vary. We'll confirm availability and final pricing within 24 hours.",
      "SUBMIT QUOTE REQUEST",
      "CANCEL",
    ]);
    const inputs = await modal(page)
      .locator("input")
      .evaluateAll((els) => (els as HTMLInputElement[]).map((e) => [e.type, e.required, e.placeholder, e.value]));
    expect(inputs).toEqual([
      ["text", true, "", ""],
      ["text", false, "", ""],
      ["email", true, "", ""],
      ["tel", false, "", ""],
      ["text", false, "Job site address", ""],
      ["date", false, "", ""],
      ["text", false, "Special instructions", ""],
    ]);
    const box = (await modal(page).boundingBox())!;
    expect([box.x, box.width, box.height]).toEqual([400, 640, 810]);
  });

  test("closes by CANCEL and backdrop, not by clicking inside or Escape; values survive", async ({ page }) => {
    await openModal(page);
    await field(page, "name").fill("Test Person");
    await field(page, "date").fill("2027-02-15");
    await modalTitle(page).click();
    await modal(page).getByText("YOUR ITEMS", { exact: true }).click();
    await page.keyboard.press("Escape");
    await page.waitForTimeout(300);
    await expect(modalTitle(page)).toBeVisible();

    await button(page, "CANCEL").click();
    await expect(modalTitle(page)).toHaveCount(0);
    await expect(barCount(page)).toHaveText("2 ITEMS IN QUOTE");
    await button(page, "REVIEW QUOTE").click();
    await expect(field(page, "name")).toHaveValue("Test Person");

    await page.mouse.click(20, 450);
    await expect(modalTitle(page)).toHaveCount(0);

    // Another category keeps the values too, a reload does not.
    await page.getByRole("link", { name: "Drywall (18)" }).click();
    await expect(heading(page)).toHaveText("DRYWALL");
    await button(page, "REVIEW QUOTE").click();
    await expect(field(page, "name")).toHaveValue("Test Person");
    await expect(field(page, "date")).toHaveValue("2027-02-15");
    await page.reload();
    await expect(barCount(page)).toHaveText("2 ITEMS IN QUOTE");
    await expect(modalTitle(page)).toHaveCount(0);
    await button(page, "REVIEW QUOTE").click();
    await expect(field(page, "name")).toHaveValue("");
  });

  test("stays open on browser back; a drag that ends on the backdrop closes it", async ({ page }) => {
    await open(page);
    await next(page).click();
    await expect(pageText(page)).toHaveText(/^Page 2 /);
    await add(page, "BRBEDFORD");
    await button(page, "REVIEW QUOTE").click();
    await page.goBack();
    await expect(pageText(page)).toHaveText(/^Page 1 /);
    await expect(modalTitle(page)).toBeVisible();
    const title = (await modalTitle(page).boundingBox())!;
    await page.mouse.move(title.x + 20, title.y + 10);
    await page.mouse.down();
    await page.mouse.move(5, 400);
    await page.mouse.up();
    await expect(modalTitle(page)).toHaveCount(0);
  });

  test("browser validation blocks submitting", async ({ page }) => {
    let requests = 0;
    await page.route("**/api/quote", (r) => {
      requests++;
      return r.fulfill({ json: { ok: true } });
    });
    await openModal(page);
    const submit = button(page, "SUBMIT QUOTE REQUEST");
    const validity = (name: "name" | "email") =>
      field(page, name).evaluate((e: HTMLInputElement) => [
        e.validity.valueMissing,
        e.validity.typeMismatch,
        document.activeElement === e,
      ]);
    await submit.click();
    expect(await validity("name")).toEqual([true, false, true]);
    await field(page, "name").fill("Test Person");
    await submit.click();
    expect(await validity("email")).toEqual([true, false, true]);
    await field(page, "email").fill("not-an-email");
    await submit.click();
    expect(await validity("email")).toEqual([false, true, true]);
    await expect(modalTitle(page)).toBeVisible();
    expect(requests).toBe(0);
    await field(page, "email").fill("a@b"); // good enough for the browser
    await field(page, "email").press("Enter");
    await expect(page.getByText("QUOTE REQUESTED", { exact: true })).toBeVisible();
    expect(requests).toBe(1);
  });
});

test.describe("submit", () => {
  const fillRequired = async (page: Page) => {
    await field(page, "name").fill("Test Person");
    await field(page, "email").fill("test@example.com");
  };

  test("success: payload, success screen, cart cleared", async ({ page }) => {
    const sent: { method: string; type?: string; body: string | null }[] = [];
    await page.route("**/api/quote", (r) => {
      const req = r.request();
      sent.push({ method: req.method(), type: req.headers()["content-type"], body: req.postData() });
      return r.fulfill({ json: { ok: true } });
    });
    await openModal(page, "/shop?utm_source=google&utm_medium=cpc");
    await fillRequired(page);
    await field(page, "company").fill("Test & Co");
    await field(page, "phone").fill("555-0100");
    await field(page, "address").fill("1 Test St");
    await field(page, "date").fill("2027-02-15");
    await field(page, "notes").fill('Gate "B" é');
    await button(page, "SUBMIT QUOTE REQUEST").click();

    await expect(page.getByText("QUOTE REQUESTED", { exact: true })).toBeVisible();
    expect(sent).toEqual([
      {
        method: "POST",
        type: "application/json",
        body: JSON.stringify({
          name: "Test Person",
          company: "Test & Co",
          email: "test@example.com",
          phone: "555-0100",
          delivery_address: "1 Test St",
          delivery_date: "2027-02-15",
          notes: 'Gate "B" é',
          items: [
            { sku: "TONGRAVEL", description: "1 Ton Gravel In Bag", qty: 1, unit: "ea", unit_price: 91 },
            { sku: "TONBAGSAND", description: "1 Ton Bag Sand", qty: 2, unit: "ea", unit_price: 74.99 },
          ],
          utm: "source=google;medium=cpc",
        }),
      },
    ]);
    const text = await page.evaluate(() => document.body.innerText.trim().split(/\n+/));
    expect(text).toEqual([
      "QUOTE REQUESTED",
      "We received your quote request. Our team will review it and get back to you within 24 hours with pricing and availability.",
      "NEED IT FASTER? CALL (718) 559-0094",
      "BACK HOME",
    ]);
    expect(await savedQuote(page)).toBeNull();

    await page.getByRole("link", { name: "BACK HOME" }).click();
    await expect(page).toHaveURL("/");
    await page.goto("/shop");
    await expect(skuLabels(page)).toHaveCount(48);
    await expect.poll(() => savedQuote(page)).toEqual([]);
    await expect(barCount(page)).toHaveCount(0);
  });

  test("optional fields are sent empty", async ({ page }) => {
    let body: unknown;
    await page.route("**/api/quote", (r) => {
      body = r.request().postDataJSON();
      return r.fulfill({ json: {} });
    });
    await openModal(page);
    await fillRequired(page);
    await button(page, "SUBMIT QUOTE REQUEST").click();
    await expect(page.getByText("QUOTE REQUESTED", { exact: true })).toBeVisible();
    expect(body).toMatchObject({ company: "", phone: "", delivery_address: "", delivery_date: "", notes: "", utm: "" });
  });

  test("500: message stays after reopening, goes on the next submit", async ({ page }) => {
    await page.route("**/api/quote", (r) => r.fulfill({ status: 500, json: { error: "internal detail" } }));
    await openModal(page);
    await fillRequired(page);
    await button(page, "SUBMIT QUOTE REQUEST").click();
    const error = modal(page).getByText(ERROR, { exact: true });
    await expect(error).toBeVisible();
    expect(await styles(error, "backgroundColor", "color")).toEqual(["rgb(254, 226, 226)", "rgb(220, 38, 38)"]);
    await expect(page.getByText("internal detail")).toHaveCount(0);
    await expect(field(page, "name")).toHaveValue("Test Person");
    expect(await savedQuote(page)).toHaveLength(2);

    await button(page, "CANCEL").click();
    await expect(page.getByText(ERROR)).toHaveCount(0);
    await button(page, "REVIEW QUOTE").click();
    await expect(error).toBeVisible();

    let pending: Route | undefined;
    await page.route("**/api/quote", (r) => {
      pending = r;
    });
    await button(page, "SUBMIT QUOTE REQUEST").click();
    await expect.poll(() => Boolean(pending)).toBe(true);
    await expect(error).toHaveCount(0);
    await expect(button(page, "SUBMIT QUOTE REQUEST")).toBeEnabled(); // no loading state
    await pending!.fulfill({ json: { ok: true } });
    await expect(page.getByText("QUOTE REQUESTED", { exact: true })).toBeVisible();
  });

  test("network failure shows the same message and keeps the cart", async ({ page }) => {
    await page.route("**/api/quote", (r) => r.abort("connectionrefused"));
    await openModal(page);
    await fillRequired(page);
    await button(page, "SUBMIT QUOTE REQUEST").click();
    await expect(modal(page).getByText(ERROR, { exact: true })).toBeVisible();
    await page.reload();
    await expect(barCount(page)).toHaveText("2 ITEMS IN QUOTE");
  });

  // request.* bypasses page routes, hence the skip on live. Saves a row in the quotes table.
  test("clone endpoint validates the request", async ({ request }, testInfo) => {
    test.skip(testInfo.project.name !== "clone", "never send anything to the live business");
    const url = "/api/quote";
    const items = [{ sku: "TEST", description: "e2e test", qty: 1, unit: "ea", unit_price: 1 }];
    const valid = { name: "E2E Test", email: "test@example.com", items, utm: "" };
    const post = async (data: unknown) => {
      const res = await request.post(url, { data, headers: { "Content-Type": "application/json" } });
      return [res.status(), await res.json()];
    };
    const invalid = [400, { error: "Name, email and at least one item are required" }];
    expect(await post(valid)).toEqual([200, { ok: true }]);
    expect(await post({ ...valid, name: undefined })).toEqual(invalid);
    expect(await post({ ...valid, name: "  " })).toEqual(invalid);
    expect(await post({ ...valid, email: "nope" })).toEqual(invalid);
    expect(await post({ ...valid, items: [] })).toEqual(invalid);
    expect(await post({ ...valid, items: [{ sku: "TEST", qty: 0 }] })).toEqual(invalid);
    expect(await post(Buffer.from("{not json"))).toEqual([400, { error: "Invalid JSON" }]);
    expect((await request.get(url)).status()).toBe(405);
  });
});
