// Shared by the server and the form in the browser.

export const UNITS = ["ea", "sheet", "bag", "bundle", "box", "ft", "roll", "pallet", "yard", "gal"];
export const LIMITS = { name: 120, sku: 40, unit: 20, category: 60 };
export const NEW_CATEGORY = "new";

export type Field = "name" | "sku" | "category" | "price" | "previousPrice" | "unit" | "photo";
export type FieldErrors = Partial<Record<Field, string>>;

/** A mistake the person can fix; the message is shown to them as it is. */
export class UserError extends Error {
  constructor(
    message: string,
    readonly field?: Field,
  ) {
    super(message);
  }
}

/** "$1,299.50" => 129950. Undefined when it isn't a price. */
export function parseCents(text: string): number | undefined {
  const match = /^\$?\s*(\d{1,3}(?:,\d{3})+|\d+)(?:\.(\d{1,2}))?$/.exec(text.trim());
  if (!match) return undefined;
  const cents = Number(match[1].replaceAll(",", "")) * 100 + Number((match[2] ?? "").padEnd(2, "0"));
  return cents <= 99_999_999 ? cents : undefined;
}

export const formatCents = (cents: number) => (cents / 100).toFixed(2);

export const cleanText = (value: unknown) => (typeof value === "string" ? value : "").replace(/\s+/g, " ").trim();

export interface ProductInput {
  name: string;
  sku: string;
  /** An existing category's id, or the name of one to create. */
  category: { id: number } | { create: string };
  priceCents: number;
  previousPriceCents: number | null;
  unit: string;
  inStock: boolean;
  published: boolean;
}

export function categoryNameError(name: string): string | undefined {
  if (!name) return "Enter a category name.";
  if (name.length > LIMITS.category) return `Use at most ${LIMITS.category} characters.`;
}

/** The two price fields, shared by the product form and the quick price change. */
export function parsePrices(form: FormData) {
  const errors: Pick<FieldErrors, "price" | "previousPrice"> = {};
  const priceCents = parseCents(cleanText(form.get("price")));
  if (!priceCents) errors.price = "Enter a price, such as 12.99.";

  const previousText = cleanText(form.get("previousPrice"));
  const previousPriceCents = previousText ? parseCents(previousText) : null;
  if (previousPriceCents === undefined)
    errors.previousPrice = "Enter a previous price, such as 15.99, or leave it empty.";
  else if (previousPriceCents !== null && priceCents && previousPriceCents <= priceCents)
    errors.previousPrice = "The previous price must be higher than the current one.";
  return { priceCents: priceCents ?? 0, previousPriceCents: previousPriceCents ?? null, errors };
}

export function parseProduct(form: FormData): { input: ProductInput } | { errors: FieldErrors } {
  const text = (key: string) => cleanText(form.get(key));
  const errors: FieldErrors = {};

  const name = text("name");
  if (!name) errors.name = "Enter a name.";
  else if (name.length > LIMITS.name) errors.name = `Use at most ${LIMITS.name} characters.`;

  const sku = text("sku");
  if (!sku) errors.sku = "Enter a SKU.";
  else if (sku.length > LIMITS.sku) errors.sku = `Use at most ${LIMITS.sku} characters.`;
  // These would break the product's web address.
  else if (/[/\\?#%]/.test(sku) || /^\.+$/.test(sku)) errors.sku = "A SKU can't contain / \\ ? # or %.";

  const choice = text("category");
  const created = text("newCategory");
  if (choice === NEW_CATEGORY) errors.category = categoryNameError(created);
  else if (!/^\d{1,9}$/.test(choice)) errors.category = "Choose a category.";
  if (!errors.category) delete errors.category;

  const { errors: priceErrors, ...prices } = parsePrices(form);
  Object.assign(errors, priceErrors);

  const unit = text("unit");
  if (!unit) errors.unit = "Enter a unit, such as ea or sheet.";
  else if (unit.length > LIMITS.unit) errors.unit = `Use at most ${LIMITS.unit} characters.`;

  if (Object.keys(errors).length > 0) return { errors };
  return {
    input: {
      name,
      sku,
      category: choice === NEW_CATEGORY ? { create: created } : { id: Number(choice) },
      ...prices,
      unit,
      inStock: form.get("inStock") === "yes",
      published: form.get("published") === "yes",
    },
  };
}
