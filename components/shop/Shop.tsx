"use client";

import Link from "next/link";
import { type ReactNode, useState } from "react";
import { SiteNav } from "@/components/SiteNav";
import type { CategoryCount, Product } from "@/lib/products";
import { shopCategoryHref } from "@/lib/site";
import { ProductCard } from "./ProductCard";
import { QuoteModal, useQuoteForm } from "./QuoteModal";
import { QuoteSuccess } from "./QuoteSuccess";
import { formatTotal, useQuote } from "./useQuote";

interface ShopProps {
  products: Product[];
  categories: CategoryCount[];
  activeCategory?: string;
  searchQuery?: string;
  total: number;
  page: number;
  pages: number;
}

function FilterLink({ href, active, children }: { href: string; active: boolean; children: ReactNode }) {
  return (
    <Link
      href={href}
      className={`border px-3.5 py-1.5 text-[0.8rem] no-underline max-md:shrink-0 max-md:px-2.5 max-md:text-[0.7rem] max-md:whitespace-nowrap ${
        active ? "border-ink bg-ink font-bold text-white" : "border-line bg-white font-medium text-graphite"
      }`}
    >
      {children}
    </Link>
  );
}

export function Shop({ products, categories, activeCategory, searchQuery, total, page, pages }: ShopProps) {
  const quote = useQuote();
  const [form, setForm] = useQuoteForm();
  const [modalOpen, setModalOpen] = useState(false);
  const [error, setError] = useState("");
  const [submitted, setSubmitted] = useState(false);

  if (submitted) return <QuoteSuccess />;

  const pageHref = (n: number) => {
    const params = new URLSearchParams();
    if (activeCategory) params.set("category", activeCategory);
    if (searchQuery) params.set("search", searchQuery);
    if (n > 1) params.set("page", String(n));
    const query = params.toString();
    return `/shop${query ? `?${query}` : ""}`;
  };
  const pagerLink = "border border-line bg-white px-4 py-[0.55rem] font-semibold text-ink no-underline";

  return (
    <div className="min-h-screen bg-paper font-body">
      <SiteNav />

      {quote.items.length > 0 && (
        <div
          data-testid="quote-bar"
          className="sticky top-[72px] z-99 flex items-center justify-center gap-4 bg-brand px-8 py-2 text-[0.85rem] text-white shadow-bar max-md:top-14 max-md:flex-wrap max-md:gap-2 max-md:px-4 max-md:text-[0.75rem] max-xs:text-[0.7rem]"
        >
          <span className="font-code font-bold tracking-[0.06em]">
            {quote.items.length} ITEM{quote.items.length !== 1 ? "S" : ""} IN QUOTE
          </span>
          <span className="opacity-60">|</span>
          <span className="font-code">EST. ${formatTotal(quote.total)}</span>
          <button
            onClick={() => setModalOpen(true)}
            className="cursor-pointer border-none bg-accent px-4 py-1.5 font-display text-[0.85rem] font-bold tracking-[0.1em] text-white"
          >
            REVIEW QUOTE
          </button>
        </div>
      )}

      <div className="border-b border-line bg-white px-8 py-6 max-md:p-4">
        <div className="mx-auto max-w-[1200px]">
          <div className="mb-4">
            <span className="bg-cream px-3 py-1 font-code text-[0.65rem] font-bold tracking-[0.14em] text-accent uppercase">
              CONTRACTOR PRICING
            </span>
            <h1 className="mt-2 font-display text-[length:clamp(1.75rem,3.5vw,2.5rem)] leading-none font-normal text-ink">
              {searchQuery ? `SEARCH: "${searchQuery}"` : activeCategory ? activeCategory.toUpperCase() : "ALL PRODUCTS"}
            </h1>
          </div>
          <div
            data-testid="filters"
            className="flex flex-wrap gap-2 max-md:flex-nowrap max-md:gap-1.5 max-md:overflow-x-auto max-md:pb-2 max-md:[scrollbar-width:none]"
          >
            <FilterLink href="/shop" active={!activeCategory}>
              All
            </FilterLink>
            {categories.map((c) => (
              <FilterLink key={c.category} href={shopCategoryHref(c.category)} active={activeCategory === c.category}>
                {c.category} ({c.count})
              </FilterLink>
            ))}
          </div>
        </div>
      </div>

      <div className="mx-auto max-w-[1200px] p-8 max-md:p-4">
        {products.length > 0 ? (
          <>
            <div className="grid grid-cols-[repeat(auto-fill,minmax(220px,1fr))] gap-4 max-md:grid-cols-[1fr_1fr] max-md:gap-2.5">
              {products.map((p) => (
                <ProductCard key={p.sku} product={p} quote={quote} showCategory={!activeCategory} />
              ))}
            </div>
            {pages > 1 && (
              <nav
                aria-label="Pages"
                className="mt-8 grid grid-cols-[1fr_auto_1fr] items-center gap-4 font-body text-[0.9rem] text-slate max-md:grid-cols-[1fr_1fr]"
              >
                {page > 1 ? (
                  <Link href={pageHref(page - 1)} className={`justify-self-start ${pagerLink}`}>
                    ← Previous
                  </Link>
                ) : (
                  <span />
                )}
                <span className="max-md:[grid-area:1/1/auto/-1] max-md:text-center">
                  Page {page} of {pages} · {total} products
                </span>
                {page < pages ? (
                  <Link href={pageHref(page + 1)} className={`justify-self-end ${pagerLink}`}>
                    Next →
                  </Link>
                ) : (
                  <span />
                )}
              </nav>
            )}
          </>
        ) : (
          <div className="px-8 py-16 text-center">
            <div className="mb-3 font-display text-[2rem] text-ink">NO PRODUCTS FOUND</div>
            <p className="text-slate">Try a different search or browse all products.</p>
            <Link href="/shop" className="font-semibold text-accent no-underline">
              ← Back to all products
            </Link>
          </div>
        )}
      </div>

      {modalOpen && (
        <QuoteModal
          quote={quote}
          form={form}
          setForm={setForm}
          error={error}
          setError={setError}
          onClose={() => setModalOpen(false)}
          onSubmitted={() => setSubmitted(true)}
        />
      )}
    </div>
  );
}
