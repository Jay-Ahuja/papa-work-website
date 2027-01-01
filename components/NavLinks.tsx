import { PHONE_HREF } from "@/lib/site";

const mobileButton =
  "px-3 py-[0.4rem] font-display text-[0.8rem] font-extrabold tracking-[0.06em] text-white no-underline";

export function MobileNavLinks({ quoteHref }: { quoteHref: string }) {
  return (
    <div className="ml-auto hidden items-center gap-2 text-[0.75rem] max-md:flex" data-testid="mobile-nav">
      <a href={PHONE_HREF} className={`bg-accent ${mobileButton}`}>
        📞 CALL
      </a>
      <a href={quoteHref} className={`bg-ink ${mobileButton}`}>
        QUOTE
      </a>
    </div>
  );
}

export function DesktopNavLinks({
  sectionBase = "",
  quoteHref,
  className = "",
}: {
  sectionBase?: string;
  quoteHref: string;
  className?: string;
}) {
  const links = [
    { label: "Shop", href: "/shop" },
    { label: "Services", href: `${sectionBase}#services` },
    { label: "Delivery", href: `${sectionBase}#delivery` },
    { label: "Contact", href: `${sectionBase}#contact` },
  ];
  return (
    <div className={`flex items-center gap-6 text-[0.85rem] max-md:hidden ${className}`} data-testid="desktop-nav">
      {links.map((link) => (
        <a key={link.label} href={link.href} className="font-body font-bold text-ink no-underline">
          {link.label}
        </a>
      ))}
      <a
        href={quoteHref}
        className="bg-accent px-6 py-[0.55rem] font-display text-[0.85rem] font-extrabold tracking-[0.06em] text-white no-underline"
      >
        GET A QUOTE
      </a>
    </div>
  );
}

export const navBarClass =
  "sticky top-0 z-100 flex h-[72px] items-center gap-6 border-b-4 border-accent bg-white px-8 shadow-nav max-md:h-auto max-md:flex-wrap max-md:gap-2 max-md:px-4 max-md:py-2";
