import type { Metadata } from "next";
import { permanentRedirect } from "next/navigation";
import { Shop } from "@/components/shop/Shop";
import { countCategories, getCatalog, queryProducts } from "@/lib/products";
import { PHONE, shopCategoryHref } from "@/lib/site";

interface Props {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}

const first = (value: string | string[] | undefined) => (Array.isArray(value) ? value[0] : value);

export async function generateMetadata({ searchParams }: Props): Promise<Metadata> {
  const category = first((await searchParams).category);
  if (!category) {
    return {
      title: "Products & Contractor Pricing",
      description:
        "Browse lumber, drywall, roofing, concrete, and all building materials. Request a quote for contractor pricing with jobsite delivery.",
      alternates: { canonical: "/shop" },
    };
  }
  return {
    title: `${category} — Contractor Prices & Jobsite Delivery`,
    description: `${category} in stock at our Richmond Hill, Queens yard. Contractor pricing, delivered to jobsites across NYC, Long Island, and NJ. Call ${PHONE}.`,
    alternates: { canonical: shopCategoryHref(category) },
  };
}

export default async function ShopPage({ searchParams }: Props) {
  const params = await searchParams;
  const category = first(params.category);
  const search = first(params.search);
  const { products, movedCategories } = await getCatalog();

  // Links to a category that was renamed or merged in the admin panel.
  if (category && Object.hasOwn(movedCategories, category) && !products.some((p) => p.category === category)) {
    permanentRedirect(shopCategoryHref(movedCategories[category]));
  }

  return (
    <Shop
      {...queryProducts(products, { category, search, page: first(params.page) })}
      categories={countCategories(products)}
      activeCategory={category}
      searchQuery={search}
    />
  );
}
