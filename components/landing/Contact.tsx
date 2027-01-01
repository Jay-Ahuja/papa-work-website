import { Icon } from "@/components/Icon";
import { ctaBody } from "@/lib/landing";
import { EMAIL, HOURS, PHONE, PHONE_HREF, STREET } from "@/lib/site";
import { SectionHeading } from "./SectionHeading";

const button =
  "inline-flex items-center gap-2 px-8 py-3.5 font-display text-[1rem] font-extrabold tracking-[0.06em] text-white no-underline";

export function Contact() {
  return (
    <section id="contact" className="bg-white px-8 py-24 max-md:px-4 max-md:py-12">
      <div className="reveal mx-auto max-w-[800px] text-center">
        <SectionHeading eyebrow="GET STARTED" className="mb-4 text-ink">
          READY TO ORDER?
        </SectionHeading>
        <p className="mx-auto mb-8 max-w-[480px] font-body text-[1.05rem] leading-[1.7] font-normal text-slate">
          {ctaBody}
        </p>
        <div className="flex flex-wrap justify-center gap-3 max-md:flex-col max-md:items-stretch">
          <a href={PHONE_HREF} className={`bg-accent ${button}`}>
            <Icon name="phone" size={18} /> {PHONE}
          </a>
          <a href={`mailto:${EMAIL}`} className={`bg-ink ${button}`}>
            <Icon name="mail" size={18} /> EMAIL US
          </a>
        </div>
        <div className="mt-10 flex justify-center gap-10 font-body text-[0.8rem] font-medium text-stone max-md:flex-col max-md:gap-1 max-md:text-center">
          <span>{STREET}, NY</span>
          <span>{HOURS}</span>
          <span>Same-day before noon</span>
        </div>
      </div>
    </section>
  );
}
