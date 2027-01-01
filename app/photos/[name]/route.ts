import { readStoredFile } from "@/lib/storage";

/** Product photos uploaded in the admin panel. */
export async function GET(_request: Request, { params }: { params: Promise<{ name: string }> }) {
  const { name } = await params;
  const photo = /^[0-9a-f]{32}\.webp$/.test(name) ? await readStoredFile(`photos/${name}`) : undefined;
  if (!photo) return new Response("Not found", { status: 404 });
  return new Response(photo, {
    headers: {
      "content-type": "image/webp",
      "x-content-type-options": "nosniff",
      // The name is a hash of the content, so a photo never changes.
      "cache-control": "public, max-age=31536000, s-maxage=31536000, immutable",
    },
  });
}
