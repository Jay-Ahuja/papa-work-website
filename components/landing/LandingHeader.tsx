import { Icon } from "@/components/Icon";
import { Logo } from "@/components/Logo";
import { DesktopNavLinks, MobileNavLinks, navBarClass } from "@/components/NavLinks";
import { SearchForm } from "@/components/SearchForm";
import { HOURS, PHONE, PHONE_HREF, STREET } from "@/lib/site";

const info = "flex items-center gap-1.5";

export function LandingHeader() {
  return (
    <>
      <div className="flex items-center justify-between bg-ink px-8 py-1.5 text-[0.75rem] tracking-[0.01em] text-white-55 max-md:flex-wrap max-md:gap-1 max-md:px-4 max-md:text-[0.65rem]">
        <div className="flex items-center gap-6">
          <span className={info}>
            <Icon name="pin" size={12} /> {STREET}
          </span>
          <span className={info}>
            <Icon name="phone" size={12} /> {PHONE}
          </span>
          <span className={info}>
            <Icon name="clock" size={12} /> {HOURS}
          </span>
        </div>
        <div className="flex gap-5 max-md:hidden">
          <a href="/shop" className="font-semibold text-white-55 no-underline">
            Products
          </a>
          <a href={PHONE_HREF} className="font-bold text-accent no-underline">
            {PHONE}
          </a>
        </div>
      </div>

      <nav className={navBarClass}>
        <a href="/" className="flex shrink-0 items-center no-underline">
          <Logo size={56} className="max-md:size-10" />
        </a>
        <MobileNavLinks quoteHref="#contact" />
        <SearchForm
          placeholder="Search products, categories, SKUs..."
          className="flex max-md:order-3 max-md:w-full max-md:max-w-full max-md:basis-full"
          inputClassName="rounded-none bg-white"
        />
        <DesktopNavLinks quoteHref="#contact" />
      </nav>
    </>
  );
}
