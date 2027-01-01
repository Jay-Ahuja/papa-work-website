import { createHash } from "node:crypto";
import { unstable_cache } from "next/cache";
import { cache } from "react";
import { DATA_DIR, getDb } from "@/lib/db";
import { catalogVersion } from "@/lib/db/catalog";

/** A published product, as the shop shows it. */
export interface Product {
  sku: string;
  description: string;
  category: string;
  unit: string;
  retail_price: number;
  was_price: number | null;
  in_stock: boolean;
  image_url: string | null;
}

export interface CategoryCount {
  category: string;
  count: number;
}

interface Catalog {
  products: Product[];
  /** Old SKU or category name => the current one. */
  movedSkus: Record<string, string>;
  movedCategories: Record<string, string>;
}

const PAGE_SIZE = 48;

/** Expired after any change, to drop the old copy and refresh the page that made the change. */
export const CATALOG_TAG = "catalog";

// Sorted here and not in SQL: the order matches the original site whatever
// language settings the database has.
const { compare } = new Intl.Collator("en-US");

async function loadCatalog(_version: string): Promise<Catalog> {
  const db = await getDb();
  const [rows, skus, categories] = await Promise.all([
    db.query<Product & { id: number }>(
      `select p.id, p.sku, p.name as description, c.name as category, p.unit,
              p.price_cents / 100.0::float8 as retail_price, p.previous_price_cents / 100.0::float8 as was_price,
              p.in_stock, p.photo_url as image_url
       from products p join categories c on c.id = p.category_id
       where p.published and p.deleted_at is null`,
    ),
    db.query<{ from: string; to: string }>(
      `select r.old_sku as "from", p.sku as "to" from sku_redirects r join products p on p.id = r.product_id
       where p.published and p.deleted_at is null`,
    ),
    db.query<{ from: string; to: string }>(
      `select r.old_name as "from", c.name as "to" from category_redirects r join categories c on c.id = r.category_id`,
    ),
  ]);
  rows.sort((a, b) => compare(a.category, b.category) || compare(a.description, b.description) || a.id - b.id);
  const lookup = (moves: { from: string; to: string }[]) => Object.fromEntries(moves.map((m) => [m.from, m.to]));
  return {
    products: rows.map(({ id: _, ...product }) => product),
    movedSkus: lookup(skus),
    movedCategories: lookup(categories),
  };
}

// The whole catalogue is small, so it is cached as one piece (Next.js allows
// 2 MB, roughly 7,000 products). The version is part of the key: expiring a tag
// isn't enough, because a visitor's slow read from before a change could still be
// stored after it. The other key keeps different databases apart.
const databaseKey = createHash("sha256")
  .update(process.env.DATABASE_URL || DATA_DIR)
  .digest("hex")
  .slice(0, 16);
const cachedCatalog = unstable_cache(loadCatalog, ["catalog-v1", databaseKey], {
  tags: [CATALOG_TAG],
  revalidate: 3600,
});
export const getCatalog = cache(async () => cachedCatalog(await catalogVersion()));

export function countCategories(products: Product[]): CategoryCount[] {
  const counts = new Map<string, number>();
  for (const p of products) counts.set(p.category, (counts.get(p.category) ?? 0) + 1);
  return [...counts]
    .map(([category, count]) => ({ category, count }))
    .sort((a, b) => b.count - a.count || a.category.localeCompare(b.category));
}

export function queryProducts(products: Product[], opts: { category?: string; search?: string; page?: string }) {
  // Not trimmed: surrounding spaces count as part of the term, as on the original.
  const term = opts.search?.toLowerCase();
  const matches = products.filter(
    (p) =>
      (!opts.category || p.category === opts.category) &&
      (!term ||
        p.description.toLowerCase().includes(term) ||
        p.sku.toLowerCase().includes(term) ||
        p.category.toLowerCase().includes(term)),
  );

  const pages = Math.max(1, Math.ceil(matches.length / PAGE_SIZE));
  const requested = Math.floor(Number(opts.page)) || 1;
  const page = Math.min(Math.max(1, requested), pages);

  return {
    products: matches.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE),
    total: matches.length,
    page,
    pages,
  };
}
