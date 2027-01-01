import type { Locator, Page } from "@playwright/test";
import { expect, test } from "./fixtures";

/**
 * Product pages, delivery pages, 404s, the shared header, cross-page journeys and metadata.
 * All expected values were recorded from https://nylumberbs.com on 2027-01-01, not from the clone.
 */

type ProductRow = [sku: string, name: string, category: string, price: string, badge: boolean, image: string];
interface Region {
  slug: string;
  name: string;
  h1: string;
  body: string;
  banner: string;
  areas: string[];
  nearby: string[];
}

// sku, name, category, price, in stock, image
const PRODUCTS: ProductRow[] = [
  ["TONBAGSAND", "1 Ton Bag Sand", "Brick, Block & Sand", "74.99", true, "/media/ae57fce7fe53e385a60bf06e34ecb6fe62b87a07578085a5e6f47766ad49a8c5.jpg"],
  ["yrdgravel", "1/2 Yard Gravel", "Brick, Block & Sand", "40.00", true, "/media/c9e015e607446c4792e9d7e3aa567898e9fe3e872dcd51800899ef74017559bb.jpg"],
  ["LOOSESAND.5", "1/2 Yard Sand", "Brick, Block & Sand", "30.00", true, "/media/8ee377d0fcf7a6a372f29f93eef68399526620d95f54a7ce33f20824c91e28fc.jpg"],
  ["4X8X18 HOLLOW", "4x8x18 Hollow Block", "Brick, Block & Sand", "2.49", true, "/media/1aaa6f9c85e28150831640b093e2ebbb58ac7e9841db1793c41af86623daba88.jpg"],
  ["sf-208  size 8.5", "Work Safaty Boot8.5", "Cleaning & Safety", "32.00", false, "/media/a5e7c6d5f6a2372fcdf95132028d89f3a4989abc44f095a226ac54007ec06dc0.jpg"],
  ["X778742.142", "Safety Rope W/ Blue Tracer", "Cleaning & Safety", "199.99", false, "/media/a5e7c6d5f6a2372fcdf95132028d89f3a4989abc44f095a226ac54007ec06dc0.jpg"],
  ["344 12938 42860 4", "Vinyl Glove Pouder Free", "Cleaning & Safety", "10.99", true, "/media/a5e7c6d5f6a2372fcdf95132028d89f3a4989abc44f095a226ac54007ec06dc0.jpg"],
  ["A-71 GLACIER BLEND", "Nitterhouse Brick A-71", "Brick, Block & Sand", "1.59", true, "/media/1aaa6f9c85e28150831640b093e2ebbb58ac7e9841db1793c41af86623daba88.jpg"],
  ["3.0MM", "3.0mm Tile Leveling Clips", "Tools & Trowels", "9.99", true, "/media/822ab120c60cd1f8ee94fc8e60f06270933dfd43853d737f6404c6859bb61580.jpg"],
  ["sf-20  STEEL oE size", "Work Safty Boot 9.5", "Tools & Trowels", "32.00", false, "/media/8bc778929b4714463da26bb83061c989481f7fa98279598d5929e6f50741904c.jpg"],
  ["049448727995", "7\" Rafter Angle Square", "Brick, Block & Sand", "15.99", true, "/media/1aaa6f9c85e28150831640b093e2ebbb58ac7e9841db1793c41af86623daba88.jpg"],
  ["BS001", "Bluestone 4'x2x12\"", "Brick, Block & Sand", "80.00", true, "/media/1aaa6f9c85e28150831640b093e2ebbb58ac7e9841db1793c41af86623daba88.jpg"],
  ["4X4X18SOLIDBLOCK", "4x8x18 Solid Block 100%conrete", "Brick, Block & Sand", "2.89", true, "/media/1aaa6f9c85e28150831640b093e2ebbb58ac7e9841db1793c41af86623daba88.jpg"],
  ["R4X4-2IN FOAM", "Insulation4x4 -2in Sheet", "Insulation", "24.49", true, "/media/26f93dc36372a60ffc6a81699e1c1f8e09ef16011623d5554c19cc89aa712b11.jpg"],
  ["copping12x3x4x36", "Copping Stone 12x3x4x36", "Brick, Block & Sand", "45.00", false, "/media/1aaa6f9c85e28150831640b093e2ebbb58ac7e9841db1793c41af86623daba88.jpg"],
  ["ezwall", "Ez-Wall Mastic 28oz", "Hardware & Misc", "16.99", true, "/media/cf79c5c9e3f703f67f2ae4c1c6dbfde9ed6e6db804efbd1ba47ce98537701fdb.jpg"],
];

