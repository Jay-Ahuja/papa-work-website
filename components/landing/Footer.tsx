import type { ReactNode } from "react";
import { Logo } from "@/components/Logo";
import { footerBlurb, footerServices, footerShop } from "@/lib/landing";
import { regions } from "@/lib/regions";
import { EMAIL, HOURS, PHONE, PHONE_HREF, SITE_NAME, STREET, shopCategoryHref } from "@/lib/site";

const item = "block py-[0.2rem] font-body text-[0.8rem] font-medium text-white-65 no-underline";

function Column({ title, children }: { title: string; children: ReactNode }) {
  return (
    <div>
      <h4 className="mb-3.5 font-display text-[0.75rem] font-normal tracking-[0.18em] text-white uppercase">{title}</h4>
      {children}
    </div>
  );
}

export function Footer() {
  return (
    <footer className="bg-ink px-8 pt-14 pb-6 text-white-75">
      <div className="mx-auto max-w-[1200px]">
        <div className="mb-10 border-b border-white-12 pb-8">
          <div className="mb-3 flex items-center gap-3">
            <Logo size={44} />
            <div>
              <div className="font-display text-[1.1rem] leading-none tracking-[0.02em] text-white">NY LUMBER</div>
              <div className="font-display text-[0.65rem] tracking-[0.14em] text-accent">BUILDING SUPPLY</div>
            </div>
          </div>
          <p className="max-w-[340px] font-body text-[0.85rem] leading-[1.7] font-normal text-white-65">{footerBlurb}</p>
        </div>

        <div className="mb-10 grid grid-cols-[repeat(4,1fr)] gap-8 max-md:grid-cols-[1fr_1fr] max-md:gap-6 max-xs:grid-cols-[1fr]">
          <Column title="SHOP">
            {footerShop.map((c) => (
              <a key={c.name} href={shopCategoryHref(c.slug)} className={item}>
                {c.name}
              </a>
            ))}
          </Column>
          <Column title="SERVICES">
            {footerServices.map((name) => (
              <a key={name} href="#services" className={item}>
                {name}
              </a>
            ))}
          </Column>
          <Column title="DELIVERY AREA">
            {regions.map((r) => (
              <a key={r.slug} href={`/delivery/${r.slug}`} className={item}>
                {r.name}
              </a>
            ))}
          </Column>
          <Column title="CONTACT">
            <a href={PHONE_HREF} className="block py-[0.2rem] font-body text-[0.9rem] font-bold text-accent no-underline">
              {PHONE}
            </a>
            <a href={`mailto:${EMAIL}`} className={item}>
              {EMAIL}
            </a>
            <span className={item}>{STREET}, NY</span>
            {/* "Mon-Sat: 6AM-6PM" with hyphens that don't break across lines */}
            <span className={item}>{HOURS.replace(" ", ": ").replaceAll("-", "‑")}</span>
          </Column>
        </div>

        <div className="flex items-center justify-between border-t border-white-8 pt-6 font-body text-[0.75rem] font-normal text-white-40 max-md:flex-col max-md:gap-2 max-md:text-center">
          <span>
            © {new Date().getFullYear()}
            {` ${SITE_NAME}`}
          </span>
          <span>Serving contractors since 2010</span>
        </div>
      </div>
    </footer>
  );
}
