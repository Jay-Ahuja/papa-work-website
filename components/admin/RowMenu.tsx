"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { type KeyboardEvent, useEffect, useLayoutEffect, useRef, useState, useTransition } from "react";
import { deleteFromListAction, setPricesAction, setPublishedAction } from "@/app/admin/actions";
import { formatCents } from "@/lib/admin/fields";
import type { AdminProduct } from "@/lib/admin/products";
import { FormDialog } from "./ActionDialog";
import { attempt } from "./attempt";
import { inputClass } from "./ui";

const itemClass =
  "block w-full cursor-pointer border-none bg-transparent px-4 py-2.5 text-left font-body text-[0.95rem] font-semibold text-ink no-underline hover:bg-mist focus:bg-mist focus:outline-none";
const GAP = 4;

/** The three dots at the end of a product's row. */
export function RowMenu({ product: p }: { product: AdminProduct }) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const trigger = useRef<HTMLButtonElement>(null);
  const menu = useRef<HTMLDivElement>(null);
  const [open, setOpen] = useState(false);
  const [dialog, setDialog] = useState<"price" | "delete">();
  const [error, setError] = useState("");
  const [pending, startTransition] = useTransition();

  // A popover sits above everything, so the table's edges can't cut the menu off.
  useLayoutEffect(() => {
    if (!open || !menu.current || !trigger.current) return;
    menu.current.showPopover();
    const button = trigger.current.getBoundingClientRect();
    const { offsetHeight: height, offsetWidth: width } = menu.current;
    const fitsBelow = button.bottom + GAP + height <= window.innerHeight;
    menu.current.style.top = `${Math.max(GAP, fitsBelow ? button.bottom + GAP : button.top - GAP - height)}px`;
    menu.current.style.left = `${Math.max(GAP, button.right - width)}px`;
    menu.current.querySelector<HTMLElement>("[role=menuitem]")?.focus({ preventScroll: true });
  }, [open]);

  useEffect(() => {
    if (!open) return;
    const close = () => setOpen(false);
    const closeOutside = ({ target }: PointerEvent) => {
      if (!menu.current?.contains(target as Node) && !trigger.current?.contains(target as Node)) close();
    };
    document.addEventListener("pointerdown", closeOutside);
    window.addEventListener("scroll", close, { capture: true, passive: true });
    window.addEventListener("resize", close);
    return () => {
      document.removeEventListener("pointerdown", closeOutside);
      window.removeEventListener("scroll", close, { capture: true });
      window.removeEventListener("resize", close);
    };
  }, [open]);

  function closeMenu() {
    trigger.current?.focus({ preventScroll: true });
    setOpen(false);
  }

  function onKeyDown(event: KeyboardEvent) {
    if (event.key === "Escape") return closeMenu();
    if (event.key === "Tab") return setOpen(false);
    const items = [...menu.current!.querySelectorAll<HTMLElement>("[role=menuitem]")];
    const current = items.indexOf(document.activeElement as HTMLElement);
    const next = { ArrowDown: current + 1, ArrowUp: current - 1, Home: 0, End: items.length - 1 }[event.key];
    if (next === undefined) return;
    event.preventDefault();
    items.at(next % items.length)?.focus();
  }

  const openDialog = (name: "price" | "delete") => {
    closeMenu();
    setDialog(name);
  };

  async function deleteProduct() {
    const result = await deleteFromListAction(p.id);
    if (!result.error) {
      // Stay where you are in the list; the page then offers to undo it.
      const query = new URLSearchParams(searchParams);
      query.set("deleted", String(p.id));
      router.replace(`/admin?${query}`, { scroll: false });
    }
    return result;
  }

  return (
    <>
      <button
        ref={trigger}
        type="button"
        aria-label={`Actions for ${p.name}`}
        aria-haspopup="menu"
        aria-expanded={open}
        disabled={pending}
        onClick={() => setOpen(!open)}
        onKeyDown={(event) => {
          if (event.key !== "ArrowDown") return;
          event.preventDefault();
          setOpen(true);
        }}
        className={`grid size-10 cursor-pointer place-items-center border-none text-ink hover:bg-line disabled:opacity-40 ${open ? "bg-line" : "bg-transparent"}`}
      >
        <svg width="20" height="20" viewBox="0 0 20 20" fill="currentColor" aria-hidden="true">
          <circle cx="10" cy="4" r="1.8" />
          <circle cx="10" cy="10" r="1.8" />
          <circle cx="10" cy="16" r="1.8" />
        </svg>
      </button>
      {error && (
        <p role="alert" className="max-w-[180px] text-[0.8rem] font-semibold text-[#b91c1c]">
          {error}
        </p>
      )}

      {open && (
        <div
          ref={menu}
          popover="manual"
          role="menu"
          aria-label={`Actions for ${p.name}`}
          onKeyDown={onKeyDown}
          className="fixed inset-auto w-[200px] border border-line bg-white py-1.5 shadow-lift"
        >
          <Link role="menuitem" tabIndex={-1} href={`/admin/products/${p.id}`} className={itemClass}>
            Edit
          </Link>
          {p.published && (
            <a
              role="menuitem"
              tabIndex={-1}
              href={`/product/${encodeURIComponent(p.sku)}`}
              target="_blank"
              onClick={closeMenu}
              className={itemClass}
            >
              View in shop
            </a>
          )}
          <button type="button" role="menuitem" tabIndex={-1} onClick={() => openDialog("price")} className={itemClass}>
            Change price
          </button>
          <Link role="menuitem" tabIndex={-1} href={`/admin/products/new?from=${p.id}`} className={itemClass}>
            Duplicate
          </Link>
          <button
            type="button"
            role="menuitem"
            tabIndex={-1}
            onClick={() => {
              closeMenu();
              startTransition(async () =>
                setError((await attempt(() => setPublishedAction(p.id, !p.published))).error ?? ""),
              );
            }}
            className={itemClass}
          >
            {p.published ? "Move to drafts" : "Publish"}
          </button>
          <div role="separator" className="my-1.5 h-px bg-line" />
          <button
            type="button"
            role="menuitem"
            tabIndex={-1}
            onClick={() => openDialog("delete")}
            className={`${itemClass} text-[#b91c1c]!`}
          >
            Delete
          </button>
        </div>
      )}

      {dialog === "price" && (
        <FormDialog
          title="CHANGE PRICE"
          confirm="Save price"
          action={setPricesAction.bind(null, p.id)}
          onClose={() => setDialog(undefined)}
        >
          <p className="mb-4">{p.name}</p>
          <div className="grid grid-cols-2 gap-4">
            <label className="block font-bold text-ink">
              Price (USD)
              <input
                name="price"
                defaultValue={formatCents(p.priceCents)}
                inputMode="decimal"
                autoComplete="off"
                autoFocus
                onFocus={(event) => event.target.select()}
                className={`${inputClass} mt-1 font-normal`}
              />
            </label>
            <label className="block font-bold text-ink">
              Previous price
              <input
                name="previousPrice"
                defaultValue={p.previousPriceCents ? formatCents(p.previousPriceCents) : ""}
                inputMode="decimal"
                autoComplete="off"
                className={`${inputClass} mt-1 font-normal`}
              />
            </label>
          </div>
          <p className="mt-2 text-[0.85rem] text-slate">
            Fill in a previous price to show SALE in the shop, or leave it empty.
          </p>
        </FormDialog>
      )}
      {dialog === "delete" && (
        <FormDialog
          title="DELETE THIS PRODUCT?"
          confirm="Delete product"
          danger
          action={deleteProduct}
          onClose={() => setDialog(undefined)}
        >
          {p.name} will leave the shop now. You can restore it later from Deleted.
        </FormDialog>
      )}
    </>
  );
}