const REGIONS: Region[] = [
  {
    slug: "queens",
    name: "Queens",
    h1: "LUMBER & BUILDING MATERIALS DELIVERED ACROSS QUEENS",
    body: "Our yard is on Atlantic Ave in Richmond Hill — for most Queens jobsites we're the closest lumber yard that delivers. Call an order in before noon and same-day delivery is usually on the table. Framing packages, drywall, roofing, concrete, and hardware, straight to the curb or backyard.",
    banner: "Same-day delivery available on orders called in before 12PM. Free delivery on orders $500+.",
    areas: ["Richmond Hill", "Jamaica", "Ozone Park", "South Ozone Park", "Woodhaven", "Kew Gardens", "Forest Hills", "Rego Park", "Howard Beach", "Ridgewood", "Jackson Heights", "Elmhurst", "Corona", "Flushing", "Astoria", "Long Island City"],
    nearby: ["brooklyn", "bronx", "manhattan", "staten-island"],
  },
  {
    slug: "brooklyn",
    name: "Brooklyn",
    h1: "BUILDING MATERIALS DELIVERED TO BROOKLYN JOBSITES",
    body: "Brooklyn renovation work moves fast, and waiting on a supplier kills the schedule. We load lumber, drywall, roofing, and masonry at our Queens yard and run it over the border daily — one delivery, one invoice, and a real person on the phone at (718) 559-0094.",
    banner: "Daily runs into Brooklyn — most orders deliver next business day; same-day often possible for nearby neighborhoods. Free delivery on orders $500+.",
    areas: ["East New York", "Bushwick", "Williamsburg", "Greenpoint", "Bedford-Stuyvesant", "Crown Heights", "Flatbush", "Canarsie", "Brownsville", "Bay Ridge", "Sunset Park", "Park Slope", "Cypress Hills", "Sheepshead Bay"],
    nearby: ["queens", "bronx", "manhattan", "staten-island"],
  },
  {
    slug: "bronx",
    name: "The Bronx",
    h1: "LUMBER & SUPPLY DELIVERY TO THE BRONX",
    body: "From Hunts Point industrial jobs to Riverdale renovations, we truck framing lumber, sheathing, drywall, and roofing to Bronx jobsites on scheduled runs. Send the material list, we quote it delivered — contractor Net-30 accounts available.",
    banner: "Scheduled delivery to all Bronx neighborhoods, typically next business day. Free delivery on orders $500+.",
    areas: ["Mott Haven", "Hunts Point", "Fordham", "Tremont", "Morris Park", "Throggs Neck", "Pelham Bay", "Riverdale", "Kingsbridge", "Soundview"],
    nearby: ["queens", "brooklyn", "manhattan", "staten-island"],
  },
  {
    slug: "manhattan",
    name: "Manhattan",
    h1: "JOBSITE DELIVERY FOR MANHATTAN CONTRACTORS",
    body: "Manhattan deliveries are their own trade — tight curb windows, freight elevators, and buildings with rules. We schedule to your window, wrap and stage material for fast unloading, and confirm before the truck rolls. Drywall, lumber, compound, and hardware without the borough headache.",
    banner: "Scheduled deliveries with confirmed time windows — tell us the building's rules and we work inside them.",
    areas: ["Harlem", "Washington Heights", "Upper West Side", "Upper East Side", "Midtown", "Hell's Kitchen", "Chelsea", "Gramercy", "Lower East Side", "Tribeca", "Financial District"],
    nearby: ["queens", "brooklyn", "bronx", "staten-island"],
  },
  {
    slug: "staten-island",
    name: "Staten Island",
    h1: "BUILDING MATERIALS DELIVERED TO STATEN ISLAND",
    body: "Staten Island builders shouldn't have to cross the bridge for a yard that delivers. We schedule Staten Island runs for framing packages, roofing, siding, and masonry — call it in and it shows up at the jobsite.",
    banner: "Scheduled delivery runs — plan a day ahead. Free delivery on orders $500+.",
    areas: ["St. George", "Stapleton", "Port Richmond", "West Brighton", "New Dorp", "Great Kills", "Eltingville", "Tottenville", "Annadale"],
    nearby: ["queens", "brooklyn", "bronx", "manhattan"],
  },
  {
    slug: "long-island",
    name: "Long Island",
    h1: "LUMBER DELIVERY ACROSS NASSAU & SUFFOLK",
    body: "From Valley Stream to Smithtown, Long Island crews use us to skip the yard run: framing lumber, PT, plywood, roofing, and drywall delivered to the driveway or the backyard, stacked where you want it.",
    banner: "Nassau: typically next business day. Suffolk: scheduled runs — call to lock a date. Free delivery on orders $500+.",
    areas: ["Valley Stream", "Hempstead", "Freeport", "Long Beach", "Levittown", "Hicksville", "Massapequa", "Babylon", "Bay Shore", "Islip", "Huntington", "Smithtown"],
    nearby: ["queens", "brooklyn", "bronx", "manhattan"],
  },
  {
    slug: "new-jersey",
    name: "New Jersey",
    h1: "BUILDING MATERIALS DELIVERED TO NORTH & CENTRAL NJ",
    body: "We run trucks over the bridges for New Jersey contractors — Bergen and Hudson County jobs are a short hop from our Queens yard. Full material packages quoted delivered, one invoice, Net-30 for contractor accounts.",
    banner: "Scheduled NJ runs — call a day ahead to lock your window.",
    areas: ["Jersey City", "Hoboken", "Newark", "Elizabeth", "Paterson", "Hackensack", "Fort Lee", "Bayonne", "Union", "Edison", "New Brunswick", "Perth Amboy"],
    nearby: ["queens", "brooklyn", "bronx", "manhattan"],
  },
  {
    slug: "westchester",
    name: "Westchester",
    h1: "LUMBER & SUPPLY DELIVERY TO WESTCHESTER COUNTY",
    body: "Southern Westchester is an easy run from our yard — Yonkers, Mount Vernon, and New Rochelle crews get lumber, drywall, roofing, and masonry delivered on scheduled routes without the drive down to Queens.",
    banner: "Scheduled delivery to southern Westchester — call to set a date.",
    areas: ["Yonkers", "Mount Vernon", "New Rochelle", "White Plains", "Scarsdale", "Port Chester", "Tarrytown", "Ossining"],
    nearby: ["queens", "brooklyn", "bronx", "manhattan"],
  },
];

const SITE = "https://nylumberbs.com";
const SITE_NAME = "NY Lumber & Building Supply";
const LEGAL_NAME = "New York Lumber & Building Materials";
const DEFAULT_TITLE = `${SITE_NAME} — Lumber Yard in Richmond Hill, Queens | Jobsite Delivery`;
const PHONE = "(718) 559-0094";
const TEL = "tel:+17185590094";
const ICON_BYTES = {
  "favicon.ico": 2983,
  "favicon-16x16.png": 755,
  "favicon-32x32.png": 2188,
  "apple-touch-icon.png": 38028,
  "logo-web.png": 43537,
};
/** Width in px of a sample string at 100px; a fallback font would give other numbers. */
const GLYPH_WIDTHS = {
  "400 Barlow": 1244,
  "500 Barlow": 1261,
  "600 Barlow": 1276,
  "700 Barlow": 1294,
  "800 Barlow": 1312,
  "400 Bebas Neue": 972,
  "400 JetBrains Mono": 1620,
  "700 JetBrains Mono": 1620,
  "800 JetBrains Mono": 1620,
};
const CATEGORIES = [
  "Lumber & Studs",
  "Plywood & OSB",
  "Roofing",
  "Drywall",
  "Concrete & Masonry",
  "Insulation",
  "Fasteners & Hardware",
  "Electrical",
  "Plumbing",
  "Doors & Windows",
  "Siding",
  "Tools & Safety",
];

