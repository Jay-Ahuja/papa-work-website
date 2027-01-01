import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { expect, test } from "@playwright/test";

for (const name of ["DATABASE_URL", "BLOB_STORE_ID", "BLOB_READ_WRITE_TOKEN", "VERCEL"]) process.env[name] = "";
// One database for the file, so its tests run in order.
test.describe.configure({ mode: "serial" });

const load = async () => ({
  session: await import("@/lib/admin/session"),
  backups: await import("@/lib/admin/backups"),
  catalog: await import("@/lib/db/catalog"),
  categories: await import("@/lib/admin/categories"),
  db: await (await import("@/lib/db")).getDb(),
  fields: await import("@/lib/admin/fields"),
  password: await import("@/lib/admin/password"),
  products: await import("@/lib/admin/products"),
  storage: await import("@/lib/storage"),
});
let lib: Awaited<ReturnType<typeof load>>;
test.beforeAll(async () => {
  process.env.DATA_DIR = mkdtempSync(path.join(tmpdir(), "ny-lumber-unit-"));
  lib = await load();
});

const product = (sku: string, categoryId = 1) => ({
  name: sku,
  sku,
  category: { id: categoryId },
  priceCents: 100,
  previousPriceCents: null,
  unit: "ea",
  inStock: true,
  published: true,
  photoUrl: null,
});

test.afterAll(() => rmSync(process.env.DATA_DIR!, { recursive: true, force: true }));

test("prices", () => {
  const { parseCents } = lib.fields;
  for (const [text, cents] of [
    ["12.99", 1299],
    ["12.9", 1290],
    ["12", 1200],
    ["$1,299.50", 129950],
    [" 0.07 ", 7],
    ["1.15", 115],
    ["999999.99", 99999999],
  ] as const)
    expect(parseCents(text), text).toBe(cents);
  for (const text of ["", "abc", "-5", "1.999", "12,50", "1,00", "1e3", "1000000", ".", "5 each"])
    expect(parseCents(text), text).toBeUndefined();
});

test("passwords", async () => {
  const { hashPassword, matchesPassword } = lib.password;
  const hash = await hashPassword("correct horse");
  expect(hash).not.toContain("$");
  expect(await matchesPassword("correct horse", hash)).toBe(true);
  expect(await matchesPassword("Correct horse", hash)).toBe(false);
  for (const broken of ["", "scrypt", "scrypt..", "plain-text", hash.slice(0, -5)])
    expect(await matchesPassword("", broken), broken).toBe(false);
});

test("sessions end after 7 days and when the password changes", () => {
  const { createToken, isValidToken } = lib.session;
  const now = Date.now();
  const day = 24 * 60 * 60 * 1000;
  const token = createToken("hash", now);
  expect(isValidToken(token, "hash", now + 6.9 * day)).toBe(true);
  expect(isValidToken(token, "hash", now + 7.1 * day)).toBe(false);
  expect(isValidToken(token, "other hash", now)).toBe(false);
  expect(isValidToken(token, undefined, now)).toBe(false);
  const [expires, signature] = token.split(".");
  expect(isValidToken(`${Number(expires) + day}.${signature}`, "hash", now)).toBe(false);
  for (const junk of [undefined, "", ".", "1.", `${expires}.`]) expect(isValidToken(junk, "hash", now)).toBe(false);
});

test("the first start loads every original product, and later starts add nothing", async () => {
  const { prepareDatabase } = await import("@/lib/db/schema");
  const count = async () => (await lib.db.query<{ n: number }>(`select count(*)::int as n from products`))[0].n;
  expect(await count()).toBe(1987);
  await lib.db.query(`delete from products where id = 1987`);
  expect(await prepareDatabase(lib.db, () => Promise.reject(new Error("must not load again")))).toBe(0);
  expect(await count()).toBe(1986);
});

test("two products can't get the same SKU, even at the same moment", async () => {
  const results = await Promise.allSettled([
    lib.products.createProduct(product("Same-Sku")),
    lib.products.createProduct(product("SAME-SKU")),
  ]);
  expect(results.map((r) => r.status).sort()).toEqual(["fulfilled", "rejected"]);
  // The database refuses on its own, without the friendlier check before it.
  const insert = `insert into products (sku, name, category_id, unit, price_cents, in_stock, published)
                  values ('same-sku', 'x', 1, 'ea', 1, true, true)`;
  await expect(lib.db.query(insert)).rejects.toMatchObject({ code: "23505" });
});

