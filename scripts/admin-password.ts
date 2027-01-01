// Turns a password into the ADMIN_PASSWORD_HASH setting: npm run admin:password
import { createInterface } from "node:readline/promises";
import { Writable } from "node:stream";
import { hashPassword } from "../lib/admin/password.ts";

const MIN_LENGTH = 12;
const silent = new Writable({ write: (_chunk, _encoding, done) => done() });
const input = createInterface({ input: process.stdin, output: silent, terminal: process.stdin.isTTY });
process.stderr.write(`New admin password (at least ${MIN_LENGTH} characters, not shown as you type): `);
const password = await input.question("");
input.close();
process.stderr.write("\n");

if (password.length < MIN_LENGTH) {
  console.error(`Too short: use at least ${MIN_LENGTH} characters.`);
  process.exit(1);
}
console.log(`ADMIN_PASSWORD_HASH=${await hashPassword(password)}`);
