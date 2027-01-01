"use server";

import { updateTag } from "next/cache";
import { redirect } from "next/navigation";
import { isAdmin, logIn, logOut, requireAdmin } from "@/lib/admin/auth";
import * as backups from "@/lib/admin/backups";
import * as categories from "@/lib/admin/categories";
import { cleanText, type FieldErrors, parsePrices, parseProduct, UserError } from "@/lib/admin/fields";
import { storePhoto } from "@/lib/admin/photo";
import * as products from "@/lib/admin/products";
import { CATALOG_TAG } from "@/lib/products";

export interface Result {
  error?: string;
  fields?: FieldErrors;
}

const LOGGED_OUT = "You've been logged out. Log in again in another tab, then come back and try again.";

export async function logInAction(_previous: Result, form: FormData): Promise<Result> {
  const error = await logIn(String(form.get("password") ?? ""));
  if (error) return { error };
  redirect("/admin");
}

export async function logOutAction(): Promise<void> {
  await logOut();
  redirect("/admin/login");
}

/** Runs a change, then makes the shop show it. Mistakes become a message. */
async function change(run: () => Promise<unknown>): Promise<Result> {
  await requireAdmin();
  try {
    await run();
  } catch (error) {
    if (error instanceof UserError) return { error: error.message };
    throw error;
  }
  updateTag(CATALOG_TAG);
  return {};
}

export async function saveProductAction(_previous: Result, form: FormData): Promise<Result> {
  // Not a redirect: that would throw away what was typed.
  if (!(await isAdmin())) return { error: LOGGED_OUT };

  const parsed = parseProduct(form);
  if ("errors" in parsed) return { error: "Check the highlighted fields.", fields: parsed.errors };

  let id = Number(form.get("id")) || undefined;
  const isNew = !id;
  try {
    const upload = form.get("photo");
    const existing = String(form.get("photoUrl") ?? "");
    let photoUrl: string | null = null;
    if (upload instanceof File && upload.size > 0) photoUrl = await storePhoto(upload);
    else if (existing) {
      if (!(await products.isKnownPhoto(existing))) throw new UserError("Choose the photo again.", "photo");
      photoUrl = existing;
    }
    const product = { ...parsed.input, photoUrl };
    if (id) await products.updateProduct(id, String(form.get("version")), product);
    else id = await products.createProduct(product);
  } catch (error) {
    if (!(error instanceof UserError)) throw error;
    return error.field
      ? { error: "Check the highlighted fields.", fields: { [error.field]: error.message } }
      : { error: error.message };
  }
  updateTag(CATALOG_TAG);
  redirect(`/admin/products/${id}?saved=${isNew ? "new" : Date.now()}`);
}

export async function setInStockAction(id: number, inStock: boolean): Promise<Result> {
  return change(() => products.setInStock(Number(id), inStock === true));
}

export async function setPublishedAction(id: number, published: boolean): Promise<Result> {
  return change(() => products.setPublished(Number(id), published === true));
}

export async function setPricesAction(id: number, form: FormData): Promise<Result> {
  return change(() => {
    const { priceCents, previousPriceCents, errors } = parsePrices(form);
    const problem = errors.price ?? errors.previousPrice;
    if (problem) throw new UserError(problem);
    return products.setPrices(Number(id), priceCents, previousPriceCents);
  });
}

export async function deleteFromListAction(id: number): Promise<Result> {
  return change(() => products.deleteProduct(Number(id)));
}

export async function deleteProductAction(id: number): Promise<Result> {
  const result = await deleteFromListAction(id);
  if (result.error) return result;
  redirect(`/admin?deleted=${Number(id)}`);
}

export async function restoreProductAction(id: number): Promise<Result> {
  return change(() => products.restoreProduct(Number(id)));
}

export async function eraseProductAction(id: number): Promise<Result> {
  return change(() => products.eraseProduct(Number(id)));
}

export async function searchPhotosAction(search: string): Promise<{ photos: products.Photo[] } | { error: string }> {
  if (!(await isAdmin())) return { error: LOGGED_OUT }; // the product form is open behind it
  return { photos: await products.searchPhotos(cleanText(search)) };
}

export async function addCategoryAction(name: string): Promise<Result> {
  return change(() => categories.addCategory(cleanText(name)));
}

export async function renameCategoryAction(id: number, name: string): Promise<Result> {
  return change(() => categories.renameCategory(Number(id), cleanText(name)));
}

export async function mergeCategoryAction(id: number, intoId: number): Promise<Result> {
  return change(() => categories.mergeCategory(Number(id), Number(intoId)));
}

export async function removeCategoryAction(id: number): Promise<Result> {
  return change(() => categories.removeCategory(Number(id)));
}

export async function createBackupAction(): Promise<Result> {
  return change(() => backups.createBackup("manual"));
}

export async function restoreBackupAction(name: string): Promise<Result> {
  return change(() => backups.restoreBackup(String(name)));
}
