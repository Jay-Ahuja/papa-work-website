import Link from "next/link";
import { ActionButton } from "@/components/admin/ActionDialog";
import { ProductFilters } from "@/components/admin/ProductFilters";
import { RowMenu } from "@/components/admin/RowMenu";
import { StockSwitch } from "@/components/admin/StockSwitch";
import {
  Banner,
  cellClass,
  headCellClass,
  PageTitle,
  panelClass,
  plainButton,
  plural,
  primaryButton,
  Thumbnail,
} from "@/components/admin/ui";
import { requireAdmin } from "@/lib/admin/auth";
import { listCategories } from "@/lib/admin/categories";
import { cleanText, formatCents } from "@/lib/admin/fields";
import { getAdminProduct, listProducts, SHOW, type Show } from "@/lib/admin/products";
import { restoreProductAction } from "../actions";

interface Props {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}

const toId = (value: unknown) => (/^\d{1,9}$/.test(String(value)) ? Number(value) : undefined);

export default async function ProductsPage({ searchParams }: Props) {
  await requireAdmin();
  const params = await searchParams;
  const search = cleanText(params.q);
  const categoryId = toId(params.category);
  const show = SHOW.includes(params.show as Show) ? (params.show as Show) : "all";
  const deletedId = toId(params.deleted);

  const [{ products, total, page, pages }, categories, deleted] = await Promise.all([
    listProducts({ search, categoryId, show, page: toId(params.page) ?? 1 }),
    listCategories(),
    deletedId ? getAdminProduct(deletedId) : undefined,
  ]);

  const pageHref = (n: number) => {
    const query = new URLSearchParams();
    if (search) query.set("q", search);
    if (categoryId) query.set("category", String(categoryId));
    if (show !== "all") query.set("show", show);
    if (n > 1) query.set("page", String(n));
    return `/admin${query.size ? `?${query}` : ""}`;
  };
  const filtered = Boolean(search || categoryId || show !== "all");

  return (
    <>
      <PageTitle
        actions={
          <Link href="/admin/products/new" className={primaryButton}>
            + Add product
          </Link>
        }
      >
        PRODUCTS
      </PageTitle>

      {deleted?.deletedAt && (
        // Fixed to the window: the product may have been deleted far down the list.
        <div className="fixed inset-x-4 bottom-4 z-10 mx-auto max-w-[640px] border border-line shadow-lift [&>div]:mb-0">
          <Banner tone="success">
            <span className="min-w-0 flex-1">{deleted.name} was deleted and is no longer in the shop.</span>
            <ActionButton action={restoreProductAction.bind(null, deleted.id)} className={plainButton}>
              Undo
            </ActionButton>
            <Link href={pageHref(page)} replace scroll={false} className="font-semibold text-ink">
              Dismiss
            </Link>
          </Banner>
        </div>
      )}

      <ProductFilters search={search} categoryId={categoryId} show={show} categories={categories} />

      <p className="mb-2 text-[0.9rem] text-slate" role="status">
        {plural(total, "product")}
        {filtered && (
          <>
            {" · "}
            <Link href="/admin" className="font-semibold text-brand">
              Clear filters
            </Link>
          </>
        )}
      </p>

      {products.length === 0 ? (
        <div className={`${panelClass} p-10 text-center`}>
          {filtered ? "No products match these filters." : "There are no products yet."}
        </div>
      ) : (
        <div className={`${panelClass} overflow-x-auto`}>
          <table className="w-full border-collapse text-[0.95rem]">
            <thead>
              <tr>
                <th className={`${headCellClass} w-[88px] max-md:w-[76px]`}>Photo</th>
                <th className={headCellClass}>Product</th>
                <th className={`${headCellClass} max-md:hidden`}>Category</th>
                <th className={`${headCellClass} text-right! max-md:hidden`}>Price</th>
                <th className={headCellClass}>In stock</th>
                <th className={`${headCellClass} w-[56px] px-2! max-md:w-[44px] max-md:px-0.5!`}>
                  <span className="sr-only">Actions</span>
                </th>
              </tr>
            </thead>
            <tbody>
              {products.map((p) => (
                <tr key={p.id} className="hover:bg-paper">
                  <td className={cellClass}>
                    <Thumbnail url={p.photoUrl} />
                  </td>
                  <td className={cellClass}>
                    <Link href={`/admin/products/${p.id}`} className="font-bold text-ink hover:text-brand">
                      {p.name}
                    </Link>
                    {!p.published && (
                      <span className="ml-2 inline-block bg-ink px-1.5 text-[0.7rem] font-bold tracking-[0.06em] text-white">
                        DRAFT
                      </span>
                    )}
                    <div className="text-[0.8rem] break-words text-slate">SKU {p.sku}</div>
                    <div className="text-[0.8rem] text-slate md:hidden">
                      {p.category} · ${formatCents(p.priceCents)} per {p.unit}
                    </div>
                  </td>
                  <td className={`${cellClass} max-md:hidden`}>{p.category}</td>
                  <td className={`${cellClass} text-right! whitespace-nowrap tabular-nums max-md:hidden`}>
                    <span className="font-bold text-ink">${formatCents(p.priceCents)}</span>
                    <span className="text-[0.8rem] text-slate"> per {p.unit}</span>
                    {p.previousPriceCents && (
                      <div className="text-[0.8rem] text-slate">
                        was <s>${formatCents(p.previousPriceCents)}</s>
                      </div>
                    )}
                  </td>
                  <td className={cellClass}>
                    <StockSwitch id={p.id} name={p.name} inStock={p.inStock} />
                  </td>
                  <td className={`${cellClass} px-2! max-md:px-0.5!`}>
                    <RowMenu product={p} />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {pages > 1 && (
        <nav aria-label="Pages" className="mt-5 flex items-center justify-between gap-4 text-[0.9rem] text-slate">
          {page > 1 ? (
            <Link href={pageHref(page - 1)} className={plainButton}>
              ← Previous
            </Link>
          ) : (
            <span />
          )}
          <span>
            Page {page} of {pages}
          </span>
          {page < pages ? (
            <Link href={pageHref(page + 1)} className={plainButton}>
              Next →
            </Link>
          ) : (
            <span />
          )}
        </nav>
      )}
    </>
  );
}
