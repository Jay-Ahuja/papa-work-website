// Creates or updates the tables in DATABASE_URL, and loads the original 1,987
// products the first time. Runs on every Vercel build; safe to repeat.
import { readFile } from "node:fs/promises";
import pg from "pg";
import { postgresDb } from "../lib/db/postgres.ts";
import { prepareDatabase } from "../lib/db/schema.ts";

const url = process.env.DATABASE_URL;
if (!url) {
  console.error("DATABASE_URL is not set. Connect a Postgres database (Vercel: Storage > Create Database > Neon).");
  process.exit(1);
}

const pool = new pg.Pool({ connectionString: url, max: 1 });
const ran = await prepareDatabase(postgresDb(pool), async () =>
  JSON.parse(await readFile(new URL("../data/products.json", import.meta.url), "utf8")),
);
await pool.end();
console.log(ran ? `Database ready: ran ${ran} migration(s).` : "Database already up to date.");
