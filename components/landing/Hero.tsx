import { Fragment } from "react";
import { Icon } from "@/components/Icon";
import { heroText, promos } from "@/lib/landing";
import { PHONE, PHONE_HREF } from "@/lib/site";

export function Hero() {
  return (
    <>
      <section className="relative flex min-h-[65vh] items-center overflow-hidden bg-hero bg-cover bg-center px-8 pt-18 pb-16 max-md:min-h-auto max-md:px-5 max-md:pt-12 max-md:pb-10">
        <div className="absolute inset-0 bg-hero-glow" />
        <div className="relative z-2 mx-auto max-w-[840px]">
          <div className="hero-eyebrow mb-6 inline-block opacity-0">
            <span className="bg-white px-4 py-1.5 font-display text-[0.8rem] font-normal tracking-[0.18em] text-brand uppercase">
              {heroText.eyebrow}
            </span>
          </div>
          <h1 className="hero-headline mb-5 font-display text-[length:clamp(2.75rem,7vw,4.5rem)] leading-none font-normal tracking-[0.02em] text-white opacity-0 max-md:text-[length:clamp(2rem,8vw,2.5rem)]">
            {heroText.headline.map((line, i) => (
              <Fragment key={line}>
                {i > 0 && <br />}
                {line}
              </Fragment>
            ))}
          </h1>
          <p className="hero-body mb-8 max-w-[560px] font-body text-[1.1rem] leading-[1.7] font-medium text-white-92 opacity-0">
            {heroText.body}
          </p>
          <div className="hero-cta-wrap flex flex-wrap gap-3 opacity-0">
            <a
              href="#contact"
              className="inline-flex items-center gap-2 bg-accent px-8 py-3.5 font-display text-[1rem] font-extrabold tracking-[0.06em] text-white no-underline"
            >
              REQUEST A QUOTE →
            </a>
            <a
              href={PHONE_HREF}
              className="inline-flex items-center gap-2 border-2 border-white-70 bg-white-12 px-8 py-3.5 font-body text-[1rem] font-bold text-white no-underline"
            >
              <Icon name="phone" size={16} /> {PHONE}
            </a>
          </div>
        </div>
      </section>

      <div className="flex justify-center gap-12 bg-ink px-8 py-3.5 font-display text-[0.8rem] font-bold tracking-[0.1em] text-white-80 max-md:flex-wrap max-md:gap-3 max-md:px-4 max-md:py-3 max-md:text-[0.7rem]">
        {promos.map((promo, i) => (
          <span key={promo} className={i === 1 ? "text-accent" : undefined}>
            {promo}
          </span>
        ))}
      </div>
    </>
  );
}
