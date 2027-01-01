import type { Locator, Page } from "@playwright/test";
import { expect, test } from "./fixtures";

/** Landing page `/`. Every expectation below was observed on the live site. */

const PHONE = "(718) 559-0094";
const TEL = "tel:+17185590094";
const MAILTO = "mailto:info@nylumber.com";

const shopCategory = (name: string) => `/shop?category=${encodeURIComponent(name)}`;

const header = (page: Page) => page.locator("nav").first();
const searchInput = (page: Page) => page.getByPlaceholder("Search products, categories, SKUs...");
const searchButton = (page: Page) => page.getByRole("button", { name: "SEARCH", exact: true });
const tiles = (page: Page) => page.locator("#categories [data-stagger-item]");
const cards = (page: Page) => page.locator("#products [data-stagger-item]");
const whyUs = (page: Page) => page.locator("section").filter({ hasText: "NOT A BIG BOX" });
const relativeUrl = (page: Page) => page.url().replace(new URL(page.url()).origin, "");

/** Resolves once the page's own scripts run: the hero intro is over. */
async function openSettled(page: Page) {
  await page.goto("/");
  await expect(page.locator(".hero-cta-wrap")).toHaveCSS("opacity", "1");
}

const styles = (target: Locator, ...props: string[]) =>
  target.evaluate((el, names) => {
    const computed = getComputedStyle(el);
    return Object.fromEntries(names.map((n) => [n, computed.getPropertyValue(n)]));
  }, props);

const hrefs = (links: Locator) => links.evaluateAll((els) => els.map((el) => el.getAttribute("href")));

const median = (values: number[]) => [...values].sort((a, b) => a - b)[Math.floor(values.length / 2)];

type Scroll = { positions: number[]; top: number; hash: string };

/** Clicks an in-page link and records scrollY every frame until it rests. */
async function clickAndTrackScroll(page: Page, link: Locator, target: string): Promise<Scroll> {
  await page.evaluate(() => {
    const w = window as unknown as { __y: number[] };
    w.__y = [scrollY];
    const loop = () => {
      w.__y.push(scrollY);
      requestAnimationFrame(loop);
    };
    requestAnimationFrame(loop);
  });
  await link.click();
  await page.waitForFunction(() => {
    const y = (window as unknown as { __y: number[] }).__y;
    return y.at(-1) !== y[0] && y.length > 20 && y.slice(-20).every((v) => v === y.at(-1));
  });
  return page.evaluate((selector) => {
    const positions = (window as unknown as { __y: number[] }).__y;
    return { positions, top: document.querySelector(selector)!.getBoundingClientRect().top, hash: location.hash };
  }, target);
}

function expectSmoothScroll(scroll: Scroll, target: string) {
  expect(scroll.hash).toBe(target);
  expect(Math.abs(scroll.top)).toBeLessThanOrEqual(1);
  const distinct = [...new Set(scroll.positions)];
  expect(distinct.length, "scroll passes through many intermediate positions").toBeGreaterThan(15);
  const sorted = [...distinct].sort((a, b) => a - b);
  const up = distinct[0] > distinct[distinct.length - 1];
  expect(distinct, "scroll moves in one direction only").toEqual(up ? sorted.reverse() : sorted);
}

