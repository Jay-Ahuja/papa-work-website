import type { Queryable } from "@/lib/db/schema";
import { getDb } from "@/lib/db";
import { changeCatalog } from "@/lib/db/catalog";
import { categoryNameError, UserError } from "./fields";

export interface AdminCategory {
  id: number;
  name: string;
  published: number;
  drafts: number;
  deleted: number;
}

export async function listCategories(): Promise<AdminCategory[]> {
  const db = await getDb();
  return db.query<AdminCategory>(
    `select c.id, c.name,
            (count(p.id) filter (where p.deleted_at is null and p.published))::int as published,
            (count(p.id) filter (where p.deleted_at is null and not p.published))::int as drafts,
            (count(p.id) filter (where p.deleted_at is not null))::int as deleted
     from categories c left join products p on p.category_id = c.id
     group by c.id order by lower(c.name)`,
  );
}

const findByName = async (tx: Queryable, name: string) =>
  (
    await tx.query<{ id: number; name: string }>(`select id, name from categories where lower(name) = lower($1)`, [
      name,
    ])
  )[0];

/** Returns the category's id; an existing one when the name is already taken. */
export async function findOrCreateCategory(tx: Queryable, name: string): Promise<number> {
  const [created] = await tx.query<{ id: number }>(
    `insert into categories (name) values ($1) on conflict (lower(name)) do nothing returning id`,
    [name],
  );
  if (!created) return (await findByName(tx, name)).id;
  // The name is in use again, so it must stop pointing somewhere else.
  await tx.query(`delete from category_redirects where old_name = $1`, [name]);
  return created.id;
}

function checkName(name: string) {
  const problem = categoryNameError(name);
  if (problem) throw new UserError(problem);
}

async function lockCategory(tx: Queryable, id: number): Promise<string> {
  const [category] = await tx.query<{ name: string }>(`select name from categories where id = $1 for update`, [id]);
  if (!category) throw new UserError("That category no longer exists. Reload the page.");
  return category.name;
}

const redirectName = (tx: Queryable, name: string, id: number) =>
  tx.query(
    `insert into category_redirects (old_name, category_id) values ($1, $2)
     on conflict (old_name) do update set category_id = excluded.category_id`,
    [name, id],
  );

export async function addCategory(name: string): Promise<void> {
  checkName(name);
  await changeCatalog(async (tx) => {
    const existing = await findByName(tx, name);
    if (existing) throw new UserError(`There is already a category called ${existing.name}.`);
    await findOrCreateCategory(tx, name);
  });
}

export async function renameCategory(id: number, name: string): Promise<void> {
  checkName(name);
  await changeCatalog(async (tx) => {
    const oldName = await lockCategory(tx, id);
    if (oldName === name) return;
    const existing = await findByName(tx, name);
    if (existing && existing.id !== id)
      throw new UserError(`There is already a category called ${existing.name}. Use Merge to combine them.`);
    await tx.query(`update categories set name = $2 where id = $1`, [id, name]);
    await tx.query(`delete from category_redirects where old_name = $1`, [name]);
    await redirectName(tx, oldName, id);
  });
}

/** Moves every product, including drafts and deleted ones, then removes the category. */
export async function mergeCategory(id: number, intoId: number): Promise<void> {
  if (id === intoId) throw new UserError("Choose a different category to merge into.");
  await changeCatalog(async (tx) => {
    // Always locked in the same order, so two merges can't block each other.
    const names = new Map<number, string>();
    for (const each of [id, intoId].sort((a, b) => a - b)) names.set(each, await lockCategory(tx, each));
    await tx.query(`update products set category_id = $2, updated_at = now() where category_id = $1`, [id, intoId]);
    await tx.query(`update category_redirects set category_id = $2 where category_id = $1`, [id, intoId]);
    await redirectName(tx, names.get(id)!, intoId);
    await tx.query(`delete from categories where id = $1`, [id]);
  });
}

export async function removeCategory(id: number): Promise<void> {
  await changeCatalog(async (tx) => {
    await lockCategory(tx, id);
    const [{ used }] = await tx.query<{ used: number }>(
      `select count(*)::int as used from products where category_id = $1`,
      [id],
    );
    if (used) throw new UserError("This category still has products. Move them or merge the category first.");
    await tx.query(`delete from categories where id = $1`, [id]);
  });
}
