import { mkdir } from "node:fs/promises";
import path from "node:path";
import { attachDatabasePool } from "@vercel/functions";
import pg from "pg";
import { localDb } from "./local.ts";
import { postgresDb } from "./postgres.ts";
import { type Db, prepareDatabase, type SeedProduct } from "./schema.ts";

/** Where the local database, photos and backups live when Vercel's aren't connected. */
export const DATA_DIR = path.resolve(/* turbopackIgnore: true */ process.cwd(), process.env.DATA_DIR ?? ".data");

/** A deployed site. Not v0's editor: that runs the dev server, maybe with Vercel's variables. */
export const ON_VERCEL = Boolean(process.env.VERCEL) && process.env.NODE_ENV === "production";

// Kept on globalThis so a dev-server reload doesn't open the database twice.
const store = globalThis as { __db?: Promise<Db> };

export function getDb(): Promise<Db> {
  store.__db ??= open().catch((error) => {
    store.__db = undefined; // try again on the next request
    throw error;
  });
  return store.__db;
}

async function open(): Promise<Db> {
  const url = process.env.DATABASE_URL;
  if (url) {
    // Tables are created by scripts/db-setup.ts, which runs in the Vercel build.
    const pool = new pg.Pool({ connectionString: url, max: 5, idleTimeoutMillis: 5_000 });
    // Without a listener, the database closing an idle connection would crash the server.
    pool.on("error", (error) => console.error("An idle database connection failed", error));
    attachDatabasePool(pool);
    return postgresDb(pool);
  }
  if (ON_VERCEL)
    throw new Error("DATABASE_URL is not set. Connect a Postgres database to this Vercel project.");

  await mkdir(DATA_DIR, { recursive: true });
  const { PGlite } = await import("@electric-sql/pglite");
  const db = localDb(await PGlite.create(path.join(DATA_DIR, "db")));
  await prepareDatabase(
    db,
    async () => (await import("@/data/products.json", { with: { type: "json" } })).default as SeedProduct[],
  );
  return db;
}