const ADDRESS = {
  "@type": "PostalAddress",
  streetAddress: "109-11 Atlantic Ave",
  addressLocality: "Richmond Hill",
  addressRegion: "NY",
  postalCode: "11418",
  addressCountry: "US",
};

const jsonLd = (page: Page) =>
  page
    .locator('script[type="application/ld+json"]')
    .evaluateAll((els) => els.map((el) => JSON.parse(el.textContent ?? "")));

const categoryHref = (c: string) => `/shop?category=${encodeURIComponent(c)}`;
const productPath = (sku: string) => `/product/${encodeURIComponent(sku)}`;
const pathOf = (page: Page) => page.url().replace(new URL(page.url()).origin, "");
/** What a browser shows for a string: runs of spaces collapse. */
const shown = (s: string) => s.replace(/ +/g, " ");
const nav = (page: Page) => page.locator("nav").first();
const navLink = (page: Page, name: string) => nav(page).getByText(name, { exact: true });
const searchBox = (page: Page) => nav(page).locator('input[name="search"]');
const addButtons = (page: Page) => page.getByRole("button", { name: "+ Add to quote" });
const linkList = (links: Locator) =>
  links.evaluateAll((els) => els.map((a) => [(a.textContent ?? "").trim(), a.getAttribute("href")]));

/** Clicking a Next link before React has attached is always a full page load, so wait for that first. */
async function hydrated(target: Locator) {
  await expect
    .poll(() => target.evaluate((el) => Object.keys(el).some((k) => k.startsWith("__reactProps$"))), {
      message: "element is hydrated",
    })
    .toBe(true);
}

/** Clicks, waits for the new URL and says whether the window survived (client) or was replaced (full). */
async function follow(page: Page, target: Locator, path: string): Promise<"client" | "full"> {
  await hydrated(target);
  await page.evaluate(() => Object.assign(window, { __marker: true }));
  await target.click();
  await expect.poll(() => pathOf(page)).toBe(path);
  await page.waitForLoadState("load");
  return (await page.evaluate(() => "__marker" in window)) ? "client" : "full";
}

// ---------------------------------------------------------------- product pages

test.describe("product pages", () => {
  for (const [sku, name, category, price, inStock, image] of PRODUCTS) {
    test(`${sku}: content, badge, price and links`, async ({ page }) => {
      const res = await page.goto(productPath(sku));
      expect(res?.status()).toBe(200);

      await expect(page.locator("h1")).toHaveText(name);
      const badge = inStock ? "IN STOCK" : "CALL FOR AVAILABILITY";
      const text = (await page.locator("nav ~ *").allInnerTexts()).join("\n");
      expect(text.split(/\n+/)).toEqual([
        `Products / ${category} / ${name}`,
        badge,
        category.toUpperCase(),
        name,
        `SKU: ${shown(sku)}`,
        `$${price}`,
        "PER EA · CONTRACTOR PRICING AVAILABLE",
        "Delivered to your jobsite across Queens, Brooklyn, NYC, Long Island & NJ. Free delivery on orders $500+. Net-30 contractor accounts available.",
        "ADD TO QUOTE",
        `Call ${PHONE}`,
        `${LEGAL_NAME} · 109-11 Atlantic Ave, Richmond Hill, NY 11418 · Mon-Sat 6AM-6PM`,
      ]);
      // green when in stock, red when not
      await expect(page.getByText(badge, { exact: true })).toHaveCSS(
        "background-color",
        inStock ? "rgb(22, 163, 74)" : "rgb(220, 38, 38)",
      );

      expect(await linkList(page.locator("nav ~ * a"))).toEqual([
        ["Products", "/shop"],
        [category, categoryHref(category)],
        ["ADD TO QUOTE", `/shop?search=${encodeURIComponent(sku)}`],
        [`Call ${PHONE}`, TEL],
      ]);

      const photo = page.getByRole("img", { name, exact: true });
      await expect(photo).toHaveAttribute("src", image);
      await expect.poll(() => photo.evaluate((i: HTMLImageElement) => [i.naturalWidth, i.naturalHeight])).toEqual([800, 600]);

      await expect(page).toHaveTitle(`${name} — $${price}/ea | Jobsite Delivery — ${SITE_NAME}`);
      await expect(page.locator('link[rel="canonical"]')).toHaveAttribute("href", SITE + productPath(sku));
    });
  }

  // space, double space + lowercase + dot, dot, lowercase, quotes in the name, "%" in the name
  for (const sku of ["4X8X18 HOLLOW", "sf-208  size 8.5", "LOOSESAND.5", "ezwall", "BS001", "4X4X18SOLIDBLOCK"]) {
    test(`${sku}: ADD TO QUOTE finds exactly this product and it can be added`, async ({ page }) => {
      const [, name, , price] = PRODUCTS.find((p) => p[0] === sku)!;
      await page.goto(productPath(sku));
      const kind = await follow(
        page,
        page.getByRole("link", { name: "ADD TO QUOTE" }),
        `/shop?search=${encodeURIComponent(sku)}`,
      );
      expect(kind).toBe("client");
      expect(await page.locator("h1").textContent()).toBe(`SEARCH: "${sku}"`);
      // nothing is in the quote until it is added here
      await expect(page.getByText("REVIEW QUOTE")).toHaveCount(0);
      await expect(addButtons(page)).toHaveCount(1);
      await addButtons(page).click();
      await expect(page.getByText("1 ITEM IN QUOTE")).toBeVisible();
      await expect(page.getByText(`EST. $${price}`)).toBeVisible();
      await expect(addButtons(page)).toHaveCount(0);

      await page.getByRole("button", { name: "REVIEW QUOTE" }).click();
      await expect(page.getByText("REQUEST A QUOTE", { exact: true })).toBeVisible();
      await expect(page.getByText(`${shown(sku)} · 1 ea`)).toBeVisible();
      const stored = await page.evaluate(() => JSON.parse(sessionStorage.getItem("nyl_quote")!));
      expect(stored).toEqual([{ sku, description: name, qty: 1, unit: "ea", unit_price: Number(price) }]);
    });
  }

  test("a card for a SKU with spaces opens the encoded product URL", async ({ page }) => {
    await page.goto("/shop?search=4X8X18%20HOLLOW");
    const kind = await follow(page, page.getByText("4x8x18 Hollow Block", { exact: true }), "/product/4X8X18%20HOLLOW");
    expect(kind).toBe("client");
    await expect(page.locator("h1")).toHaveText("4x8x18 Hollow Block");
  });

  test("query strings are ignored and a trailing slash redirects", async ({ page }) => {
    await page.goto("/product/LOOSESAND.5/?utm_source=x");
    expect(pathOf(page)).toBe("/product/LOOSESAND.5?utm_source=x");
    await expect(page.locator("h1")).toHaveText("1/2 Yard Sand");
  });
});

