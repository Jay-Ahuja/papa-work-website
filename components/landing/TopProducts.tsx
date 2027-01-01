import { topProducts } from "@/lib/landing";

export function TopProducts() {
  return (
    <section id="products" className="bg-paper px-8 py-20 max-md:px-4 max-md:py-12">
      <div className="mx-auto max-w-[1200px]">
        <div className="reveal mb-12 flex items-end justify-between max-md:mb-6 max-md:flex-col max-md:items-start max-md:gap-2">
          <div>
            <span className="font-display text-[0.8rem] font-normal tracking-[0.18em] text-accent uppercase">
              THIS WEEK
            </span>
            <h2 className="mt-0.5 font-display text-[length:clamp(2rem,4vw,2.75rem)] leading-none font-normal tracking-[0.01em] text-ink">
              TOP PRODUCTS
            </h2>
          </div>
          <a href="/shop" className="font-body text-[0.85rem] font-bold text-brand no-underline">
            Browse all &amp; request quote →
          </a>
        </div>
        <div data-stagger className="grid grid-cols-[repeat(3,1fr)] gap-6 max-md:grid-cols-[1fr] max-md:gap-4">
          {topProducts.map((product) => (
            <div
              key={product.name}
              data-stagger-item
              className="transform-[translateY(0)]! cursor-pointer border border-line bg-white opacity-100! transition-all duration-200 ease-[ease] hover:shadow-lift"
            >
              <div className="relative h-[140px] w-full overflow-hidden">
                <img src={product.img} alt={product.name} loading="lazy" className="h-full w-full object-cover" />
                <div className="absolute inset-0 bg-photo-fade" />
                <span className="absolute top-3 left-3 bg-brand px-2 py-[0.2rem] font-code text-[0.55rem] font-bold tracking-[0.12em] text-white uppercase">
                  {product.cat.toUpperCase()}
                </span>
                <span
                  className={`absolute top-3 right-3 px-2.5 py-[0.2rem] font-code text-[0.6rem] font-extrabold tracking-[0.08em] text-white uppercase ${product.stock === "Popular" ? "bg-accent" : "bg-success"}`}
                >
                  {product.stock}
                </span>
              </div>
              <div className="p-5">
                <div className="mb-2 font-body text-[1rem] leading-[1.3] font-extrabold text-ink">{product.name}</div>
                <div className="mt-3 flex items-center justify-between border-t border-mist pt-3 max-md:flex-col max-md:items-start max-md:gap-2">
                  <div>
                    <div className="font-display text-[1.25rem] tracking-[0.02em] text-ink">CALL FOR PRICE</div>
                    <div className="font-body text-[0.7rem] font-normal text-stone">per {product.unit}</div>
                  </div>
                  <a
                    href="/shop"
                    className="bg-ink px-4 py-2 font-display text-[0.75rem] font-extrabold tracking-[0.08em] text-white no-underline"
                  >
                    GET QUOTE
                  </a>
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
