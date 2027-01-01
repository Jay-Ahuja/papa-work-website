import { getDb } from "@/lib/db";
import { changeCatalog } from "@/lib/db/catalog";
import type { Queryable } from "@/lib/db/schema";
import { listFiles, readStoredFile, removeFile, saveFile } from "@/lib/storage";
import { UserError } from "./fields";

const FOLDER = "backups";
const KEEP_DAYS = 30;
const FORMAT = 1;

/** Parents first: rows are inserted in this order. Quotes hold customers' details and are left out. */
const TABLES = {
  categories: "id int, name text",
  products: `id int, sku text, name text, category_id int, unit text, price_cents int, previous_price_cents int,
    in_stock boolean, published boolean, photo_url text, created_at timestamptz, updated_at timestamptz, deleted_at timestamptz`,
  sku_redirects: "old_sku text, product_id int",
  category_redirects: "old_name text, category_id int",
} as const;
type Table = keyof typeof TABLES;
const tables = Object.keys(TABLES) as Table[];

interface Backup {
  format: number;
  createdAt: string;
  tables: Record<Table, unknown[]>;
}

export type BackupKind = "daily" | "manual" | "before-restore";

/** "2027-01-01T08-00-00-000Z.manual.json" */
const NAME = /^(\d{4}-\d\d-\d\d)T(\d\d)-(\d\d)-(\d\d)-(\d{3})Z\.(daily|manual|before-restore)\.json$/;

export function readBackupName(name: string): { createdAt: Date; kind: BackupKind } | undefined {
  const match = NAME.exec(name);
  if (!match) return undefined;
  const [, day, hours, minutes, seconds, ms, kind] = match;
  return { createdAt: new Date(`${day}T${hours}:${minutes}:${seconds}.${ms}Z`), kind: kind as BackupKind };
}

export async function createBackup(kind: BackupKind, from?: Queryable): Promise<string> {
  const db = from ?? (await getDb());
  const now = new Date();
  // One statement, so a change made meanwhile is either wholly in or wholly out.
  const [row] = await db.query<Record<Table, unknown[]>>(
    `select ${tables.map((t) => `(select coalesce(jsonb_agg(to_jsonb(t)), '[]') from ${t} t) as ${t}`).join(", ")}`,
  );
  const backup: Backup = { format: FORMAT, createdAt: now.toISOString(), tables: row };
  const name = `${now.toISOString().replace(/[:.]/g, "-")}.${kind}.json`;
  await saveFile(`${FOLDER}/${name}`, JSON.stringify(backup), "application/json");
  return name;
}

export async function listBackups() {
  return (await listFiles(FOLDER))
    .flatMap((name) => {
      const info = readBackupName(name);
      return info ? [{ name, ...info }] : [];
    })
    .sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime());
}

export async function readBackup(name: string) {
  return readBackupName(name) ? readStoredFile(`${FOLDER}/${name}`) : undefined;
}

export async function removeOldBackups(now = Date.now()): Promise<void> {
  const limit = now - KEEP_DAYS * 24 * 60 * 60 * 1000;
  for (const { name, createdAt } of await listBackups()) {
    if (createdAt.getTime() < limit) await removeFile(`${FOLDER}/${name}`);
  }
}

async function replaceTables(tx: Queryable, backup: Backup) {
  for (const table of tables.toReversed()) await tx.query(`delete from ${table}`);
  for (const table of tables) {
    const columns = TABLES[table].split(",").map((column) => column.trim().split(" ")[0]);
    await tx.query(
      `insert into ${table} (${columns.join(", ")})
       select ${columns.join(", ")} from jsonb_to_recordset($1::text::jsonb) as t (${TABLES[table]})`,
      [JSON.stringify(backup.tables[table])],
    );
  }
  // Forms left open from before the restore must not save over it.
  await tx.query(`update products set updated_at = clock_timestamp()`);
  for (const table of ["categories", "products"]) {
    await tx.query(
      `select setval(pg_get_serial_sequence('${table}', 'id'), (select coalesce(max(id), 0) + 1 from ${table}), false)`,
    );
  }
}

/** Puts products and categories back as they were, after backing up how they are now. */
export async function restoreBackup(name: string): Promise<void> {
  const file = await readBackup(name);
  if (!file) throw new UserError("That backup no longer exists. Reload the page.");
  const backup = JSON.parse(new TextDecoder().decode(file)) as Backup;
  if (backup.format !== FORMAT) throw new UserError("That backup was made by a different version of this site.");
  await changeCatalog(async (tx) => {
    // Locked before the safety copy, so no change can fall between the two.
    await tx.query(`lock table ${tables.join(", ")} in exclusive mode`);
    await createBackup("before-restore", tx);
    await replaceTables(tx, backup);
  });
}