// --------------------------------------------------------------- delivery pages

test.describe("delivery pages", () => {
  for (const r of REGIONS) {
    test(`${r.slug}: content, links and metadata`, async ({ page }) => {
      const res = await page.goto(`/delivery/${r.slug}`);
      expect(res?.status()).toBe(200);
      const upper = r.name.toUpperCase();
      const sections = page.locator("section");
      await expect(sections).toHaveCount(5);

      expect((await sections.nth(0).innerText()).split(/\n+/)).toEqual([
        `DELIVERY AREA · ${upper}`,
        r.h1,
        r.body,
        `CALL ${PHONE}`,
        "Browse Products & Request a Quote",
      ]);
      await expect(page.locator("h1")).toHaveText(r.h1);
      expect(await linkList(sections.nth(0).locator("a"))).toEqual([
        [`CALL ${PHONE}`, TEL],
        ["Browse Products & Request a Quote", "/shop"],
      ]);
      await expect(page.locator("section:first-of-type + div")).toHaveText(r.banner);

      expect(await page.locator("h2").allTextContents()).toEqual([
        `JOBSITES WE COVER IN ${upper}`,
        `WHAT WE DELIVER TO ${upper}`,
        "HOW DELIVERY WORKS",
        `MATERIALS FOR YOUR NEXT ${upper} JOB?`,
      ]);
      expect(await sections.nth(1).locator("span").allTextContents()).toEqual(r.areas);
      await expect(sections.nth(1).locator("p")).toHaveText(
        "Don't see your neighborhood? Call us — if the truck can get there, we deliver there.",
      );
      expect(await linkList(sections.nth(2).locator("a"))).toEqual(CATEGORIES.map((c) => [`${c} →`, categoryHref(c)]));
      expect((await sections.nth(3).innerText()).split(/\n+/)).toEqual([
        "HOW DELIVERY WORKS",
        "1",
        "Send the list",
        `Call ${PHONE} or build a quote on the shop page. We confirm stock and price the same day.`,
        "2",
        "Pick the window",
        "Tell us the jobsite address and when the crew needs it. We schedule the truck.",
        "3",
        "Keep working",
        "Material lands where you want it — curb, driveway, or backyard. One invoice, Net-30 for accounts.",
      ]);
      await expect(sections.nth(4).locator("p")).toHaveText(
        "One call, one delivery, done. Contractor Net-30 accounts open in minutes.",
      );
      expect(await linkList(sections.nth(4).locator("a"))).toEqual([[`CALL ${PHONE}`, TEL]]);

      const nearby = r.nearby.map((slug) => REGIONS.find((x) => x.slug === slug)!);
      const footer = page.locator("footer");
      expect(await footer.textContent()).toBe(
        `${LEGAL_NAME} · 109-11 Atlantic Ave, Richmond Hill, NY 11418 · Mon-Sat 6AM-6PM · nylumberbs.com · ${nearby.map((n) => `${n.name} delivery`).join(" · ")}`,
      );
      expect(await linkList(footer.locator("a"))).toEqual([
        ["nylumberbs.com", "/"],
        ...nearby.map((n) => [`${n.name} delivery`, `/delivery/${n.slug}`]),
      ]);

      await expect(page).toHaveTitle(`${r.name} Lumber & Building Materials Delivery — ${SITE_NAME}`);
      await expect(page.locator('meta[name="description"]')).toHaveAttribute(
        "content",
        `${r.body.slice(0, 150)}… Call ${PHONE} for contractor pricing and jobsite delivery in ${r.name}.`,
      );
      await expect(page.locator('link[rel="canonical"]')).toHaveAttribute("href", `${SITE}/delivery/${r.slug}`);
      const ld = await jsonLd(page);
      expect(ld).toHaveLength(2);
      expect(ld[1]).toEqual({
        "@context": "https://schema.org",
        "@type": "Service",
        serviceType: "Building materials jobsite delivery",
        areaServed: r.areas.map((a) => ({ "@type": "Place", name: `${a}, ${r.name}` })),
        provider: { "@type": "HardwareStore", name: LEGAL_NAME, telephone: "+17185590094", address: ADDRESS },
      });
    });
  }
});

// ------------------------------------------------------------------------- 404s

