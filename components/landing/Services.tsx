import { Icon } from "@/components/Icon";
import { services } from "@/lib/landing";
import { Accent, SectionHeading } from "./SectionHeading";

export function Services() {
  return (
    <section id="services" className="bg-white px-8 py-20 max-md:px-4 max-md:py-12">
      <div className="mx-auto max-w-[1200px]">
        <div className="reveal mb-14">
          <SectionHeading eyebrow="OUR SERVICES">
            Built for <Accent>contractors</Accent>.
          </SectionHeading>
        </div>
        <div data-stagger className="flex flex-col gap-0">
          {services.map((service) => (
            <div
              key={service.num}
              data-stagger-item
              className="grid grid-cols-[80px_1fr_1fr] border-t border-line py-10 max-md:grid-cols-[1fr] max-md:gap-0 max-md:py-6"
            >
              <div className={`font-display text-[2.25rem] leading-none ${service.numClass}`}>{service.num}</div>
              <div className="pr-8">
                <h3 className="mb-3 font-body text-[1.25rem] font-extrabold text-ink">{service.title}</h3>
                <p className="font-body text-[0.9rem] leading-[1.7] font-normal text-slate">{service.desc}</p>
              </div>
              <div>
                {service.features.map((feature) => (
                  <div key={feature} className="flex items-center gap-2.5 py-2">
                    <span className="text-[0.85rem] font-bold text-success">
                      <Icon name="check" size={14} />
                    </span>
                    <span className="font-body text-[0.85rem] font-medium text-graphite">{feature}</span>
                  </div>
                ))}
              </div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
