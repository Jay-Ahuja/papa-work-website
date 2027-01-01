import type { MetadataRoute } from "next";
import { countCategories, getCatalog } from "@/lib/products";
import { regions } from "@/lib/regions";
import { SITE_URL, shopCategoryHref } from "@/lib/site";

// Built per request, so it follows changes made in the admin panel.
export const dynamic = "force-dynamic";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const { products } = await getCatalog();
  const url = (path: string) => `${SITE_URL}${path}`;
  const entries: MetadataRoute.Sitemap = [
    { url: url("/"), changeFrequency: "weekly", priority: 1 },
    { url: url("/shop"), changeFrequency: "daily", priority: 0.9 },
    ...regions.map((r) => ({
      url: url(`/delivery/${r.slug}`),
      changeFrequency: "monthly" as const,
      priority: 0.8,
    })),
    ...countCategories(products).map((c) => ({
      url: url(shopCategoryHref(c.category)),
      changeFrequency: "weekly" as const,
      priority: 0.7,
    })),
    ...products.map((p) => ({
      url: url(`/product/${encodeURIComponent(p.sku)}`),
      changeFrequency: "weekly" as const,
      priority: 0.6,
    })),
  ];
  const lastModified = new Date();
  return entries.map((entry) => ({ ...entry, lastModified }));
}
