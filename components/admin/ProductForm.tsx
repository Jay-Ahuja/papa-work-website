"use client";

import { type ReactNode, startTransition, useActionState, useEffect, useRef, useState } from "react";
import { type Result, saveProductAction } from "@/app/admin/actions";
import { ProductCard } from "@/components/shop/ProductCard";
import type { Quote } from "@/components/shop/useQuote";
import { type Field, formatCents, LIMITS, NEW_CATEGORY, parseCents, UNITS } from "@/lib/admin/fields";
import type { AdminProduct } from "@/lib/admin/products";
import { attempt } from "./attempt";
import { PhotoPicker } from "./PhotoPicker";
import { shrinkPhoto } from "./shrinkPhoto";
import { Banner, inputClass, panelClass, plainButton, plural, primaryButton, Thumbnail } from "./ui";

const noQuote: Quote = { items: [], total: 0, add() {}, changeQty() {}, remove() {}, clearSaved() {} };

type Photo = { url: string; upload?: Blob } | undefined;

function FormField({
  name,
  label,
  hint,
  error,
  children,
}: {
  name: Field;
  label: string;
  hint?: string;
  error?: string;
  children: (props: { id: string; "aria-invalid": boolean; "aria-describedby"?: string }) => ReactNode;
}) {
  const id = `field-${name}`;
  const note = error ?? hint;
  return (
    <div>
      <label htmlFor={id} className="mb-1 block text-[0.9rem] font-bold text-ink">
        {label}
      </label>
      {children({ id, "aria-invalid": Boolean(error), "aria-describedby": note ? `${id}-note` : undefined })}
      {note && (
        <p id={`${id}-note`} className={`mt-1 text-[0.85rem] ${error ? "font-semibold text-[#b91c1c]" : "text-slate"}`}>
          {note}
        </p>
      )}
    </div>
  );
}

function Choice({
  legend,
  name,
  value,
  options,
  onChange,
}: {
  legend: string;
  name: string;
  value: boolean;
  options: [yes: string, no: string];
  onChange: (value: boolean) => void;
}) {
  return (
    <fieldset className="border-none">
      <legend className="mb-1 text-[0.9rem] font-bold text-ink">{legend}</legend>
      <div className="grid grid-cols-2">
        {options.map((label, index) => {
          const yes = index === 0;
          return (
            <label
              key={label}
              className={`grid min-h-11 cursor-pointer place-items-center border px-2 py-2 text-center text-[0.9rem] leading-tight font-semibold has-focus-visible:outline-2 has-focus-visible:outline-offset-2 has-focus-visible:outline-brand ${value === yes ? "border-ink bg-ink text-white" : "border-[#bdbab2] bg-white text-ink"}`}
            >
              <input
                type="radio"
                name={name}
                value={yes ? "yes" : "no"}
                checked={value === yes}
                onChange={() => onChange(yes)}
                className="sr-only"
              />
              {label}
            </label>
          );
        })}
      </div>
    </fieldset>
  );
}

