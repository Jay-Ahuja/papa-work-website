import { Logo } from "@/components/Logo";
import { DesktopNavLinks, MobileNavLinks, navBarClass } from "@/components/NavLinks";
import { SearchForm } from "@/components/SearchForm";
import { HOURS, PHONE, STREET } from "@/lib/site";

/** Header for every page except the landing page. */
export function SiteNav() {
  return (
    <>
      <div className="flex items-center justify-between bg-ink px-8 py-1.5 text-[0.75rem] tracking-[0.01em] text-white-85 max-md:flex-wrap max-md:gap-1 max-md:px-4 max-md:text-[0.65rem]">
        <div className="flex items-center gap-6 max-md:flex-wrap max-md:gap-2">
          <span>{STREET}</span>
          <span>{PHONE}</span>
          <span>{HOURS}</span>
        </div>
        <div className="flex gap-5 max-md:hidden">
          <a href="/shop" className="font-semibold text-white-90 no-underline">
            Products
          </a>
        </div>
      </div>

      <nav className={navBarClass}>
        <a href="/" className="flex shrink-0 items-center no-underline">
          <Logo size={56} className="max-md:size-10" />
        </a>
        <MobileNavLinks quoteHref="/shop" />
        <SearchForm placeholder="Search products..." className="flex max-md:hidden" />
        <DesktopNavLinks sectionBase="/" quoteHref="/shop" className="shrink-0" />
      </nav>
    </>
  );
}