test.describe("desktop header", () => {
  test("links, order and targets", async ({ page }) => {
    await page.goto("/");
    const visible = header(page).locator("a:visible");
    await expect(visible).toHaveText(["", "Shop", "Services", "Delivery", "Contact", "GET A QUOTE"]);
    expect(await hrefs(visible)).toEqual(["/", "/shop", "#services", "#delivery", "#contact", "#contact"]);
    await expect(page.getByRole("link", { name: "Products", exact: true })).toHaveAttribute("href", "/shop");
    await expect(page.getByText("109-11 Atlantic Ave, Richmond Hill").first()).toBeVisible();
    await expect(page.getByText("Mon-Sat 6AM-6PM").first()).toBeVisible();
  });

  test("header stays at the top while scrolling", async ({ page }) => {
    await page.goto("/");
    await page.evaluate(() => scrollTo({ top: 2500, behavior: "instant" }));
    await expect.poll(() => header(page).evaluate((el) => el.getBoundingClientRect().top)).toBe(0);
    await expect(header(page)).toBeInViewport();
  });

  for (const [name, target] of [
    ["Services", "#services"],
    ["Delivery", "#delivery"],
    ["Contact", "#contact"],
    ["GET A QUOTE", "#contact"],
  ]) {
    test(`${name} scrolls smoothly to ${target}`, async ({ page }) => {
      await openSettled(page);
      const link = header(page).getByRole("link", { name, exact: true });
      expectSmoothScroll(await clickAndTrackScroll(page, link, target), target);
    });
  }

  test("Shop, top-bar Products and the logo navigate", async ({ page }) => {
    await page.goto("/");
    await header(page).getByRole("link", { name: "Shop", exact: true }).click();
    await page.waitForURL("**/shop");
    await page.goto("/");
    await page.getByRole("link", { name: "Products", exact: true }).click();
    await page.waitForURL("**/shop");
    await page.goto("/#contact");
    await header(page).locator("a").first().click();
    await expect.poll(() => relativeUrl(page)).toBe("/");
    await expect.poll(() => page.evaluate(() => scrollY)).toBe(0);
  });
});

test.describe("search form", () => {
  const cases = [
    { title: "click", term: '2x4 & "ply" 50%+', by: "click", url: "/shop?search=2x4+%26+%22ply%22+50%25%2B" },
    { title: "Enter", term: "drywall", by: "enter", url: "/shop?search=drywall" },
    { title: "empty, click", term: "", by: "click", url: "/shop?search=" },
    { title: "empty, Enter", term: "", by: "enter", url: "/shop?search=" },
  ];
  for (const { title, term, by, url } of cases) {
    test(`submits by ${title}`, async ({ page }) => {
      await page.goto("/");
      await searchInput(page).fill(term);
      if (by === "click") await searchButton(page).click();
      else await searchInput(page).press("Enter");
      await page.waitForURL("**/shop?**");
      expect(relativeUrl(page)).toBe(url);
    });
  }

  test("focus shows the blue border and ring", async ({ page }) => {
    await page.goto("/");
    const input = searchInput(page);
    const props = ["border-top-color", "border-top-width", "border-right-width", "box-shadow", "outline-style"];
    const rest = {
      "border-top-color": "rgb(224, 223, 219)",
      "border-top-width": "2px",
      "border-right-width": "0px",
      "box-shadow": "none",
      "outline-style": "none",
    };
    expect(await styles(input, ...props)).toEqual(rest);
    await input.focus();
    expect(await styles(input, ...props)).toEqual({
      ...rest,
      "border-top-color": "rgb(0, 0, 214)",
      "box-shadow": "rgba(0, 0, 214, 0.12) 0px 0px 0px 3px",
    });
    await input.blur();
    expect(await styles(input, ...props)).toEqual(rest);
  });
});

test.describe("mobile (375px)", () => {
  test.use({ viewport: { width: 375, height: 812 } });

  test("header shows CALL, QUOTE and search on its own row", async ({ page }) => {
    await page.goto("/");
    const nav = header(page);
    const visible = nav.locator("a:visible");
    await expect(visible).toHaveText(["", "📞 CALL", "QUOTE"]);
    expect(await hrefs(visible)).toEqual(["/", TEL, "#contact"]);
    for (const name of ["Shop", "Services", "Delivery", "Contact", "GET A QUOTE"]) {
      await expect(nav.getByText(name, { exact: true })).toBeHidden();
    }
    await expect(page.getByText("Products", { exact: true })).toBeHidden();

    await expect(searchInput(page)).toBeVisible();
    const box = async (target: Locator) => (await target.boundingBox())!;
    const form = await box(page.locator("form").first());
    const quote = await box(visible.nth(2));
    const logo = await box(visible.nth(0));
    expect(form.y).toBeGreaterThanOrEqual(Math.max(quote.y + quote.height, logo.y + logo.height));
    expect(form.x).toBe(16);
    expect(form.width).toBe(343);
    expect(logo.width).toBe(40);
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(375);
  });

  test("QUOTE scrolls to the contact section", async ({ page }) => {
    await openSettled(page);
    const link = header(page).getByRole("link", { name: "QUOTE", exact: true });
    expectSmoothScroll(await clickAndTrackScroll(page, link, "#contact"), "#contact");
  });

  test("search submits", async ({ page }) => {
    await page.goto("/");
    await searchInput(page).fill("stud");
    await searchButton(page).click();
    await page.waitForURL("**/shop?search=stud");
  });

  test("tiles and product cards stack in one column", async ({ page }) => {
    await page.goto("/");
    for (const group of [tiles(page), cards(page)]) {
      const boxes = await group.evaluateAll((els) => els.map((el) => el.getBoundingClientRect().toJSON()));
      for (const box of boxes) expect([box.x, box.width]).toEqual([16, 343]);
    }
  });
});

