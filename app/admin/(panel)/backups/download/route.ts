import { requireAdmin } from "@/lib/admin/auth";
import { readBackup } from "@/lib/admin/backups";

export async function GET(request: Request) {
  await requireAdmin();
  const name = new URL(request.url).searchParams.get("name") ?? "";
  const backup = await readBackup(name);
  if (!backup) return new Response("Not found", { status: 404 });
  return new Response(backup, {
    headers: {
      "content-type": "application/json",
      "content-disposition": `attachment; filename="ny-lumber-${name}"`,
      "cache-control": "private, no-store",
    },
  });
}
