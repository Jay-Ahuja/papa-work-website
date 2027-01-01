import type { Metadata } from "next";
import Link from "next/link";
import { notFound, permanentRedirect } from "next/navigation";
import { JsonLd } from "@/components/JsonLd";
import { SiteNav } from "@/components/SiteNav";
import { getCatalog } from "@/lib/products";
import { HOURS, PHONE, PHONE_HREF, SITE_URL, STREET, shopCategoryHref, ZIP } from "@/lib/site";

interface Props {
  params: Promise<{ sku: string }>;
}

async function findProduct({ params }: Props) {
  let { sku } = await params;
  try {
    sku = decodeURIComponent(sku);
  } catch {
    return {}; // malformed percent-encoding
  }
  const { products, movedSkus } = await getCatalog();
  return {
    product: products.find((p) => p.sku === sku),
    movedTo: Object.hasOwn(movedSkus, sku) ? movedSkus[sku] : undefined,
  };
}

export async function generateMetadata(props: Props): Promise<Metadata> {
  const { product } = await findProduct(props);
  if (!product) return {};
  const price = `$${product.retail_price.toFixed(2)}`;
  return {
    title: `${product.description} — ${price}/${product.unit} | Jobsite Delivery`,
    description: `${product.description} in stock at our Richmond Hill, Queens yard — ${price} per ${product.unit}. Delivered to jobsites across NYC, Long Island & NJ. Call ${PHONE}.`,
    alternates: { canonical: `/product/${encodeURIComponent(product.sku)}` },
  };
}

export default async function ProductPage(props: Props) {
  const { product, movedTo } = await findProduct(props);
  if (!product && movedTo) permanentRedirect(`/product/${encodeURIComponent(movedTo)}`);
  if (!product) notFound();

  const price = product.retail_price.toFixed(2);
  const crumb = "text-slate no-underline";

  return (
    <div className="min-h-screen bg-paper font-body">
      <JsonLd
        data={{
          "@context": "https://schema.org",
          "@type": "Product",
          name: product.description,
          sku: product.sku,
          ...(product.image_url && { image: `${SITE_URL}${product.image_url}` }),
          description: `${product.description} — ${product.category} available for jobsite delivery across NYC, Long Island and New Jersey.`,
          category: product.category,
          offers: {
            "@type": "Offer",
            url: `${SITE_URL}/product/${product.sku}`,
            priceCurrency: "USD",
            price,
            availability: `https://schema.org/${product.in_stock ? "InStock" : "OutOfStock"}`,
            itemCondition: "https://schema.org/NewCondition",
            seller: { "@type": "HardwareStore", name: "New York Lumber & Building Materials" },
          },
        }}
      />
      <SiteNav />

      <div className="mx-auto max-w-[1000px] px-8 pt-4 text-[0.8rem] text-stone">
        <Link href="/shop" className={crumb}>
          Products
        </Link>
        {" / "}
        <Link href={shopCategoryHref(product.category)} className={crumb}>
          {product.category}
        </Link>
        {" / "}
        <span>{product.description}</span>
      </div>

      <div className="mx-auto grid max-w-[1000px] grid-cols-[repeat(auto-fit,minmax(300px,1fr))] items-start gap-10 px-8 pt-6 pb-12">
        <div className="relative border border-line bg-white">
          {product.image_url ? (
            <img src={product.image_url} alt={product.description} className="block h-auto w-full" />
          ) : (
            <div className="grid aspect-4/3 place-items-center bg-mist text-[0.9rem] text-slate">Photo coming soon</div>
          )}
          <span
            className={`absolute top-3 right-3 px-[0.6rem] py-1 font-code text-[0.65rem] font-bold tracking-[0.08em] text-white ${product.in_stock ? "bg-success" : "bg-danger"}`}
          >
            {product.in_stock ? "IN STOCK" : "CALL FOR AVAILABILITY"}
          </span>
        </div>

        <div>
          <div className="mb-3.5 inline-block bg-brand px-3.5 py-[0.3rem]">
            <span className="font-code text-[0.6rem] font-bold tracking-[0.12em] text-white uppercase">
              {product.category}
            </span>
          </div>
          <h1 className="mb-2 font-display text-[length:clamp(1.9rem,4vw,2.6rem)] leading-[1.05] font-normal text-ink">
            {product.description}
          </h1>
          <div className="mb-5 font-code text-[0.7rem] text-stone">SKU: {product.sku}</div>
          <div className="mb-6 flex items-baseline gap-2">
            <span className="font-display text-[2.6rem] leading-none text-ink">${price}</span>
            <span className="font-code text-[0.75rem] tracking-[0.05em] text-stone">
              PER {product.unit.toUpperCase()} · CONTRACTOR PRICING AVAILABLE
            </span>
          </div>
          <div className="mb-6 border-l-3 border-accent bg-cream px-4 py-3.5 text-[0.9rem] leading-[1.6] text-slate">
            Delivered to your jobsite across Queens, Brooklyn, NYC, Long Island &amp; NJ. Free delivery on orders $500+.
            Net-30 contractor accounts available.
          </div>
          <div className="mb-6 flex flex-wrap gap-3">
            <Link
              href={`/shop?search=${encodeURIComponent(product.sku)}`}
              className="bg-accent px-7 py-3.5 font-display text-[1rem] font-extrabold tracking-[0.06em] text-white no-underline"
            >
              ADD TO QUOTE
            </Link>
            <a
              href={PHONE_HREF}
              className="border border-line bg-white px-7 py-3.5 text-[0.9rem] font-bold text-ink no-underline"
            >
              {`Call ${PHONE}`}
            </a>
          </div>
          <div className="text-[0.8rem] leading-[1.7] text-stone">
            {`New York Lumber & Building Materials · ${STREET}, NY ${ZIP} · `}
            {HOURS}
          </div>
        </div>
      </div>
    </div>
  );
}
