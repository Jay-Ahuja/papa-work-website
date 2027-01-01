import { ProductForm } from "@/components/admin/ProductForm";
import { Banner, PageTitle } from "@/components/admin/ui";
import { requireAdmin } from "@/lib/admin/auth";
import { listCategories } from "@/lib/admin/categories";
import { getAdminProduct } from "@/lib/admin/products";

interface Props {
  searchParams: Promise<{ from?: string }>;
}

export default async function NewProductPage({ searchParams }: Props) {
  await requireAdmin();
  // "Duplicate" in the product list: starts from another product's details.
  const { from } = await searchParams;
  const template = /^\d{1,9}$/.test(from ?? "") ? await getAdminProduct(Number(from)) : undefined;
  return (
    <>
      <PageTitle>ADD A PRODUCT</PageTitle>
      {template && (
        <Banner tone="success">
          Copied from {template.name}. Give the copy its own SKU and change what's different.
        </Banner>
      )}
      <ProductForm template={template} categories={await listCategories()} />
    </>
  );
}
