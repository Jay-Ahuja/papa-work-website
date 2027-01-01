import { notFound } from "next/navigation";
import { ActionButton, ActionDialog } from "@/components/admin/ActionDialog";
import { ProductForm } from "@/components/admin/ProductForm";
import { Banner, PageTitle, plainButton, quietDangerButton } from "@/components/admin/ui";
import { requireAdmin } from "@/lib/admin/auth";
import { listCategories } from "@/lib/admin/categories";
import { countPhotoUses, getAdminProduct } from "@/lib/admin/products";
import { deleteProductAction, restoreProductAction } from "../../../actions";

interface Props {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ saved?: string }>;
}

export default async function EditProductPage({ params, searchParams }: Props) {
  await requireAdmin();
  const { id } = await params;
  const product = /^\d{1,9}$/.test(id) ? await getAdminProduct(Number(id)) : undefined;
  if (!product) notFound();

  if (product.deletedAt) {
    return (
      <>
        <PageTitle>EDIT PRODUCT</PageTitle>
        <Banner tone="error">
          <span>{product.name} has been deleted. Restore it to make changes.</span>
          <ActionButton action={restoreProductAction.bind(null, product.id)} className={plainButton}>
            Restore
          </ActionButton>
        </Banner>
      </>
    );
  }

  const { saved } = await searchParams;
  const [categories, otherPhotoUses] = await Promise.all([
    listCategories(),
    product.photoUrl ? countPhotoUses(product.photoUrl, product.id) : 0,
  ]);

  return (
    <>
      <PageTitle
        actions={
          <>
            {product.published && (
              <a href={`/product/${encodeURIComponent(product.sku)}`} target="_blank" className={plainButton}>
                View in shop
              </a>
            )}
            <ActionDialog
              trigger="Delete"
              triggerClass={quietDangerButton}
              title="DELETE THIS PRODUCT?"
              confirm="Delete product"
              danger
              action={deleteProductAction.bind(null, product.id)}
            >
              {product.name} will leave the shop now. You can restore it later from Deleted.
            </ActionDialog>
          </>
        }
      >
        EDIT PRODUCT
      </PageTitle>
      {saved && (
        <Banner key={saved} tone="success">
          <span>
            {saved === "new" ? "Product added." : "Changes saved."}{" "}
            {product.published ? "The shop is up to date." : "It's a draft, so it isn't in the shop yet."}
          </span>
          {/* Not a Link: a full page load warns about unsaved changes first. */}
          <a href="/admin/products/new" className="font-semibold text-brand">
            Add another product
          </a>
        </Banner>
      )}
      <ProductForm key={product.version} product={product} categories={categories} otherPhotoUses={otherPhotoUses} />
    </>
  );
}