test.describe("not found", () => {
  const missing: [string, string][] = [
    ["unknown route", "/nope-xyz"],
    ["/product without a SKU", "/product"],
    ["unknown SKU", "/product/NOPE-1"],
    ["wrong-case SKU (real: LOOSESAND.5)", "/product/loosesand.5"],
    ["wrong-case SKU (real: ezwall)", "/product/EZWALL"],
    ["SKU with a trailing space", "/product/TONBAGSAND%20"],
    ["SKU with + for a space", "/product/4X8X18+HOLLOW"],
    ["extra segment after a SKU", "/product/TONBAGSAND/x"],
    ["/delivery without a region", "/delivery"],
    ["unknown region", "/delivery/nowhere"],
    // The clone on macOS answered 200 to the first wrong-case request for a region after a server start and
    // 404 from then on, so only the first run against a fresh server can catch that.
    ["wrong-case region", "/delivery/Westchester"],
  ];
  for (const [label, path] of missing) {
    test(`${label}: ${path}`, async ({ page }) => {
      const res = await page.goto(path);
      expect(res?.status()).toBe(404);
      await expect(page.locator("h1")).toHaveText("404");
      await expect(page.locator("h2")).toHaveText("This page could not be found.");
      // bare page: no header, links or pictures
      expect((await page.locator("body").innerText()).split(/\n+/)).toEqual(["404", "This page could not be found."]);
      await expect(page.locator("nav, a, img")).toHaveCount(0);
      await expect(page.locator('meta[name="robots"][content="noindex"]')).toHaveCount(1);
    });
  }

  // Live answers 520, which is Cloudflare's own error page, so only "an error status" is comparable.
  for (const path of ["/product/%E0%A4%A", "/delivery/%E0%A4%A", "/%E0%A4%A"]) {
    test(`malformed percent-encoding is an error: ${path}`, async ({ request }) => {
      const res = await request.get(path);
      expect(res.status()).toBeGreaterThanOrEqual(400);
      expect(await res.text()).not.toContain("SKU:");
    });
  }
});

// ----------------------------------------------------------------------- header

test.describe("header on inner pages", () => {
  for (const path of ["/product/TONBAGSAND", "/delivery/queens"]) {
    test(`desktop links on ${path}`, async ({ page }) => {
      await page.goto(path);
      await expect(nav(page).getByRole("link", { name: SITE_NAME })).toHaveAttribute("href", "/");
      const visible = nav(page).locator("a:visible");
      expect(await linkList(visible)).toEqual([
        ["", "/"],
        ["Shop", "/shop"],
        ["Services", "/#services"],
        ["Delivery", "/#delivery"],
        ["Contact", "/#contact"],
        ["GET A QUOTE", "/shop"],
      ]);
      await expect(searchBox(page)).toBeVisible();
      await expect(searchBox(page)).toHaveAttribute("placeholder", "Search products...");
      for (const text of ["109-11 Atlantic Ave, Richmond Hill", "Mon-Sat 6AM-6PM"])
        await expect(page.getByText(text, { exact: true })).toBeVisible();
    });
  }

  for (const [label, id] of [
    ["Services", "services"],
    ["Delivery", "delivery"],
    ["Contact", "contact"],
  ]) {
    test(`${label} lands on the landing page's #${id} section`, async ({ page }) => {
      await page.goto("/product/TONBAGSAND");
      expect(await follow(page, navLink(page, label), `/#${id}`)).toBe("full");
      const top = () => page.locator(`#${id}`).evaluate((el) => Math.abs(el.getBoundingClientRect().top));
      await expect.poll(top).toBeLessThan(2);
      expect(await page.evaluate(() => scrollY)).toBeGreaterThan(1000);
    });
  }

  test("search is a full page load to /shop, by button or Enter", async ({ page }) => {
    await page.goto("/delivery/queens");
    await page.evaluate(() => Object.assign(window, { __marker: true }));
    await searchBox(page).fill("plywood");
    await page.getByRole("button", { name: "SEARCH" }).click();
    await page.waitForURL("**/shop?search=plywood");
    await expect(page.locator("h1")).toHaveText('SEARCH: "plywood"');
    expect(await page.evaluate(() => "__marker" in window)).toBe(false);
    await expect(searchBox(page)).toHaveValue("");

    await page.goto("/product/TONBAGSAND");
    await searchBox(page).fill("a&b #1");
    await searchBox(page).press("Enter");
    await page.waitForURL("**/shop?search=a%26b+%231");
    await expect(page.locator("h1")).toHaveText('SEARCH: "a&b #1"');
    await expect(page.getByText("NO PRODUCTS FOUND")).toBeVisible();
  });

  test("an empty search shows every product", async ({ page }) => {
    await page.goto("/product/TONBAGSAND");
    await page.getByRole("button", { name: "SEARCH" }).click();
    await page.waitForURL("**/shop?search=");
    await expect(page.locator("h1")).toHaveText("ALL PRODUCTS");
  });

  test("the nav bar sticks to the top while the info bar scrolls away", async ({ page }) => {
    await page.goto("/delivery/queens");
    const top = () => nav(page).evaluate((el) => Math.round(el.getBoundingClientRect().top));
    expect(await top()).toBe(31);
    await expect(nav(page)).toHaveCSS("height", "72px");
    await page.evaluate(() => scrollTo(0, 600));
    await expect.poll(top).toBe(0);
    await expect(nav(page)).toBeInViewport({ ratio: 1 });
    await expect(page.getByText("Mon-Sat 6AM-6PM", { exact: true })).not.toBeInViewport();
    await page.evaluate(() => scrollTo(0, 0));
    await expect.poll(top).toBe(31);
  });

  test.describe("at 375px", () => {
    test.use({ viewport: { width: 375, height: 667 } });
    for (const path of ["/product/TONBAGSAND", "/delivery/queens"]) {
      test(`CALL and QUOTE replace search and links on ${path}`, async ({ page }) => {
        await page.goto(path);
        expect(await linkList(nav(page).locator("a:visible"))).toEqual([
          ["", "/"],
          ["📞 CALL", TEL],
          ["QUOTE", "/shop"],
        ]);
        await expect(searchBox(page)).toBeHidden();
        await expect(page.getByRole("button", { name: "SEARCH" })).toBeHidden();
        await expect(page.getByText("109-11 Atlantic Ave, Richmond Hill", { exact: true })).toBeVisible();
        expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(375);
        await page.evaluate(() => scrollTo(0, 300));
        await expect.poll(() => nav(page).evaluate((el) => el.getBoundingClientRect().top)).toBe(0);
        await expect(nav(page)).toHaveCSS("height", "60px");

        expect(await follow(page, nav(page).getByRole("link", { name: "QUOTE", exact: true }), "/shop")).toBe("full");
        await expect(page.locator("h1")).toHaveText("ALL PRODUCTS");
      });
    }
  });

  test("the mobile header starts at 768px and ends at 769px", async ({ page }) => {
    await page.setViewportSize({ width: 768, height: 900 });
    await page.goto("/product/TONBAGSAND");
    await expect(searchBox(page)).toBeHidden();
    await expect(nav(page).getByText("📞 CALL")).toBeVisible();
    await page.setViewportSize({ width: 769, height: 900 });
    await expect(searchBox(page)).toBeVisible();
    await expect(nav(page).getByText("📞 CALL")).toBeHidden();
  });
});

