// Builds once, then serves two copies with their own fresh databases:
//   4010 for the public-site specs, 4011 for the admin specs, which change data.
import { execFileSync, spawn } from "node:child_process";
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { hashPassword } from "../lib/admin/password.ts";

const ADMIN_PASSWORD = "test-password-123"; // also in tests/admin/fixtures.ts
const next = path.resolve("node_modules/next/dist/bin/next");
const data = mkdtempSync(path.join(tmpdir(), "ny-lumber-test-"));
const env = {
  ...process.env,
  ADMIN_PASSWORD_HASH: await hashPassword(ADMIN_PASSWORD),
  CRON_SECRET: "test-cron-secret",
  // Never the real database or photos. Empty and not deleted: Next.js would
  // fill a missing variable from .env.local.
  DATABASE_URL: "",
  BLOB_STORE_ID: "",
  BLOB_READ_WRITE_TOKEN: "",
  VERCEL: "",
};

execFileSync(process.execPath, [next, "build"], { stdio: "inherit", env });

const servers = [4010, 4011].map((port) =>
  spawn(process.execPath, [next, "start", "-H", "127.0.0.1", "-p", String(port)], {
    stdio: "inherit",
    env: { ...env, DATA_DIR: path.join(data, String(port)) },
  }),
);

function stop() {
  for (const server of servers) server.kill();
  rmSync(data, { recursive: true, force: true });
  process.exit();
}
process.on("SIGTERM", stop);
process.on("SIGINT", stop);
for (const server of servers) server.on("exit", stop);