test.describe("content and link targets", () => {
  test("hero", async ({ page }) => {
    await openSettled(page);
    await expect(page.locator(".hero-eyebrow")).toHaveText("CONTRACTOR-FIRST | NY | LI | NJ");
    await expect(page.getByRole("heading", { level: 1 })).toHaveText(/BUILDING MATERIALS,\s*DELIVERED\./);
    await expect(page.locator(".hero-body")).toContainText("One call, one delivery, done.");
    const ctas = page.locator(".hero-cta-wrap a");
    await expect(ctas).toHaveText(["REQUEST A QUOTE →", PHONE]);
    expect(await hrefs(ctas)).toEqual(["#contact", TEL]);
    for (const promo of ["FREE DELIVERY $500+", "SAME-DAY BEFORE NOON", "CONTRACTOR NET 30"]) {
      await expect(page.getByText(promo, { exact: true })).toBeVisible();
    }
    expectSmoothScroll(await clickAndTrackScroll(page, ctas.first(), "#contact"), "#contact");
  });

  test("the 12 category tiles", async ({ page }) => {
    await page.goto("/");
    const expected = [
      ["Lumber & Studs", "Framing, treated, SPF, Douglas Fir"],
      ["Plywood & OSB", "CDX, sheathing, ZIP System"],
      ["Roofing", "Shingles, felt, ice & water"],
      ["Drywall", "Board, compound, tape, bead"],
      ["Concrete & Masonry", "Quikrete, blocks, rebar"],
      ["Insulation", "Batts, rigid foam, house wrap"],
      ["Doors & Windows", "Interior, exterior, trim"],
      ["Fasteners & Hardware", "Nails, screws, bolts, hangers"],
      ["Siding", "Vinyl, fiber cement, trim coil"],
      ["Tools & Safety", "Power tools, PPE, supplies"],
      ["Plumbing", "Pipe, fittings, valves"],
      ["Electrical", "Wire, panels, switches"],
    ];
    await expect(tiles(page)).toHaveText(expected.map(([name, desc]) => `${name.toUpperCase()}${name}${desc}`));
    expect(await hrefs(tiles(page))).toEqual(expected.map(([name]) => shopCategory(name)));
    await tiles(page).nth(4).click();
    await page.waitForURL("**/shop?category=*");
    expect(relativeUrl(page)).toBe("/shop?category=Concrete%20%26%20Masonry");
  });

  test("top products", async ({ page }) => {
    await page.goto("/");
    const expected = [
      ["LUMBER", "In Stock", "2×4×8 SPF Stud", "ea"],
      ["DRYWALL", "In Stock", '1/2" × 4×8 Drywall Board', "sheet"],
      ["INSULATION", "Popular", "R-13 Fiberglass Batts", "bag"],
      ["PLYWOOD", "In Stock", '7/16" ZIP System Sheathing', "sheet"],
      ["ROOFING", "In Stock", "30yr Architectural Shingles", "bundle"],
      ["CONCRETE", "In Stock", "80lb Quikrete Mix", "bag"],
    ];
    await expect(cards(page)).toHaveText(
      expected.map(([cat, stock, name, unit]) => `${cat}${stock}${name}CALL FOR PRICEper ${unit}GET QUOTE`),
    );
    const links = page.locator("#products a");
    await expect(links).toHaveText(["Browse all & request quote →", ...expected.map(() => "GET QUOTE")]);
    expect(await hrefs(links)).toEqual(Array(7).fill("/shop"));

    // The card has a pointer cursor but only its button is a link.
    await cards(page).first().getByText("2×4×8 SPF Stud").click();
    expect(relativeUrl(page)).toBe("/");
    await links.nth(1).click();
    await page.waitForURL("**/shop");
  });

  test("services and why-us", async ({ page }) => {
    await page.goto("/");
    const rows = page.locator("#services [data-stagger-item]");
    await expect(rows.getByRole("heading")).toHaveText([
      "Jobsite Delivery",
      "Contractor Accounts",
      "Bulk & Package Pricing",
    ]);
    await expect(rows.nth(1)).toContainText("Net 30 terms available");
    await expect(rows.locator("a")).toHaveCount(0);
    await expect(whyUs(page).locator("[data-stagger-item] h3")).toHaveText([
      "Real People",
      "Jobsite Delivery",
      "Contractor Pricing",
      "In-Stock Guarantee",
    ]);
  });

  test("delivery area", async ({ page }) => {
    await openSettled(page);
    const section = page.locator("#delivery");
    for (const area of ["New York City", "Long Island", "New Jersey", "Westchester", "Connecticut"]) {
      await expect(section.getByText(area, { exact: true })).toBeVisible();
    }
    await expect(section.locator("iframe")).toHaveAttribute("src", /^https:\/\/www\.google\.com\/maps\/embed\?pb=/);
    await expect(section.locator("iframe")).toHaveAttribute("loading", "lazy");
    const link = section.getByRole("link", { name: "CHECK AVAILABILITY →" });
    expectSmoothScroll(await clickAndTrackScroll(page, link, "#contact"), "#contact");
  });

  test("contact buttons", async ({ page }) => {
    await page.goto("/");
    const links = page.locator("#contact a");
    await expect(links).toHaveText([PHONE, "EMAIL US"]);
    await expect(links.nth(0)).toHaveAttribute("href", TEL);
    await expect(links.nth(1)).toHaveAttribute("href", MAILTO);
  });

  const regions = {
    Queens: "queens",
    Brooklyn: "brooklyn",
    "The Bronx": "bronx",
    Manhattan: "manhattan",
    "Staten Island": "staten-island",
    "Long Island": "long-island",
    "New Jersey": "new-jersey",
    Westchester: "westchester",
  };
  const footerShop = {
    "Lumber & Studs": "Lumber & Studs",
    "Plywood & OSB": "Plywood & OSB",
    Roofing: "Roofing",
    Drywall: "Drywall",
    Concrete: "Concrete & Masonry",
    Insulation: "Insulation",
    "Doors & Windows": "Doors & Windows",
    "Fasteners & Hardware": "Fasteners & Hardware",
  };

  test("every footer link", async ({ page }) => {
    await openSettled(page);
    const services = ["Jobsite Delivery", "Contractor Accounts", "Bulk Pricing", "Same-Day Delivery", "Custom Orders"];
    const expected = [
      ...Object.entries(footerShop).map(([name, category]) => [name, shopCategory(category)]),
      ...services.map((name) => [name, "#services"]),
      ...Object.entries(regions).map(([name, slug]) => [name, `/delivery/${slug}`]),
      [PHONE, TEL],
      ["info@nylumber.com", MAILTO],
    ];
    const links = page.locator("footer a");
    await expect(links).toHaveText(expected.map(([name]) => name));
    await expect.poll(() => hrefs(links)).toEqual(expected.map(([, href]) => href));

    await links.filter({ hasText: "Custom Orders" }).scrollIntoViewIfNeeded();
    await page.waitForTimeout(1200); // let the smooth scroll to the footer finish
    const link = links.filter({ hasText: "Custom Orders" });
    expectSmoothScroll(await clickAndTrackScroll(page, link, "#services"), "#services");
  });

  test("footer and tile destinations exist", async ({ page, request }) => {
    for (const slug of Object.values(regions)) {
      expect((await request.get(`/delivery/${slug}`)).status(), slug).toBe(200);
    }
    for (const category of Object.values(footerShop)) {
      expect((await request.get(shopCategory(category))).status(), category).toBe(200);
    }
    await page.goto("/");
    await page.locator("footer").getByRole("link", { name: "The Bronx" }).click();
    await page.waitForURL("**/delivery/bronx");
    await expect(page.getByRole("heading", { level: 1 })).toContainText(/bronx/i);
  });
});

