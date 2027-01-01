import { getDb } from "@/lib/db";
import { changeCatalog } from "@/lib/db/catalog";
import type { Queryable } from "@/lib/db/schema";
import { findOrCreateCategory } from "./categories";
import { cleanText, type ProductInput, UserError } from "./fields";

export const ADMIN_PAGE_SIZE = 50;

export interface AdminProduct {
  id: number;
  sku: string;
  name: string;
  categoryId: number;
  category: string;
  unit: string;
  priceCents: number;
  previousPriceCents: number | null;
  inStock: boolean;
  published: boolean;
  photoUrl: string | null;
  deletedAt: Date | null;
  /** Changes on every save: stops one open form overwriting another's changes. */
  version: string;
}

const COLUMNS = `p.id, p.sku, p.name, p.category_id as "categoryId", c.name as category, p.unit,
  p.price_cents as "priceCents", p.previous_price_cents as "previousPriceCents", p.in_stock as "inStock",
  p.published, p.photo_url as "photoUrl", p.deleted_at as "deletedAt", p.updated_at::text as version`;
const FROM = `from products p join categories c on c.id = p.category_id`;

export const SHOW = ["all", "in-stock", "call", "sale", "drafts", "shared-photo", "no-photo"] as const;
export type Show = (typeof SHOW)[number];

const SHOW_SQL: Record<Show, string> = {
  all: "true",
  "in-stock": "p.in_stock",
  call: "not p.in_stock",
  sale: "p.previous_price_cents is not null",
  drafts: "not p.published",
  "shared-photo": `p.photo_url in (
    select photo_url from products where deleted_at is null group by photo_url having count(*) > 1)`,
  "no-photo": "p.photo_url is null",
};

export interface ProductFilter {
  search: string;
  categoryId?: number;
  show: Show;
  page: number;
}

export async function listProducts(filter: ProductFilter) {
  const db = await getDb();
  const where = `p.deleted_at is null and ${SHOW_SQL[filter.show]}
    and ($1::int is null or p.category_id = $1)
    and ($2 = '' or position(lower($2) in lower(p.name)) > 0 or position(lower($2) in lower(p.sku)) > 0)`;
  const params = [filter.categoryId ?? null, filter.search];
  const [{ total }] = await db.query<{ total: number }>(`select count(*)::int as total ${FROM} where ${where}`, params);
  const pages = Math.max(1, Math.ceil(total / ADMIN_PAGE_SIZE));
  const page = Math.min(Math.max(1, filter.page), pages);
  const products = await db.query<AdminProduct>(
    `select ${COLUMNS} ${FROM} where ${where}
     order by lower(c.name), lower(p.name), p.id limit ${ADMIN_PAGE_SIZE} offset $3`,
    [...params, (page - 1) * ADMIN_PAGE_SIZE],
  );
  return { products, total, page, pages };
}

export async function listDeletedProducts(): Promise<AdminProduct[]> {
  const db = await getDb();
  return db.query<AdminProduct>(
    `select ${COLUMNS} ${FROM} where p.deleted_at is not null order by p.deleted_at desc, p.id`,
  );
}

export async function getAdminProduct(id: number): Promise<AdminProduct | undefined> {
  const db = await getDb();
  return (await db.query<AdminProduct>(`select ${COLUMNS} ${FROM} where p.id = $1`, [id]))[0];
}

async function checkSku(tx: Queryable, sku: string, exceptId: number | null) {
  const [taken] = await tx.query<{ name: string }>(
    `select name from products where lower(sku) = lower($1) and deleted_at is null and id is distinct from $2::int`,
    [sku, exceptId],
  );
  if (taken) throw new UserError(`This SKU is already used by ${taken.name}.`, "sku");
}

/** Two people saving at the same moment get past the checks; the database still refuses. */
function explainConflict(error: unknown): never {
  const { code } = error as { code?: string };
  if (code === "23505") throw new UserError("This SKU is already used by another product.", "sku");
  if (code === "23503") throw new UserError("That category no longer exists. Reload the page.", "category");
  throw error;
}

export interface SavedProduct extends ProductInput {
  photoUrl: string | null;
}

async function resolveCategory(tx: Queryable, category: ProductInput["category"]): Promise<number> {
  return "create" in category ? findOrCreateCategory(tx, category.create) : category.id;
}

export async function createProduct(p: SavedProduct): Promise<number> {
  return changeCatalog(async (tx) => {
    await checkSku(tx, p.sku, null);
    const categoryId = await resolveCategory(tx, p.category);
    const [{ id }] = await tx.query<{ id: number }>(
      `insert into products (sku, name, category_id, unit, price_cents, previous_price_cents, in_stock, published, photo_url)
         values ($1, $2, $3, $4, $5, $6, $7, $8, $9) returning id`,
      [p.sku, p.name, categoryId, p.unit, p.priceCents, p.previousPriceCents, p.inStock, p.published, p.photoUrl],
    );
    await tx.query(`delete from sku_redirects where old_sku = $1`, [p.sku]);
    return id;
  }).catch(explainConflict);
}

