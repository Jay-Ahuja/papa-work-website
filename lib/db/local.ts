import type { PGlite } from "@electric-sql/pglite";
import type { Db, Queryable } from "./schema.ts";

/** Postgres running inside the Node process: no account or install needed. */
export function localDb(lite: PGlite): Db {
  const on = (client: Pick<PGlite, "query">): Queryable => ({
    query: async <T>(sql: string, params?: unknown[]) => (await client.query<T>(sql, params as never[])).rows,
  });
  return { ...on(lite), transaction: (run) => lite.transaction((tx) => run(on(tx))) };
}
