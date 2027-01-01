import { categoryTiles } from "@/lib/landing";
import { shopCategoryHref } from "@/lib/site";
import { Accent, SectionHeading } from "./SectionHeading";

const tileSize = {
  lg: "col-span-6 row-span-2 min-h-[280px]",
  wide: "col-span-6 row-span-1 min-h-[160px]",
  sm: "col-span-3 row-span-1 min-h-[160px]",
};

export function Categories() {
  return (
    <section id="categories" className="bg-white px-8 py-20 max-md:px-4 max-md:py-12">
      <div className="mx-auto max-w-[1200px]">
        <div className="reveal mb-12">
          <SectionHeading eyebrow="SHOP BY CATEGORY">
            Everything you need, <Accent>in stock</Accent>.
          </SectionHeading>
        </div>
        <div
          data-stagger
          className="grid grid-cols-[repeat(12,1fr)] gap-px bg-line max-md:grid-cols-[1fr_1fr] max-xs:grid-cols-[1fr]"
        >
          {categoryTiles.map((tile) => {
            const large = tile.size === "lg";
            return (
              // The ! classes keep the tile itself still while the stagger runs,
              // exactly as the original stylesheet does.
              <a
                key={tile.name}
                href={shopCategoryHref(tile.name)}
                data-stagger-item
                className={`group relative flex transform-[translateY(0)]! flex-col justify-end overflow-hidden border-none bg-ink no-underline opacity-100! transition-all duration-200 ease-[ease] hover:brightness-[1.15] max-md:col-span-1 max-md:row-span-1 max-md:min-h-[140px] ${tileSize[tile.size]}`}
              >
                <img
                  src={tile.img}
                  alt={tile.name}
                  loading="lazy"
                  className="absolute inset-0 h-full w-full object-cover opacity-35 group-hover:opacity-50"
                />
                <div className={`relative z-1 ${large ? "px-6 py-8" : "p-4"}`}>
                  <div className="mb-1.5 font-code text-[0.6rem] font-bold tracking-[0.14em] text-accent uppercase">
                    {tile.name.toUpperCase()}
                  </div>
                  <div
                    className={`mb-1 font-body leading-[1.2] font-extrabold text-white ${large ? "text-[1.5rem]" : "text-[1rem]"}`}
                  >
                    {tile.name}
                  </div>
                  <div
                    className={`font-body leading-[1.5] font-normal text-white-65 ${large ? "text-[0.9rem]" : "text-[0.8rem]"}`}
                  >
                    {tile.desc}
                  </div>
                </div>
              </a>
            );
          })}
        </div>
      </div>
    </section>
  );
}
