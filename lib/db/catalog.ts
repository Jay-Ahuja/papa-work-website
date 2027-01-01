import { getDb } from "./index.ts";
import type { Queryable } from "./schema.ts";

/**
 * Every change to products or categories goes through here. Raising the version
 * in the same transaction makes the shop stop using what it had cached.
 */
export async function changeCatalog<T>(run: (tx: Queryable) => Promise<T>): Promise<T> {
  const db = await getDb();
  return db.transaction(async (tx) => {
    const result = await run(tx);
    await tx.query(`update catalog_version set version = version + 1`); // last, so changes don't queue for it
    return result;
  });
}

export async function catalogVersion(): Promise<string> {
  const db = await getDb();
  return (await db.query<{ version: string }>(`select version::text as version from catalog_version`))[0].version;
}
