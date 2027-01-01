import { createBackup, removeOldBackups } from "@/lib/admin/backups";

/** Called once a day by the schedule in vercel.json, which sends CRON_SECRET. */
export async function GET(request: Request) {
  const secret = process.env.CRON_SECRET;
  if (!secret || request.headers.get("authorization") !== `Bearer ${secret}`) {
    return new Response("Unauthorized", { status: 401 });
  }
  const name = await createBackup("daily");
  await removeOldBackups();
  return Response.json({ created: name });
}
