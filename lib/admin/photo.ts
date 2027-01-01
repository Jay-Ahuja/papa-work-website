import { createHash } from "node:crypto";
import sharp from "sharp";
import { saveFile } from "@/lib/storage";
import { UserError } from "./fields";

const MAX_SIDE = 1200;

/**
 * Re-encodes the upload, which proves it is a picture and drops hidden data
 * such as the GPS position phones add. Files are named after their content and
 * never deleted, so backups and deleted products keep their photos.
 */
export async function storePhoto(file: File): Promise<string> {
  let photo: Buffer;
  try {
    photo = await sharp(await file.arrayBuffer(), { limitInputPixels: 50_000_000 })
      .rotate()
      .resize(MAX_SIDE, MAX_SIDE, { fit: "inside", withoutEnlargement: true })
      .webp({ quality: 82 })
      .toBuffer();
  } catch {
    throw new UserError("That file couldn't be read as a photo. Use a JPG, PNG or WebP picture.", "photo");
  }
  const name = `${createHash("sha256").update(photo).digest("hex").slice(0, 32)}.webp`;
  await saveFile(`photos/${name}`, photo, "image/webp");
  return `/photos/${name}`;
}