/** One sample per animation frame: [time, opacity, translateY, inline opacity]. */
type Sample = [number, number, number, number];
type Samples = Record<string, Sample[]>;

/**
 * Records computed opacity and translateY of every `selector` match on each
 * frame, after all of that frame's animation callbacks have run.
 */
function recordFrames(selector: string) {
  const samples: Record<string, [number, number, number, number][]> = {};
  (window as unknown as { __samples: typeof samples }).__samples = samples;
  const channel = new MessageChannel();
  channel.port1.onmessage = (event) => {
    document.querySelectorAll<HTMLElement>(selector).forEach((el, i) => {
      const computed = getComputedStyle(el);
      const y = new DOMMatrix(computed.transform).m42;
      (samples[i] ??= []).push([event.data, +computed.opacity, y, +(el.style.opacity || 1)]);
    });
  };
  const loop = () => {
    channel.port2.postMessage(performance.now());
    requestAnimationFrame(loop);
  };
  requestAnimationFrame(loop);
}
const readSamples = (page: Page) =>
  page.evaluate(() => (window as unknown as { __samples: Samples }).__samples);

const clamp = (x: number) => Math.min(1, Math.max(0, x));
const outExpo = { at: (x: number) => 1 - 2 ** (-10 * clamp(x)), inverse: (y: number) => -Math.log2(1 - y) / 10 };
const outCubic = { at: (x: number) => 1 - (1 - clamp(x)) ** 3, inverse: (y: number) => 1 - Math.cbrt(1 - y) };

