import { reasons } from "@/lib/landing";
import { Accent, SectionHeading } from "./SectionHeading";

export function WhyUs() {
  return (
    <section className="bg-brand px-8 py-20 max-md:px-4 max-md:py-12">
      <div className="mx-auto max-w-[1200px]">
        <div className="reveal mb-14 text-center">
          <SectionHeading eyebrow="WHY CONTRACTORS CHOOSE US" className="text-white">
            NOT A BIG BOX. <Accent>BETTER.</Accent>
          </SectionHeading>
        </div>
        <div
          data-stagger
          className="grid grid-cols-[repeat(4,1fr)] gap-0 max-md:grid-cols-[1fr_1fr] max-xs:grid-cols-[1fr]"
        >
          {reasons.map((reason, i) => (
            <div
              key={reason.num}
              data-stagger-item
              className={`px-6 py-8 max-md:px-4 max-md:py-6 ${i > 0 ? "border-l border-white-10 max-md:border-l-0" : ""}`}
            >
              <div className="mb-3 font-display text-[3rem] leading-none text-accent">{reason.num}</div>
              <h3 className="mb-2 font-body text-[1.1rem] font-extrabold text-white">{reason.title}</h3>
              <p className="font-body text-[0.85rem] leading-[1.6] font-normal text-white-65">{reason.desc}</p>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
