import Link from "next/link";
import type { Product } from "@/lib/products";
import type { Quote } from "./useQuote";

const stepButton = "size-9 cursor-pointer border border-line bg-white font-body text-[1rem] font-bold";

export function ProductCard({
  product: p,
  quote,
  showCategory,
}: {
  product: Product;
  quote: Quote;
  showCategory: boolean;
}) {
  const inQuote = quote.items.find((i) => i.sku === p.sku);
  const href = `/product/${encodeURIComponent(p.sku)}`;

  return (
    <div
      data-testid="product-card"
      data-sku={p.sku}
      className={`flex min-w-0 flex-col border bg-white font-body transition-[border-color,box-shadow] duration-200 ease-[ease] hover:shadow-card ${inQuote ? "border-brand" : "border-line"}`}
    >
      <Link href={href} aria-label={p.description} className="relative block aspect-4/3 overflow-hidden bg-mist">
        {p.image_url ? (
          <img src={p.image_url} alt={p.description} loading="lazy" className="block h-full w-full object-cover" />
        ) : (
          <span className="absolute inset-0 grid place-items-center text-[0.8rem] text-stone">Photo coming soon</span>
        )}
        <span
          className={`absolute top-2 left-2 px-[0.45rem] py-[0.3rem] font-body text-[0.68rem] leading-none font-semibold tracking-[0.04em] text-white uppercase max-md:top-1.5 max-md:left-1.5 max-md:text-[0.58rem] ${p.in_stock ? "bg-success" : "bg-[#57534e]"}`}
        >
          {p.in_stock ? "In stock" : "Call for availability"}
        </span>
      </Link>

      <div className="flex flex-1 flex-col gap-1 px-3.5 pt-3 pb-3.5 max-md:px-2.5 max-md:pt-2 max-md:pb-2.5">
        {showCategory && (
          <div className="text-[0.7rem] font-semibold tracking-[0.06em] text-slate uppercase">{p.category}</div>
        )}
        <Link
          href={href}
          className="line-clamp-2 min-h-[2.6em] text-[0.95rem] leading-[1.3] font-semibold text-ink no-underline hover:text-brand max-md:text-[0.85rem]"
        >
          {p.description}
        </Link>
        <div className="text-[0.75rem] text-stone max-md:hidden">SKU {p.sku}</div>
        <div className="mt-auto flex flex-wrap items-baseline gap-1.5 pt-2">
          <span className="text-[1.25rem] font-bold text-ink tabular-nums max-md:text-[1.05rem]">
            ${p.retail_price.toFixed(2)}
          </span>
          <span className="text-[0.75rem] text-slate">per {p.unit}</span>
          {p.was_price ? (
            <span className="text-[0.75rem] text-stone">
              <s>${p.was_price.toFixed(2)}</s> <span className="font-bold tracking-[0.06em] text-accent">SALE</span>
            </span>
          ) : null}
        </div>

        {inQuote ? (
          <div className="mt-2 flex min-h-10 items-center gap-1.5">
            <button
              type="button"
              className={stepButton}
              onClick={() => quote.changeQty(p.sku, -1)}
              aria-label={`One less ${p.description}`}
            >
              -
            </button>
            <span className="min-w-7 text-center font-bold">{inQuote.qty}</span>
            <button
              type="button"
              className={stepButton}
              onClick={() => quote.changeQty(p.sku, 1)}
              aria-label={`One more ${p.description}`}
            >
              +
            </button>
            <button
              type="button"
              className="ml-auto h-9 cursor-pointer border-none bg-transparent px-1 font-body text-[0.8rem] font-semibold text-[#b91c1c] max-md:text-[0.72rem]"
              onClick={() => quote.remove(p.sku)}
            >
              Remove
            </button>
          </div>
        ) : (
          <button
            type="button"
            className="mt-2 min-h-10 w-full cursor-pointer border-none bg-accent px-2 py-[0.55rem] font-body text-[0.85rem] font-bold tracking-[0.02em] text-white hover:bg-accent-hover max-md:text-[0.8rem]"
            onClick={() => quote.add(p)}
          >
            + Add to quote
          </button>
        )}
      </div>
    </div>
  );
}
