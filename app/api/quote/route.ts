import { getDb } from "@/lib/db";

const FIELDS = ["name", "company", "email", "phone", "delivery_address", "delivery_date", "notes", "utm"] as const;

/**
 * Stand-in for the original (private) backend: validates the request and
 * saves it in the quotes table. Nobody is told about it yet: connect email or
 * a CRM before using this in production.
 */
export async function POST(request: Request) {
  let body: Record<string, unknown>;
  try {
    body = await request.json();
  } catch {
    return Response.json({ error: "Invalid JSON" }, { status: 400 });
  }
  if (!body || typeof body !== "object") {
    return Response.json({ error: "Invalid request" }, { status: 400 });
  }

  const fields = Object.fromEntries(
    FIELDS.map((key) => [
      key,
      String(body[key] ?? "")
        .trim()
        .slice(0, 1000),
    ]),
  );
  const items = Array.isArray(body.items)
    ? body.items
        .filter((i) => i && typeof i.sku === "string" && Number(i.qty) > 0)
        .slice(0, 200)
        .map((i) => ({
          sku: i.sku.slice(0, 100),
          description: String(i.description ?? "").slice(0, 300),
          qty: Number(i.qty),
        }))
    : [];

  if (!fields.name || !/^\S+@\S+$/.test(fields.email) || items.length === 0) {
    return Response.json({ error: "Name, email and at least one item are required" }, { status: 400 });
  }

  const db = await getDb();
  await db.query(`insert into quotes (request) values ($1::text::jsonb)`, [JSON.stringify({ ...fields, items })]);
  return Response.json({ ok: true });
}
