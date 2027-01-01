// Compares the clone with the live site: DOM structure, text, geometry, every
// computed style, and pixels.
// Usage: node tests/parity/compare.mjs [cloneUrl] [outDir] [widths, e.g. 1440,375]
// Live captures are cached in outDir; delete it to refresh them.
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { chromium } from "@playwright/test";
import pixelmatch from "pixelmatch";
import { PNG } from "pngjs";

const CLONE = process.argv[2] ?? "http://127.0.0.1:4010";
const LIVE = "https://nylumberbs.com";
const OUT = process.argv[3] ?? "test-results/parity";
mkdirSync(OUT, { recursive: true });

const PAGES = {
  home: "/",
  shop: "/shop",
  "shop-cat": "/shop?category=Roofing&page=2",
  "shop-search": "/shop?search=sand&page=2",
  "shop-empty": "/shop?search=zzzz",
  product: "/product/TONBAGSAND",
  "product-oos": "/product/039725997487",
  queens: "/delivery/queens",
  bronx: "/delivery/bronx",
  notfound: "/nope",
};
const WIDTHS = (process.argv[4] ?? "1440,1024,768,480,375").split(",").map(Number);
const INTERACTIONS = {
  none: null,
  quote: async (page) => {
    for (const n of [0, 0, 1]) await page.getByRole("button", { name: "+ Add to quote" }).nth(n).click();
    await page.getByRole("button", { name: /^One more/ }).first().click();
  },
  modal: async (page) => {
    await INTERACTIONS.quote(page);
    await page.getByRole("button", { name: "REVIEW QUOTE" }).click();
  },
};