test("a category with products, even deleted ones, can't be removed", async () => {
  await lib.categories.addCategory("Temporary");
  const { id } = (await lib.categories.listCategories()).find((c) => c.name === "Temporary")!;
  const productId = await lib.products.createProduct(product("IN-TEMP", id));
  await lib.products.deleteProduct(productId);
  await expect(lib.categories.removeCategory(id)).rejects.toThrow("still has products");
  await lib.products.eraseProduct(productId);
  await lib.categories.removeCategory(id);
  await expect(lib.categories.mergeCategory(1, 1)).rejects.toThrow("different category");
});

test("every kind of change makes the shop drop its cached copy, and a refused one doesn't", async () => {
  const { categories, products, backups, catalog } = lib;
  let version = await catalog.catalogVersion();
  const raises = async (what: string, change: () => Promise<unknown>) => {
    const result = await change();
    const next = await catalog.catalogVersion();
    expect(Number(next), what).toBeGreaterThan(Number(version));
    version = next;
    return result;
  };
  const id = (await raises("create", () => products.createProduct(product("VERSION")))) as number;
  const current = (await products.getAdminProduct(id))!;
  await raises("update", () => products.updateProduct(id, current.version, product("VERSION-2")));
  await raises("stock", () => products.setInStock(id, false));
  await raises("draft", () => products.setPublished(id, false));
  await raises("prices", () => products.setPrices(id, 200, 300));
  await raises("delete", () => products.deleteProduct(id));
  await raises("restore", () => products.restoreProduct(id));
  await raises("delete again", () => products.deleteProduct(id));
  await raises("erase", () => products.eraseProduct(id));
  await raises("add category", () => categories.addCategory("V1"));
  const categoryId = async (name: string) => (await categories.listCategories()).find((c) => c.name === name)!.id;
  await raises("rename category", async () => categories.renameCategory(await categoryId("V1"), "V2"));
  await raises("add another", () => categories.addCategory("V3"));
  await raises("merge", async () => categories.mergeCategory(await categoryId("V2"), await categoryId("V3")));
  await raises("remove", async () => categories.removeCategory(await categoryId("V3")));
  const backup = await backups.createBackup("manual");
  await raises("restore backup", () => backups.restoreBackup(backup));

  await expect(products.createProduct(product("TONBAGSAND"))).rejects.toThrow("already used");
  expect(await catalog.catalogVersion()).toBe(version);
  for (const { name } of await backups.listBackups()) await lib.storage.removeFile(`backups/${name}`);
});

test("an original SKU with a double space survives an edit", async () => {
  const [{ id, sku }] = await lib.db.query<{ id: number; sku: string }>(
    `select id, sku from products where sku like '%  %' order by id limit 1`,
  );
  const { version } = (await lib.products.getAdminProduct(id))!;
  await lib.products.updateProduct(id, version, product(lib.fields.cleanText(sku)));
  expect((await lib.products.getAdminProduct(id))!.sku).toBe(sku);
});

test("erasing only works on deleted products", async () => {
  const id = await lib.products.createProduct(product("ALIVE"));
  await lib.products.eraseProduct(id);
  expect(await lib.products.getAdminProduct(id)).toBeDefined();
});

test("backups older than 30 days are removed, and other files are never read", async () => {
  const old = "2020-01-01T00-00-00-000Z.daily.json";
  await lib.storage.saveFile(`backups/${old}`, "{}", "application/json");
  const recent = await lib.backups.createBackup("daily");
  await lib.backups.removeOldBackups();
  expect((await lib.backups.listBackups()).map((b) => b.name)).toEqual([recent]);
  for (const name of ["../db/PG_VERSION", "..", "", `../backups/${recent}`])
    expect(await lib.backups.readBackup(name), name).toBeUndefined();
});

test("a failed restore changes nothing", async () => {
  const name = "2026-12-31T00-00-00-000Z.manual.json";
  const tables = {
    categories: [{ id: 1, name: "A" }],
    products: [{ id: 1, sku: "broken" }],
    sku_redirects: [],
    category_redirects: [],
  };
  await lib.storage.saveFile(`backups/${name}`, JSON.stringify({ format: 1, tables }), "application/json");
  const before = await lib.categories.listCategories();
  await expect(lib.backups.restoreBackup(name)).rejects.toThrow();
  expect(await lib.categories.listCategories()).toEqual(before);
});