export async function updateProduct(id: number, version: string, p: SavedProduct): Promise<void> {
  await changeCatalog(async (tx) => {
    const [current] = await tx.query<{ sku: string; version: string; deleted: boolean }>(
      `select sku, updated_at::text as version, deleted_at is not null as deleted from products where id = $1 for update`,
      [id],
    );
    if (!current || current.deleted) throw new UserError("This product has been deleted, so it can't be saved.");
    if (current.version !== version)
      throw new UserError(
        "This product was changed somewhere else after you opened it. Reload the page to see the latest version, then make your change again.",
      );
    // Two original SKUs contain double spaces, which the form tidies away: not a change of SKU.
    const sku = cleanText(current.sku) === p.sku ? current.sku : p.sku;
    await checkSku(tx, sku, id);
    const categoryId = await resolveCategory(tx, p.category);
    await tx.query(
      `update products set sku = $2, name = $3, category_id = $4, unit = $5, price_cents = $6,
           previous_price_cents = $7, in_stock = $8, published = $9, photo_url = $10, updated_at = clock_timestamp()
         where id = $1`,
      [id, sku, p.name, categoryId, p.unit, p.priceCents, p.previousPriceCents, p.inStock, p.published, p.photoUrl],
    );
    if (current.sku !== sku) {
      await tx.query(`delete from sku_redirects where old_sku = $1`, [sku]);
      await tx.query(
        `insert into sku_redirects (old_sku, product_id) values ($1, $2)
           on conflict (old_sku) do update set product_id = excluded.product_id`,
        [current.sku, id],
      );
    }
  }).catch(explainConflict);
}

export async function setInStock(id: number, inStock: boolean): Promise<void> {
  await changeCatalog((tx) =>
    tx.query(`update products set in_stock = $2, updated_at = clock_timestamp() where id = $1 and deleted_at is null`, [
      id,
      inStock,
    ]),
  );
}

export async function setPublished(id: number, published: boolean): Promise<void> {
  await changeCatalog((tx) =>
    tx.query(
      `update products set published = $2, updated_at = clock_timestamp() where id = $1 and deleted_at is null`,
      [id, published],
    ),
  );
}

export async function setPrices(id: number, priceCents: number, previousPriceCents: number | null): Promise<void> {
  await changeCatalog((tx) =>
    tx.query(
      `update products set price_cents = $2, previous_price_cents = $3, updated_at = clock_timestamp()
       where id = $1 and deleted_at is null`,
      [id, priceCents, previousPriceCents],
    ),
  );
}

export async function deleteProduct(id: number): Promise<void> {
  await changeCatalog((tx) =>
    tx.query(
      `update products set deleted_at = now(), updated_at = clock_timestamp() where id = $1 and deleted_at is null`,
      [id],
    ),
  );
}

export async function restoreProduct(id: number): Promise<void> {
  await changeCatalog(async (tx) => {
    const [product] = await tx.query<{ sku: string }>(
      `select sku from products where id = $1 and deleted_at is not null for update`,
      [id],
    );
    if (!product) return; // already restored or erased
    await checkSku(tx, product.sku, id);
    await tx.query(`update products set deleted_at = null, updated_at = clock_timestamp() where id = $1`, [id]);
  }).catch(explainConflict);
}

/** Only products that are already in Deleted can be erased. */
export async function eraseProduct(id: number): Promise<void> {
  await changeCatalog((tx) => tx.query(`delete from products where id = $1 and deleted_at is not null`, [id]));
}

export interface Photo {
  url: string;
  /** One of the products that use it. */
  name: string;
  count: number;
}

export async function searchPhotos(search: string): Promise<Photo[]> {
  const db = await getDb();
  return db.query<Photo>(
    `select photo_url as url, min(name) as name, count(*)::int as count from products
     where photo_url is not null and deleted_at is null
       and ($1 = '' or position(lower($1) in lower(name)) > 0 or position(lower($1) in lower(sku)) > 0)
     group by photo_url order by min(lower(name)) limit 60`,
    [search],
  );
}

export async function countPhotoUses(url: string, exceptId: number | null): Promise<number> {
  const db = await getDb();
  const [{ uses }] = await db.query<{ uses: number }>(
    `select count(*)::int as uses from products where photo_url = $1 and deleted_at is null and id is distinct from $2::int`,
    [url, exceptId],
  );
  return uses;
}

export async function isKnownPhoto(url: string): Promise<boolean> {
  const db = await getDb();
  return (await db.query(`select 1 from products where photo_url = $1 limit 1`, [url])).length > 0;
}