function snapshot() {
  const canvas = document.createElement("canvas").getContext("2d", { willReadFrequently: true });
  const cache = new Map();
  const rgba = (c) => {
    if (!cache.has(c)) {
      canvas.clearRect(0, 0, 1, 1);
      canvas.fillStyle = c;
      canvas.fillRect(0, 0, 1, 1);
      cache.set(c, `rgba(${[...canvas.getImageData(0, 0, 1, 1).data]})`);
    }
    return cache.get(c);
  };
  const clean = (prop, v) => {
    if (prop === "font-family") return v.replace(/"/g, "");
    v = v.replace(/(?:rgba?|oklab|oklch|color)\([^()]*\)/g, rgba);
    if (prop === "box-shadow") v = v.replace(/rgba\(0,0,0,0\) 0px 0px 0px 0px(, )?/g, "").replace(/, $/, "") || "none";
    if (prop === "background-image") v = v.replace(/https?:\/\/[^/"]+/g, "").replace(/rgba?\(/g, "rgba(");
    if (prop === "filter") v = v.trim() || "none";
    return v;
  };
  const decode = (v) => {
    try {
      return decodeURIComponent(v);
    } catch {
      return v; // raw SKUs such as "50%OFF" in hrefs
    }
  };
  const SKIP = new Set(["SCRIPT", "STYLE", "NEXT-ROUTE-ANNOUNCER", "TEMPLATE"]);
  const out = [];
  const walk = (el, path) => {
    const cs = getComputedStyle(el);
    const styles = {};
    for (const p of cs) if (!p.startsWith("--")) styles[p] = clean(p, cs.getPropertyValue(p));
    const r = el.getBoundingClientRect();
    out.push({
      path,
      tag: el.tagName,
      text: [...el.childNodes].filter((n) => n.nodeType === 3).map((n) => n.data).join("").replace(/\s+/g, " ").trim(),
      attrs: Object.fromEntries(
        ["href", "src", "alt", "placeholder", "type", "action", "method", "title", "aria-label", "loading", "value"]
          .filter((a) => el.hasAttribute(a))
          .map((a) => [a, decode(el.getAttribute(a))]),
      ),
      rect: [r.x, r.y + scrollY, r.width, r.height].map((n) => Math.round(n * 10) / 10),
      styles,
    });
    let i = 0;
    for (const c of el.children) if (!SKIP.has(c.tagName)) walk(c, `${path}>${c.tagName.toLowerCase()}[${i++}]`);
  };
  const root = [...document.body.children].find((e) => !SKIP.has(e.tagName) && !e.hidden);
  walk(root, "root");
  const bodyStyle = getComputedStyle(document.body);
  return { title: document.title, body: [bodyStyle.backgroundColor, bodyStyle.color, bodyStyle.lineHeight], nodes: out };
}

const browser = await chromium.launch();

async function capture(base, path, width, act) {
  const ctx = await browser.newContext({ viewport: { width, height: 900 }, reducedMotion: "no-preference" });
  await ctx.route(/googletagmanager|doubleclick|googleadservices|google\.com|cloudflareinsights/, (r) => r.abort());
  await ctx.route("**/api/**", (r) => r.abort());
  const page = await ctx.newPage();
  await page.goto(base + path, { waitUntil: "load" });
  await page.evaluate(() => document.fonts.ready);
  await page.evaluate(async () => {
    document.documentElement.style.scrollBehavior = "auto";
    for (let y = 0; y < document.body.scrollHeight; y += 450) {
      scrollTo(0, y);
      await new Promise((r) => setTimeout(r, 60));
    }
    scrollTo(0, 0);
    await Promise.all([...document.images].map((i) => i.complete || new Promise((r) => { i.onload = i.onerror = r; setTimeout(r, 8000); })));
  });
  if (act) await act(page);
  await page.mouse.move(0, 0);
  await page.waitForTimeout(1800);
  const snap = await page.evaluate(snapshot);
  const png = await page.screenshot({ fullPage: true });
  await ctx.close();
  return { snap, png };
}

// Drop values that have no effect on rendering, so only real differences are left.
function effective({ styles: s }) {
  if (s.display === "none") return { display: "none" };
  const out = { ...s };
  for (const side of ["top", "right", "bottom", "left", "inline-start", "inline-end", "block-start", "block-end"])
    if (parseFloat(s[`border-${side}-width`]) === 0) for (const k of ["color", "style"]) delete out[`border-${side}-${k}`];
  if (s["outline-style"] === "none") for (const k of ["color", "width"]) delete out[`outline-${k}`];
  // "span 3 / auto" and "span 3 / span 3" place items identically.
  for (const axis of ["row", "column"]) if (/^(auto|span \d+)$/.test(s[`grid-${axis}-end`])) delete out[`grid-${axis}-end`];
  // Per-property lists that repeat one value.
  for (const k of Object.keys(s).filter((k) => /^(transition|background)-(?!image|property)/.test(k))) {
    const parts = [...new Set(s[k].split(", "))];
    if (parts.length === 1) out[k] = parts[0];
  }
  if (s["background-image"] === "none") delete out["background-position"];
  for (const k of ["justify-self", "align-items"]) out[k] = s[k].replace("flow-", "");
  // Grid and gap values the original leaves on plain blocks.
  if (s.display === "block") for (const k of ["grid-template-columns", "row-gap", "column-gap"]) delete out[k];
  return out;
}

async function captureLive(id, ...args) {
  const file = `${OUT}/${id}-live`;
  if (existsSync(`${file}.json`)) return { snap: JSON.parse(readFileSync(`${file}.json`, "utf8")), png: readFileSync(`${file}.png`) };
  const live = await capture(LIVE, ...args);
  writeFileSync(`${file}.png`, live.png);
  writeFileSync(`${file}.json`, JSON.stringify(live.snap));
  return live;
}

async function compare(name, path, width, act) {
  const id = `${name}-${width}`;
  const [live, clone] = await Promise.all([captureLive(id, path, width, act), capture(CLONE, path, width, act)]);
  const diffs = [];
  if (live.snap.title !== clone.snap.title) diffs.push(`title: ${live.snap.title} | ${clone.snap.title}`);
  if (String(live.snap.body) !== String(clone.snap.body)) diffs.push(`body: ${live.snap.body} | ${clone.snap.body}`);
  const a = live.snap.nodes;
  const b = clone.snap.nodes;
  if (a.length !== b.length) diffs.push(`node count ${a.length} | ${b.length}`);
  for (let i = 0; i < Math.min(a.length, b.length); i++) {
    if (a[i].path !== b[i].path) { diffs.push(`structure diverges: ${a[i].path} | ${b[i].path}`); break; }
    if (a[i].text !== b[i].text) diffs.push(`${a[i].path} text: "${a[i].text}" | "${b[i].text}"`);
    if (JSON.stringify(a[i].attrs) !== JSON.stringify(b[i].attrs)) {
      const keys = new Set([...Object.keys(a[i].attrs), ...Object.keys(b[i].attrs)]);
      for (const k of keys) if (a[i].attrs[k] !== b[i].attrs[k]) diffs.push(`${a[i].path} @${k}: ${a[i].attrs[k]} | ${b[i].attrs[k]}`);
    }
    if (a[i].rect.some((v, k) => Math.abs(v - b[i].rect[k]) > 0.15)) diffs.push(`${a[i].path} rect: ${a[i].rect} | ${b[i].rect}`);
    const [sa, sb] = [effective(a[i]), effective(b[i])];
    for (const p of new Set([...Object.keys(sa), ...Object.keys(sb)]))
      if (sa[p] !== sb[p]) diffs.push(`${a[i].path} ${p}: ${sa[p]} | ${sb[p]}`);
  }
  const [x, y] = [PNG.sync.read(live.png), PNG.sync.read(clone.png)];
  let pixels = -1;
  writeFileSync(`${OUT}/${id}-clone.png`, clone.png);
  if (x.width === y.width && x.height === y.height) {
    const d = new PNG({ width: x.width, height: x.height });
    pixels = pixelmatch(x.data, y.data, d.data, x.width, x.height, { threshold: 0.1 });
    if (pixels) writeFileSync(`${OUT}/${id}-diff.png`, PNG.sync.write(d));
  } else diffs.push(`screenshot size ${x.width}x${x.height} | ${y.width}x${y.height}`);
  writeFileSync(`${OUT}/${id}.txt`, diffs.join("\n"));
  return { id, nodes: a.length, diffs: diffs.length, pixels };
}

const jobs = [];
for (const width of WIDTHS) {
  for (const [name, path] of Object.entries(PAGES)) jobs.push([name, path, width, null]);
  jobs.push(["shop-quote", "/shop", width, INTERACTIONS.quote], ["shop-modal", "/shop", width, INTERACTIONS.modal]);
}
const results = [];
await Promise.all(
  Array.from({ length: 3 }, async () => {
    for (let job; (job = jobs.shift()); ) {
      const r = await compare(...job).catch((e) => ({ id: `${job[0]}-${job[2]}`, error: e.message.split("\n")[0] }));
      results.push(r);
    }
  }),
);
await browser.close();
results.sort((a, b) => a.id.localeCompare(b.id));
console.table(results);
process.exitCode = results.some((r) => r.error || r.diffs || r.pixels) ? 1 : 0;