/**
 * Checks one element's samples against an easing curve and returns the moment
 * its animation started, worked out from the curve itself.
 */
function expectCurve(samples: Sample[], ease: typeof outExpo, duration: number, distance: number, name: string) {
  const moving = samples.filter(([, opacity]) => opacity > 0.05 && opacity < 0.97);
  expect(moving.length, `${name}: frames caught mid-animation`).toBeGreaterThan(8);

  // Duration, from how fast progress runs between the first and last third.
  const progress = moving.map(([t, opacity]) => [t, ease.inverse(opacity)]);
  const third = Math.floor(progress.length / 3);
  const early = progress[Math.floor(third / 2)];
  const late = progress[progress.length - 1 - Math.floor(third / 2)];
  const measured = (late[0] - early[0]) / (late[1] - early[1]);
  expect(Math.abs(measured / duration - 1), `${name}: duration ${measured.toFixed(0)}ms`).toBeLessThan(0.15);

  const start = median(progress.map(([t, x]) => t - x * duration));
  const errors = moving.map(([t, opacity]) => Math.abs(opacity - ease.at((t - start) / duration)));
  expect(median(errors), `${name}: easing shape`).toBeLessThan(0.03);
  for (const [, opacity, y] of moving) {
    expect(Math.abs(y - distance * (1 - opacity)), `${name}: translateY follows opacity`).toBeLessThan(0.2);
  }
  const last = samples[samples.length - 1];
  expect([last[1], last[2]], `${name}: end values`).toEqual([1, 0]);
  return start;
}

test.describe("hero intro", () => {
  test("fades and slides in, staggered, with an outExpo curve", async ({ page }) => {
    await page.addInitScript(recordFrames, ".hero-eyebrow, .hero-headline, .hero-body, .hero-cta-wrap");
    await page.goto("/");
    await expect(page.locator(".hero-cta-wrap")).toHaveCSS("opacity", "1");
    await page.waitForTimeout(200);
    const samples = await readSamples(page);

    const parts = [
      { name: "eyebrow", delay: 0, duration: 700, distance: 16 },
      { name: "headline", delay: 200, duration: 900, distance: 24 },
      { name: "body", delay: 600, duration: 700, distance: 16 },
      { name: "cta", delay: 900, duration: 600, distance: 16 },
    ];
    const starts = parts.map(({ name, duration, distance }, i) => {
      expect(samples[i][0][1], `${name} starts invisible`).toBe(0);
      const opacities = samples[i].map(([, opacity]) => opacity);
      expect(opacities, `${name} never fades back`).toEqual([...opacities].sort((a, b) => a - b));
      return expectCurve(samples[i], outExpo, duration, distance, name);
    });
    parts.forEach(({ name, delay }, i) => {
      expect(Math.abs(starts[i] - starts[0] - delay), `${name} offset ${starts[i] - starts[0]}ms`).toBeLessThan(40);
    });
  });
});

