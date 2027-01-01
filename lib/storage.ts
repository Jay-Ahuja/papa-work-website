import { mkdir, readdir, readFile, rm, writeFile } from "node:fs/promises";
import path from "node:path";
import { del, get, list, put } from "@vercel/blob";
import { DATA_DIR, ON_VERCEL } from "@/lib/db";

/**
 * Uploaded photos and backups. On Vercel they go to a private Blob store;
 * elsewhere to files in DATA_DIR. File names come from our own code, never
 * from a visitor unchecked. The local practice database never uses the Blob
 * store, so it can't mix its backups with the real ones.
 */
const useBlob = () =>
  Boolean(process.env.DATABASE_URL && (process.env.BLOB_STORE_ID || process.env.BLOB_READ_WRITE_TOKEN));

function localPath(name: string) {
  if (ON_VERCEL) throw new Error("No photo storage. Connect a private Blob store to this Vercel project.");
  return path.join(DATA_DIR, "files", name);
}

const isMissing = (error: unknown) => (error as NodeJS.ErrnoException).code === "ENOENT";

export async function saveFile(name: string, content: Buffer | string, contentType: string): Promise<void> {
  if (useBlob()) {
    await put(name, content, { access: "private", contentType, allowOverwrite: true });
    return;
  }
  const file = localPath(name);
  await mkdir(path.dirname(file), { recursive: true });
  await writeFile(file, content);
}

export async function readStoredFile(name: string): Promise<Uint8Array<ArrayBuffer> | undefined> {
  if (useBlob()) {
    const result = await get(name, { access: "private" });
    return result?.statusCode === 200 ? new Uint8Array(await new Response(result.stream).arrayBuffer()) : undefined;
  }
  try {
    return new Uint8Array(await readFile(localPath(name)));
  } catch (error) {
    if (isMissing(error)) return undefined;
    throw error;
  }
}

/** File names inside a folder, without the folder. */
export async function listFiles(folder: string): Promise<string[]> {
  if (useBlob()) {
    const names: string[] = [];
    let cursor: string | undefined;
    do {
      const page = await list({ prefix: `${folder}/`, cursor });
      names.push(...page.blobs.map((b) => b.pathname.slice(folder.length + 1)));
      cursor = page.hasMore ? page.cursor : undefined;
    } while (cursor);
    return names;
  }
  try {
    return await readdir(localPath(folder));
  } catch (error) {
    if (isMissing(error)) return [];
    throw error;
  }
}

export async function removeFile(name: string): Promise<void> {
  if (useBlob()) await del(name);
  else await rm(localPath(name), { force: true });
}
