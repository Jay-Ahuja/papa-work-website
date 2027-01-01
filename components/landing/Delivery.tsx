import { deliveryAreas, deliveryBody } from "@/lib/landing";
import { SITE_NAME, STREET } from "@/lib/site";
import { Accent, SectionHeading } from "./SectionHeading";

const MAP_SRC =
  "https://www.google.com/maps/embed?pb=!1m18!1m12!1m3!1d3023.5!2d-73.8315!3d40.6965!2m3!1f0!2f0!3f0!3m2!1i1024!2i768!4f13.1!3m3!1m2!1s0x89c25e4d3e83b3f7%3A0x1234567890abcdef!2s109-11+Atlantic+Ave%2C+Richmond+Hill%2C+NY+11418!5e0!3m2!1sen!2sus!4v1700000000000!5m2!1sen!2sus";

export function Delivery() {
  return (
    <section id="delivery" className="bg-paper px-8 py-20 max-md:px-4 max-md:py-12">
      <div className="mx-auto grid max-w-[1200px] grid-cols-[1fr_1fr] items-center gap-16 max-md:grid-cols-[1fr] max-md:gap-8">
        <div className="reveal">
          <SectionHeading eyebrow="DELIVERY AREA">
            We bring it <Accent>to you</Accent>.
          </SectionHeading>
          <p className="mt-4 mb-6 font-body text-[0.95rem] leading-[1.7] font-normal text-slate">{deliveryBody}</p>
          {deliveryAreas.map((area) => (
            <div key={area.name} className="flex items-center gap-3 border-b border-line py-3">
              <div className={`shrink-0 ${area.primary ? "size-[10px] bg-accent" : "size-[6px] bg-brand"}`} />
              <div>
                <span className="font-body text-[0.9rem] font-extrabold text-ink">{area.name}</span>
                <span className="ml-2 font-body text-[0.75rem] font-normal text-stone">{area.sub}</span>
              </div>
            </div>
          ))}
          <a
            href="#contact"
            className="mt-6 inline-flex items-center gap-2 bg-accent px-6 py-3 font-display text-[0.85rem] font-extrabold tracking-[0.08em] text-white no-underline"
          >
            CHECK AVAILABILITY →
          </a>
        </div>
        <div className="reveal flex flex-col border border-line bg-white">
          <iframe
            src={MAP_SRC}
            width="100%"
            height="100%"
            className="block min-h-[360px] border-0"
            allowFullScreen
            loading="lazy"
            referrerPolicy="no-referrer-when-downgrade"
            title={`${SITE_NAME} - ${STREET}, NY`}
          />
        </div>
      </div>
    </section>
  );
}