test.describe("scroll reveal", () => {
  const offsetY = (target: Locator) => target.evaluate((el) => new DOMMatrix(getComputedStyle(el).transform).m42);
  const jumpTo = (target: Locator) =>
    target.evaluate((el) => el.scrollIntoView({ behavior: "instant", block: "center" }));

  test("blocks wait 24px lower and slide up once, over 0.7s", async ({ page }) => {
    await openSettled(page);
    const reveals = page.locator(".reveal");
    await expect(reveals).toHaveCount(7);

    for (let i = 1; i < 7; i++) {
      const block = reveals.nth(i);
      await expect(block).not.toHaveClass(/\bvisible\b/);
      expect(await offsetY(block)).toBe(24);
      expect(await styles(block, "opacity", "transition-property", "transition-duration")).toEqual({
        opacity: "1",
        "transition-property": "opacity, transform",
        "transition-duration": "0.7s, 0.7s",
      });
    }
    for (let i = 1; i < 7; i++) {
      const block = reveals.nth(i);
      await jumpTo(block);
      await expect(block).toHaveClass(/\bvisible\b/);
      await expect.poll(() => offsetY(block)).toBe(0);
    }
    await page.evaluate(() => scrollTo({ top: 0, behavior: "instant" }));
    await page.waitForTimeout(200);
    await expect(page.locator(".reveal.visible")).toHaveCount(7);
  });

  test("the slide follows the CSS ease curve", async ({ page }) => {
    await openSettled(page);
    const block = page.locator("#contact .reveal");
    // Freeze the transition at fixed times instead of racing it.
    const curve = await block.evaluate(async (el) => {
      el.scrollIntoView({ behavior: "instant", block: "center" });
      while (!el.getAnimations().length) await new Promise(requestAnimationFrame);
      const [slide] = el.getAnimations();
      slide.pause();
      return [0, 175, 350, 525, 699.9].map((time) => {
        slide.currentTime = time;
        return Math.round(new DOMMatrix(getComputedStyle(el).transform).m42 * 100) / 100;
      });
    });
    const expected = [24, 14.19, 4.74, 0.95, 0];
    curve.forEach((y, i) => expect(Math.abs(y - expected[i]), `step ${i}: ${y}px`).toBeLessThan(0.05));
  });

  test("needs 10% of the block in view", async ({ page }) => {
    await openSettled(page);
    const block = page.locator("#contact .reveal");
    const showPixels = (pixels: number) =>
      block.evaluate((el, px) => {
        const top = el.getBoundingClientRect().top + scrollY;
        scrollTo({ top: top - innerHeight + px, behavior: "instant" });
      }, pixels);
    await showPixels(15); // about 5%
    await page.waitForTimeout(300);
    await expect(block).not.toHaveClass(/\bvisible\b/);
    await showPixels(45); // about 15%
    await expect(block).toHaveClass(/\bvisible\b/);
  });
});