// --------------------------------------------------------------------- journeys

test.describe("client-side or full-page navigation", () => {
  const links: [from: string, label: string, target: (p: Page) => Locator, to: string, kind: "client" | "full"][] = [
    ["/product/TONBAGSAND", "breadcrumb Products", (p) => p.locator("nav ~ *").getByRole("link", { name: "Products" }), "/shop", "client"],
    [
      "/product/TONBAGSAND",
      "breadcrumb category",
      (p) => p.getByRole("link", { name: "Brick, Block & Sand" }),
      "/shop?category=Brick%2C%20Block%20%26%20Sand",
      "client",
    ],
    ["/product/TONBAGSAND", "info bar Products", (p) => p.getByRole("link", { name: "Products", exact: true }).first(), "/shop", "full"],
    ["/product/TONBAGSAND", "logo", (p) => nav(p).getByRole("link", { name: SITE_NAME }), "/", "full"],
    ["/product/TONBAGSAND", "nav Shop", (p) => navLink(p, "Shop"), "/shop", "full"],
    ["/product/TONBAGSAND", "nav GET A QUOTE", (p) => navLink(p, "GET A QUOTE"), "/shop", "full"],
    ["/delivery/queens", "hero Browse Products", (p) => p.getByRole("link", { name: "Browse Products & Request a Quote" }), "/shop", "client"],
    ["/delivery/queens", "category", (p) => p.getByRole("link", { name: "Lumber & Studs →" }), categoryHref("Lumber & Studs"), "client"],
    ["/delivery/queens", "nearby region", (p) => p.getByRole("link", { name: "Brooklyn delivery" }), "/delivery/brooklyn", "client"],
    ["/delivery/queens", "footer home", (p) => p.getByRole("link", { name: "nylumberbs.com" }), "/", "client"],
    ["/", "category tile", (p) => p.locator(`a[href="${categoryHref("Roofing")}"]`).first(), "/shop?category=Roofing", "full"],
    ["/", "footer category", (p) => p.locator("footer").getByRole("link", { name: "Roofing" }), "/shop?category=Roofing", "full"],
    ["/shop", "product card", (p) => p.getByText("1 Ton Bag Sand", { exact: true }), "/product/TONBAGSAND", "client"],
    ["/shop", "category filter", (p) => p.getByRole("link", { name: /^Roofing \(/ }), "/shop?category=Roofing", "client"],
  ];
  for (const [from, label, target, to, kind] of links) {
    test(`${from} ${label} -> ${to} is ${kind}`, async ({ page }) => {
      await page.goto(from);
      expect(await follow(page, target(page), to)).toBe(kind);
      await expect.poll(() => page.evaluate(() => scrollY)).toBe(0);
    });
  }
});

test.describe("journeys", () => {
  test("landing -> category tile -> product -> ADD TO QUOTE -> add -> review", async ({ page }) => {
    await page.goto("/");
    expect(await follow(page, page.locator('a[href="/shop?category=Roofing"]').first(), "/shop?category=Roofing")).toBe("full");
    await expect(page.locator("h1")).toHaveText("ROOFING");

    const card = page.getByText("Flashing Cap 10feet Galv", { exact: true });
    expect(await follow(page, card, "/product/FLASHING%200010FT")).toBe("client");
    await expect(page.locator("h1")).toHaveText("Flashing Cap 10feet Galv");
    const price = (await page.getByText(/^\$\d+\.\d\d$/).innerText()).slice(1);

    const addToQuote = page.getByRole("link", { name: "ADD TO QUOTE" });
    expect(await follow(page, addToQuote, "/shop?search=FLASHING%200010FT")).toBe("client");
    await expect(page.locator("h1")).toHaveText('SEARCH: "FLASHING 0010FT"');
    await addButtons(page).click();
    await page.getByRole("button", { name: "One more Flashing Cap 10feet Galv" }).click();
    const total = `EST. $${(Number(price) * 2).toFixed(2)}`;
    await expect(page.getByText(total)).toBeVisible();

    // the quote survives a full page load through the header
    expect(await follow(page, navLink(page, "GET A QUOTE"), "/shop")).toBe("full");
    await expect(page.getByText("1 ITEM IN QUOTE")).toBeVisible();
    await page.getByRole("button", { name: "REVIEW QUOTE" }).click();
    await expect(page.getByText("FLASHING 0010FT · 2 ea")).toBeVisible();
    await expect(page.getByText(`1 ITEM · ${total}`)).toBeVisible();
    await expect(page.getByRole("button", { name: "SUBMIT QUOTE REQUEST" })).toBeVisible();
    await page.getByRole("button", { name: "CANCEL" }).click();
    await expect(page.getByRole("button", { name: "SUBMIT QUOTE REQUEST" })).toHaveCount(0);
  });

  test("delivery footer region -> category -> back -> forward", async ({ page }) => {
    await page.goto("/delivery/queens");
    await page.evaluate(() => Object.assign(window, { __journey: true }));
    await follow(page, page.getByRole("link", { name: "Staten Island delivery" }), "/delivery/staten-island");
    const heading = page.locator("h1");
    await expect(heading).toHaveText(REGIONS.find((r) => r.slug === "staten-island")!.h1);

    const category = page.getByRole("link", { name: "Siding →" });
    await category.scrollIntoViewIfNeeded();
    const scrolled = await page.evaluate(() => scrollY);
    await follow(page, category, "/shop?category=Siding");
    await expect(heading).toHaveText("SIDING");
    // scrolling is smooth: going back mid-animation makes the restored position a race on both sites
    await expect.poll(() => page.evaluate(() => scrollY)).toBe(0);

    await page.goBack();
    await expect.poll(() => pathOf(page)).toBe("/delivery/staten-island");
    await expect(heading).toHaveText(REGIONS.find((r) => r.slug === "staten-island")!.h1);
    await expect.poll(() => page.evaluate(() => scrollY)).toBe(scrolled);
    await expect(page).toHaveTitle(/^Staten Island /);

    await page.goForward();
    await expect.poll(() => pathOf(page)).toBe("/shop?category=Siding");
    await expect(heading).toHaveText("SIDING");
    await expect(page).toHaveTitle(/^Siding /);

    await page.goBack();
    await page.goBack();
    await expect(heading).toHaveText(REGIONS[0].h1);
    // all of it happened without one page load
    expect(await page.evaluate(() => "__journey" in window)).toBe(true);
  });
});

// --------------------------------------------------------------------- metadata

const SHARE_TITLE = `${SITE_NAME} — Materials Delivered to Your Jobsite`;
const SHARE_DESCRIPTION =
  "Lumber, drywall, roofing, concrete, hardware — delivered to jobsites across NY, Long Island, and NJ. One call, one delivery, done.";

/** Every named meta tag except google-site-verification, which the clone leaves out on purpose. */
const metaTags = (page: Page) =>
  page
    .locator("meta[name], meta[property]")
    .evaluateAll((els) =>
      Object.fromEntries(
        els
          .map((el) => [el.getAttribute("name") ?? el.getAttribute("property"), el.getAttribute("content")])
          .filter(([name]) => name !== "google-site-verification"),
      ),
    );

test.describe("metadata", () => {
  const pages: [path: string, title: string, description: string, canonical: string][] = [
    [
      "/",
      `${SITE_NAME} — Materials Delivered`,
      "Building materials delivered to your jobsite across NY, Long Island, and NJ.",
      SITE,
    ],
    [
      "/shop",
      `Products & Contractor Pricing — ${SITE_NAME}`,
      "Browse lumber, drywall, roofing, concrete, and all building materials. Request a quote for contractor pricing with jobsite delivery.",
      `${SITE}/shop`,
    ],
    [
      "/shop?category=Roofing",
      `Roofing — Contractor Prices & Jobsite Delivery — ${SITE_NAME}`,
      `Roofing in stock at our Richmond Hill, Queens yard. Contractor pricing, delivered to jobsites across NYC, Long Island, and NJ. Call ${PHONE}.`,
      `${SITE}/shop?category=Roofing`,
    ],
    [
      productPath("sf-208  size 8.5"),
      `Work Safaty Boot8.5 — $32.00/ea | Jobsite Delivery — ${SITE_NAME}`,
      `Work Safaty Boot8.5 in stock at our Richmond Hill, Queens yard — $32.00 per ea. Delivered to jobsites across NYC, Long Island & NJ. Call ${PHONE}.`,
      `${SITE}/product/sf-208%20%20size%208.5`,
    ],
    [
      "/delivery/queens",
      `Queens Lumber & Building Materials Delivery — ${SITE_NAME}`,
      `${REGIONS[0].body.slice(0, 150)}… Call ${PHONE} for contractor pricing and jobsite delivery in Queens.`,
      `${SITE}/delivery/queens`,
    ],
  ];
  for (const [path, title, description, canonical] of pages) {
    test(`title, canonical, robots, og and twitter tags on ${path}`, async ({ page }) => {
      await page.goto(path);
      await expect(page).toHaveTitle(title);
      await expect(page.locator("html")).toHaveAttribute("lang", "en");
      await expect(page.locator('link[rel="canonical"]')).toHaveAttribute("href", canonical);
      // share tags are the same on every page
      expect(await metaTags(page)).toEqual({
        viewport: "width=device-width, initial-scale=1",
        description,
        keywords:
          "lumber yard Queens,building supply Richmond Hill,lumber delivery NYC,building materials delivered,drywall delivery,contractor supply Queens NY",
        robots: "index, follow",
        "og:title": SHARE_TITLE,
        "og:description": SHARE_DESCRIPTION,
        "og:url": SITE,
        "og:site_name": SITE_NAME,
        "og:locale": "en_US",
        "og:image": `${SITE}/logo-web.png`,
        "og:image:width": "512",
        "og:image:height": "512",
        "og:image:alt": SITE_NAME,
        "og:type": "website",
        "twitter:card": "summary_large_image",
        "twitter:title": SHARE_TITLE,
        "twitter:description": SHARE_DESCRIPTION,
        "twitter:image": `${SITE}/logo-web.png`,
        "twitter:image:alt": SITE_NAME,
        "twitter:image:width": "512",
        "twitter:image:height": "512",
      });
      expect((await jsonLd(page))[0]).toEqual({
        "@context": "https://schema.org",
        "@type": "HardwareStore",
        name: LEGAL_NAME,
        alternateName: SITE_NAME,
        url: SITE,
        image: `${SITE}/logo-web.png`,
        telephone: "+17185590094",
        priceRange: "$$",
        sameAs: ["https://www.instagram.com/ny.lumber.building.supply/"],
        address: ADDRESS,
        openingHoursSpecification: [
          {
            "@type": "OpeningHoursSpecification",
            dayOfWeek: ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"],
            opens: "06:00",
            closes: "18:00",
          },
        ],
        areaServed: REGIONS.map((r) => (r.slug === "westchester" ? "Westchester County" : r.name)),
      });
    });
  }

  for (const sku of ["TONBAGSAND", "sf-208  size 8.5"]) {
    test(`product JSON-LD for ${sku}`, async ({ page }) => {
      const [, name, category, price, inStock, image] = PRODUCTS.find((p) => p[0] === sku)!;
      await page.goto(productPath(sku));
      const ld = await jsonLd(page);
      expect(ld).toHaveLength(2);
      expect(ld[1]).toEqual({
        "@context": "https://schema.org",
        "@type": "Product",
        name,
        sku,
        image: SITE + image,
        description: `${name} — ${category} available for jobsite delivery across NYC, Long Island and New Jersey.`,
        category,
        offers: {
          "@type": "Offer",
          url: `${SITE}/product/${sku}`, // live leaves the SKU unencoded here
          priceCurrency: "USD",
          price,
          availability: `https://schema.org/${inStock ? "InStock" : "OutOfStock"}`,
          itemCondition: "https://schema.org/NewCondition",
          seller: { "@type": "HardwareStore", name: LEGAL_NAME },
        },
      });
    });
  }

  test("declared icons", async ({ page }) => {
    await page.goto("/product/TONBAGSAND");
    const icons = await page
      .locator('link[rel="icon"], link[rel="apple-touch-icon"]')
      .evaluateAll((els) =>
        els.map((el) => [el.getAttribute("rel"), el.getAttribute("href")?.split("?")[0], el.getAttribute("sizes")]),
      );
    expect(icons.sort()).toEqual([
      ["apple-touch-icon", "/apple-touch-icon.png", null],
      ["icon", "/favicon-16x16.png", "16x16"],
      ["icon", "/favicon-32x32.png", "32x32"],
      ["icon", "/favicon.ico", "256x256"],
      ["icon", "/favicon.ico", "any"],
    ]);
  });

  test("icon and share image files", async ({ request }) => {
    const sizes: Record<string, number> = {};
    for (const file of ["favicon.ico", "favicon-16x16.png", "favicon-32x32.png", "apple-touch-icon.png", "logo-web.png"]) {
      const res = await request.get(`/${file}`);
      expect(res.status()).toBe(200);
      sizes[file] = (await res.body()).length;
    }
    expect(sizes).toEqual(ICON_BYTES);
  });

  test("sitemap lists the same pages with the same priorities", async ({ request }) => {
    const xml = await (await request.get("/sitemap.xml")).text();
    const entries = [...xml.matchAll(/<url>([\s\S]*?)<\/url>/g)].map(([, u]) => {
      const field = (tag: string) => u.match(new RegExp(`<${tag}>(.*?)</${tag}>`))?.[1];
      return { loc: field("loc")!, freq: field("changefreq"), priority: field("priority") };
    });
    const kinds: Record<string, number> = {};
    for (const { loc, freq, priority } of entries) {
      const kind = loc.slice(SITE.length).match(/^\/(shop\?category|[a-z]*)/)![0];
      const key = `${kind} ${freq} ${priority}`;
      kinds[key] = (kinds[key] ?? 0) + 1;
    }
    expect(kinds).toEqual({
      "/ weekly 1": 1,
      "/shop daily 0.9": 1,
      "/delivery monthly 0.8": 8,
      "/shop?category weekly 0.7": 19,
      "/product weekly 0.6": 1987,
    });
  });
});

// ------------------------------------------------------------- fonts and images

test.describe("fonts and images", () => {
  const BARLOW = ["Barlow 400", "Barlow 500", "Barlow 600", "Barlow 700"];
  const pages: [path: string, fonts: string[], images: number][] = [
    ["/", [...BARLOW, "Barlow 800", "Bebas Neue 400", "JetBrains Mono 700", "JetBrains Mono 800"], 20],
    ["/product/TONBAGSAND", [...BARLOW, "Bebas Neue 400", "JetBrains Mono 400", "JetBrains Mono 700"], 2],
    ["/delivery/queens", [...BARLOW, "Barlow 800", "Bebas Neue 400", "JetBrains Mono 700"], 1],
  ];
  for (const [path, fonts, images] of pages) {
    test(`${path} loads the same font faces and image sizes`, async ({ page }) => {
      await page.goto(path);
      const loaded = () =>
        page.evaluate(() =>
          [...document.fonts]
            .filter((f) => f.status === "loaded")
            .map((f) => `${f.family.replace(/["']/g, "")} ${f.weight}`)
            .sort(),
        );
      await expect.poll(loaded).toEqual(fonts);

      const sizes = () =>
        page.evaluate(() => {
          for (const img of document.images) img.loading = "eager";
          return [...document.images].map((i) => `${i.src.includes("/logo-web.png")} ${i.naturalWidth}x${i.naturalHeight}`);
        });
      await expect.poll(async () => (await sizes()).length).toBe(images);
      await expect
        .poll(async () => (await sizes()).every((s) => s === "true 200x200" || s === "false 800x600"), { timeout: 15_000 })
        .toBe(true);
    });
  }

  test("text is drawn with the real fonts: glyph widths match", async ({ page }) => {
    await page.goto("/delivery/queens");
    const widths = await page.evaluate(async (faces) => {
      const ctx = document.createElement("canvas").getContext("2d")!;
      const out: Record<string, number> = {};
      for (const face of faces) {
        const [, weight, family] = face.match(/^(\d+) (.*)$/)!;
        ctx.font = `${weight} 100px "${family}", serif`;
        await document.fonts.load(ctx.font);
        ctx.font = `${weight} 100px "${family}", serif`;
        out[face] = Math.round(ctx.measureText("Lumber & Drywall 2x4 $74.99").width);
      }
      return out;
    }, Object.keys(GLYPH_WIDTHS));
    expect(widths).toEqual(GLYPH_WIDTHS);
  });
});