export function ProductForm({
  product,
  template,
  categories,
  otherPhotoUses = 0,
}: {
  product?: AdminProduct;
  /** Another product to copy the details from, except its SKU. */
  template?: AdminProduct;
  categories: { id: number; name: string }[];
  /** How many other products use this product's photo. */
  otherPhotoUses?: number;
}) {
  const start = product ?? template;
  const [values, setValues] = useState({
    name: start?.name ?? "",
    sku: product?.sku ?? "",
    category: start ? String(start.categoryId) : "",
    newCategory: "",
    price: start ? formatCents(start.priceCents) : "",
    previousPrice: start?.previousPriceCents ? formatCents(start.previousPriceCents) : "",
    unit: start?.unit ?? "ea",
    inStock: start?.inStock ?? true,
    published: start?.published ?? true,
  });
  const [photo, setPhoto] = useState<Photo>(start?.photoUrl ? { url: start.photoUrl } : undefined);
  const [photoError, setPhotoError] = useState("");
  const [readingPhoto, setReadingPhoto] = useState(false);
  const [dirty, setDirty] = useState(false);
  const [result, save, saving] = useActionState<Result, FormData>(
    (previous, data) => attempt(() => saveProductAction(previous, data)),
    {},
  );
  const form = useRef<HTMLFormElement>(null);
  const errors = result.fields ?? {};

  const set = (change: Partial<typeof values>) => {
    setValues((current) => ({ ...current, ...change }));
    setDirty(true);
  };
  const changePhoto = (next: Photo) => {
    setPhoto(next);
    setPhotoError("");
    setDirty(true);
  };

  useEffect(() => {
    if (!dirty || saving) return;
    const warn = (event: BeforeUnloadEvent) => event.preventDefault();
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [dirty, saving]);

  useEffect(() => {
    if (result.fields) form.current?.querySelector<HTMLElement>("[aria-invalid=true]")?.focus();
  }, [result]);

  const uploadUrl = photo?.upload && photo.url;
  useEffect(() => () => void (uploadUrl && URL.revokeObjectURL(uploadUrl)), [uploadUrl]);

  async function pickFile(file: File | undefined) {
    if (!file) return;
    setReadingPhoto(true);
    try {
      const upload = await shrinkPhoto(file);
      changePhoto({ url: URL.createObjectURL(upload), upload });
    } catch {
      setPhotoError("That file couldn't be read as a photo. Use a JPG, PNG or WebP picture.");
    } finally {
      setReadingPhoto(false);
    }
  }

  const isNewCategory = values.category === NEW_CATEGORY;
  const categoryName = isNewCategory
    ? values.newCategory
    : categories.find((c) => String(c.id) === values.category)?.name;
  const priceCents = parseCents(values.price) ?? 0;
  const previousCents = parseCents(values.previousPrice);
  const shownPhotoError = photoError || errors.photo;
  const keepsSharedPhoto = otherPhotoUses > 0 && photo?.url === product?.photoUrl;

  return (
    <form
      ref={form}
      noValidate
      onSubmit={(event) => {
        event.preventDefault();
        const data = new FormData(event.currentTarget);
        if (photo?.upload) data.set("photo", photo.upload, "photo.jpg");
        else if (photo) data.set("photoUrl", photo.url);
        startTransition(() => save(data));
      }}
      className="grid grid-cols-[minmax(0,1fr)_260px] items-start gap-8 max-md:grid-cols-1"
    >
      {product && (
        <>
          <input type="hidden" name="id" value={product.id} />
          <input type="hidden" name="version" value={product.version} />
        </>
      )}

      <div className={`${panelClass} grid grid-cols-2 gap-5 p-6 max-md:grid-cols-1 max-md:p-4`}>
        {result.error && (
          <div className="col-span-full -mb-5">
            <Banner tone="error">{result.error}</Banner>
          </div>
        )}
        <div className="col-span-full">
          <FormField name="name" label="Name" error={errors.name}>
            {(props) => (
              <input
                {...props}
                name="name"
                value={values.name}
                maxLength={LIMITS.name}
                autoComplete="off"
                onChange={(e) => set({ name: e.target.value })}
                className={inputClass}
              />
            )}
          </FormField>
        </div>

        <FormField
          name="sku"
          label="SKU"
          error={errors.sku}
          hint={
            product && values.sku.trim() !== product.sku ? "Links to the old SKU will lead to the new one." : undefined
          }
        >
          {(props) => (
            <input
              {...props}
              name="sku"
              value={values.sku}
              maxLength={LIMITS.sku}
              autoComplete="off"
              autoCapitalize="off"
              autoFocus={Boolean(template)}
              spellCheck={false}
              onChange={(e) => set({ sku: e.target.value })}
              className={inputClass}
            />
          )}
        </FormField>

        <FormField name="category" label="Category" error={errors.category}>
          {(props) => (
            <div className="grid gap-2">
              <select
                {...props}
                name="category"
                value={values.category}
                onChange={(e) => set({ category: e.target.value })}
                className={inputClass}
              >
                <option value="" disabled>
                  Choose a category
                </option>
                {categories.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name}
                  </option>
                ))}
                <option value={NEW_CATEGORY}>+ New category…</option>
              </select>
              {isNewCategory && (
                <input
                  name="newCategory"
                  value={values.newCategory}
                  maxLength={LIMITS.category}
                  aria-label="New category name"
                  placeholder="New category name"
                  autoComplete="off"
                  onChange={(e) => set({ newCategory: e.target.value })}
                  className={inputClass}
                />
              )}
            </div>
          )}
        </FormField>

        <FormField name="price" label="Price (USD)" error={errors.price}>
          {(props) => (
            <input
              {...props}
              name="price"
              value={values.price}
              inputMode="decimal"
              autoComplete="off"
              placeholder="0.00"
              onChange={(e) => set({ price: e.target.value })}
              className={inputClass}
            />
          )}
        </FormField>

        <FormField name="unit" label="Sold per" error={errors.unit} hint="Shown after the price, such as “per sheet”.">
          {(props) => (
            <>
              <input
                {...props}
                name="unit"
                value={values.unit}
                list="units"
                maxLength={LIMITS.unit}
                autoComplete="off"
                onChange={(e) => set({ unit: e.target.value })}
                className={inputClass}
              />
              <datalist id="units">
                {UNITS.map((unit) => (
                  <option key={unit} value={unit} />
                ))}
              </datalist>
            </>
          )}
        </FormField>

        <FormField
          name="previousPrice"
          label="Previous price (optional)"
          error={errors.previousPrice}
          hint="Shows a crossed-out price and SALE in the shop."
        >
          {(props) => (
            <input
              {...props}
              name="previousPrice"
              value={values.previousPrice}
              inputMode="decimal"
              autoComplete="off"
              onChange={(e) => set({ previousPrice: e.target.value })}
              className={inputClass}
            />
          )}
        </FormField>

        <Choice
          legend="Availability"
          name="inStock"
          value={values.inStock}
          options={["In stock", "Call for availability"]}
          onChange={(inStock) => set({ inStock })}
        />

        <div>
          <span className="mb-1 block text-[0.9rem] font-bold text-ink">Photo (optional)</span>
          <div className="flex flex-wrap items-center gap-2">
            {photo && <Thumbnail url={photo.url} size={44} />}
            <label
              className={`${plainButton} has-focus-visible:outline-2 has-focus-visible:outline-offset-2 has-focus-visible:outline-brand`}
            >
              {readingPhoto ? "Reading…" : "Upload a photo"}
              <input
                id="field-photo"
                type="file"
                accept="image/jpeg,image/png,image/webp"
                aria-invalid={Boolean(shownPhotoError)}
                aria-describedby="photo-note"
                disabled={readingPhoto}
                onChange={(e) => {
                  void pickFile(e.target.files?.[0]);
                  e.target.value = ""; // so the same file can be picked again
                }}
                className="sr-only"
              />
            </label>
            <PhotoPicker onPick={(url) => changePhoto({ url })} />
            {photo && (
              <button type="button" className={plainButton} onClick={() => changePhoto(undefined)}>
                Remove
              </button>
            )}
          </div>
          <p
            id="photo-note"
            role={shownPhotoError ? "alert" : undefined}
            className={`mt-1 text-[0.85rem] ${shownPhotoError ? "font-semibold text-[#b91c1c]" : "text-slate"}`}
          >
            {shownPhotoError ||
              (keepsSharedPhoto
                ? `${plural(otherPhotoUses, "other product uses", "other products use")} this photo. Changing it here doesn't affect them.`
                : "JPG, PNG or WebP.")}
          </p>
        </div>

        <Choice
          legend="Visibility"
          name="published"
          value={values.published}
          options={["Published", "Draft"]}
          onChange={(published) => set({ published })}
        />

        <div className="col-span-full border-t border-line pt-5">
          <button type="submit" className={`${primaryButton} min-w-[160px]`} disabled={saving || readingPhoto}>
            {saving ? "Saving…" : product ? "Save changes" : "Add product"}
          </button>
        </div>
      </div>

      <aside aria-label="Preview" className="sticky top-6 max-md:static max-md:max-w-[260px]">
        <p className="mb-2 text-[0.9rem] font-bold text-ink">
          {values.published ? "In the shop" : "In the shop, once published"}
        </p>
        <div inert>
          <ProductCard
            quote={noQuote}
            showCategory
            product={{
              sku: values.sku || "…",
              description: values.name || "Product name",
              category: categoryName || "Category",
              unit: values.unit || "ea",
              retail_price: priceCents / 100,
              was_price: previousCents && previousCents > priceCents ? previousCents / 100 : null,
              in_stock: values.inStock,
              image_url: photo?.url ?? null,
            }}
          />
        </div>
      </aside>
    </form>
  );
}