test.describe("staggered groups", () => {
  async function play(page: Page, group: Locator, settle = 300) {
    const items = group.locator("[data-stagger-item]");
    const count = await items.count();
    const selector = await group.evaluate((el) => {
      el.setAttribute("data-sampled", "");
      return "[data-sampled] > [data-stagger-item]";
    });
    await page.evaluate(recordFrames, selector);
    await page.waitForTimeout(100);
    await group.evaluate((el) => el.scrollIntoView({ behavior: "instant", block: "center" }));
    await page.waitForTimeout(500 + 50 * count + settle);
    const samples = await readSamples(page);
    return Array.from({ length: count }, (_, i) => samples[i]);
  }

  for (const [name, count] of [
    ["services rows", 3],
    ["why-us columns", 4],
  ] as const) {
    test(`${name} fade in 50ms apart over 500ms`, async ({ page }) => {
      await openSettled(page);
      const section = name === "services rows" ? page.locator("#services") : whyUs(page);
      const group = section.locator("[data-stagger]");
      const samples = await play(page, group);
      expect(samples).toHaveLength(count);

      const starts = samples.map((item, i) => {
        // Shown until the group scrolls into view, then reset to the start values.
        expect(item[0].slice(1, 3)).toEqual([1, 0]);
        const reset = item.findIndex(([, opacity]) => opacity < 1);
        expect(reset, `item ${i} is reset`).toBeGreaterThan(0);
        // The first item is already moving by the next frame; the others wait.
        if (i === 0) expect(item[reset][1]).toBeLessThan(0.4);
        else expect(item[reset].slice(1, 3)).toEqual([0, 20]);
        return expectCurve(item.slice(reset), outCubic, 500, 20, `item ${i}`);
      });
      starts.forEach((start, i) => {
        expect(Math.abs(start - starts[0] - i * 50), `item ${i} offset ${start - starts[0]}ms`).toBeLessThan(25);
      });

      // Plays once: leaving and coming back does not restart it.
      await page.evaluate(() => scrollTo({ top: 0, behavior: "instant" }));
      await page.waitForTimeout(200);
      await group.evaluate((el) => el.scrollIntoView({ behavior: "instant", block: "center" }));
      await page.waitForTimeout(300);
      const all = await readSamples(page);
      expect(all[0].slice(samples[0].length).every(([, opacity, y]) => opacity === 1 && y === 0)).toBe(true);
    });
  }

  for (const [name, count] of [
    ["categories", 12],
    ["products", 6],
  ] as const) {
    test(`${name} stay visually still`, async ({ page }) => {
      await openSettled(page);
      const samples = await play(page, page.locator(`#${name} [data-stagger]`));
      expect(samples).toHaveLength(count);
      for (const item of samples) {
        expect(item.every(([, opacity, y]) => opacity === 1 && y === 0)).toBe(true);
        // The stagger does run on them; the stylesheet overrides it.
        expect(item.some(([, , , inline]) => inline < 0.9)).toBe(true);
      }
    });
  }
});

test.describe("hover", () => {
  test("category tile brightens", async ({ page }) => {
    await openSettled(page);
    for (const index of [0, 5]) {
      const tile = tiles(page).nth(index);
      const image = tile.locator("img");
      await tile.scrollIntoViewIfNeeded();
      await page.mouse.move(2, 300);
      await expect(tile).toHaveCSS("filter", "none");
      await expect(image).toHaveCSS("opacity", "0.35");
      expect(await styles(tile, "transition-property", "transition-duration", "transition-timing-function")).toEqual({
        "transition-property": "all",
        "transition-duration": "0.2s",
        "transition-timing-function": "ease",
      });
      await expect(image).toHaveCSS("transition-duration", "0s");
      await tile.hover();
      await expect(tile).toHaveCSS("filter", "brightness(1.15)");
      await expect(image).toHaveCSS("opacity", "0.5");
      await page.mouse.move(2, 300);
      await expect(tile).toHaveCSS("filter", "none");
      await expect(image).toHaveCSS("opacity", "0.35");
    }
  });

  test("product card lifts with a shadow", async ({ page }) => {
    await openSettled(page);
    const card = cards(page).nth(1);
    // Fully transparent layers paint nothing, so they are left out.
    const shadow = async () =>
      (await styles(card, "box-shadow"))["box-shadow"]
        .split(/,\s*(?=rgba?\()/)
        .filter((layer) => !layer.startsWith("rgba(0, 0, 0, 0) "))
        .join(", ");
    await card.scrollIntoViewIfNeeded();
    await page.mouse.move(2, 300);
    await expect.poll(shadow).toBe("none");
    await expect(card).toHaveCSS("transition-duration", "0.2s");
    await expect(card).toHaveCSS("cursor", "pointer");
    await card.hover();
    await expect.poll(shadow).toBe("rgba(0, 0, 0, 0.08) 0px 8px 32px 0px");
    await expect(card).toHaveCSS("border-top-color", "rgb(224, 223, 219)");
    await expect(card).toHaveCSS("transform", "matrix(1, 0, 0, 1, 0, 0)");
    await page.mouse.move(2, 300);
    await expect.poll(shadow).toMatch(/^(none)?$/);
  });
});
