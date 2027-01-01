import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { JsonLd } from "@/components/JsonLd";
import { SiteNav } from "@/components/SiteNav";
import { getRegion, nearbyRegions } from "@/lib/regions";
import { HOURS, PHONE, PHONE_HREF, STREET, shopCategoryHref } from "@/lib/site";

interface Props {
  params: Promise<{ region: string }>;
}

const categories = [
  "Lumber & Studs",
  "Plywood & OSB",
  "Roofing",
  "Drywall",
  "Concrete & Masonry",
  "Insulation",
  "Fasteners & Hardware",
  "Electrical",
  "Plumbing",
  "Doors & Windows",
  "Siding",
  "Tools & Safety",
];

const steps = [
  {
    title: "Send the list",
    body: "Call (718) 559-0094 or build a quote on the shop page. We confirm stock and price the same day.",
  },
  {
    title: "Pick the window",
    body: "Tell us the jobsite address and when the crew needs it. We schedule the truck.",
  },
  {
    title: "Keep working",
    body: "Material lands where you want it — curb, driveway, or backyard. One invoice, Net-30 for accounts.",
  },
];

// Rendered per request, like the original. Prerendered files would also answer
// wrong-case URLs (/delivery/Queens) on case-insensitive disks such as macOS.
export const dynamic = "force-dynamic";

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const region = getRegion((await params).region);
  if (!region) return {};
  return {
    title: `${region.name} Lumber & Building Materials Delivery`,
    description: `${region.body.slice(0, 150)}… Call ${PHONE} for contractor pricing and jobsite delivery in ${region.name}.`,
    alternates: { canonical: `/delivery/${region.slug}` },
  };
}

export default async function DeliveryPage({ params }: Props) {
  const region = getRegion((await params).region);
  if (!region) notFound();

  const upper = region.name.toUpperCase();
  const section = "px-8 py-14 max-md:px-4 max-md:py-12";
  const heading = "font-display text-[1.75rem] font-normal text-ink";

  return (
    <div className="min-h-screen bg-paper font-body">
      <JsonLd
        data={{
          "@context": "https://schema.org",
          "@type": "Service",
          serviceType: "Building materials jobsite delivery",
          areaServed: region.areas.map((area) => ({ "@type": "Place", name: `${area}, ${region.name}` })),
          provider: {
            "@type": "HardwareStore",
            name: "New York Lumber & Building Materials",
            telephone: "+17185590094",
            address: {
              "@type": "PostalAddress",
              streetAddress: "109-11 Atlantic Ave",
              addressLocality: "Richmond Hill",
              addressRegion: "NY",
              postalCode: "11418",
              addressCountry: "US",
            },
          },
        }}
      />
      <SiteNav />

      <section className="bg-brand px-8 pt-16 pb-14 max-md:px-4 max-md:py-12">
        <div className="mx-auto max-w-[900px]">
          <span className="bg-white px-3 py-1 font-code text-[0.65rem] font-bold tracking-[0.14em] text-brand uppercase">
            DELIVERY AREA · {upper}
          </span>
          <h1 className="my-4 font-display text-[length:clamp(2.2rem,5vw,3.4rem)] leading-[1.05] font-normal text-white">
            {region.h1}
          </h1>
          <p className="mb-7 max-w-[640px] text-[1.05rem] leading-[1.7] text-white-80">{region.body}</p>
          <div className="flex flex-wrap gap-3">
            <a
              href={PHONE_HREF}
              className="bg-accent px-8 py-3.5 font-display text-[1rem] font-extrabold tracking-[0.06em] text-white no-underline"
            >
              {`CALL ${PHONE}`}
            </a>
            <Link
              href="/shop"
              className="border-2 border-white-35 bg-transparent px-8 py-3.5 text-[0.95rem] font-semibold text-white no-underline"
            >
              Browse Products &amp; Request a Quote
            </Link>
          </div>
        </div>
      </section>

      <div className="bg-ink px-8 py-3.5 text-center font-display text-[0.9rem] tracking-[0.08em] text-white-85">
        {region.banner}
      </div>

      <section className={`bg-white ${section}`}>
        <div className="mx-auto max-w-[900px]">
          <h2 className={`mb-5 ${heading}`}>JOBSITES WE COVER IN {upper}</h2>
          <div className="flex flex-wrap gap-2">
            {region.areas.map((area) => (
              <span key={area} className="bg-mist px-3.5 py-1.5 text-[0.85rem] font-semibold text-slate">
                {area}
              </span>
            ))}
          </div>
          <p className="mt-4 text-[0.85rem] text-stone">
            Don&apos;t see your neighborhood? Call us — if the truck can get there, we deliver there.
          </p>
        </div>
      </section>

      <section className={`bg-paper ${section}`}>
        <div className="mx-auto max-w-[900px]">
          <h2 className={`mb-5 ${heading}`}>WHAT WE DELIVER TO {upper}</h2>
          <div className="grid grid-cols-[repeat(auto-fill,minmax(200px,1fr))] gap-3">
            {categories.map((category) => (
              <Link
                key={category}
                href={shopCategoryHref(category)}
                className="border border-line bg-white px-4 py-3.5 text-[0.9rem] font-bold text-ink no-underline"
              >
                {category} <span className="text-accent">→</span>
              </Link>
            ))}
          </div>
        </div>
      </section>

      <section className={`bg-white ${section}`}>
        <div className="mx-auto max-w-[900px]">
          <h2 className={`mb-6 ${heading}`}>HOW DELIVERY WORKS</h2>
          <div className="grid grid-cols-[repeat(auto-fit,minmax(220px,1fr))] gap-6">
            {steps.map((step, i) => (
              <div key={step.title} className="border-t-3 border-accent pt-4">
                <div className="font-display text-[2rem] leading-none text-brand">{i + 1}</div>
                <div className="mt-2 mb-1 font-extrabold">{step.title}</div>
                <p className="text-[0.9rem] leading-[1.6] text-slate">{step.body}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className={`bg-brand text-center ${section}`}>
        <h2 className="mb-3 font-display text-[2rem] font-normal text-white">MATERIALS FOR YOUR NEXT {upper} JOB?</h2>
        <p className="mb-6 text-white-75">One call, one delivery, done. Contractor Net-30 accounts open in minutes.</p>
        <a
          href={PHONE_HREF}
          className="inline-block bg-accent px-9 py-3.5 font-display text-[1.05rem] font-extrabold tracking-[0.06em] text-white no-underline"
        >
          {`CALL ${PHONE}`}
        </a>
      </section>

      <footer className="bg-ink px-8 py-6 text-center text-[0.8rem] text-white-50">
        {`New York Lumber & Building Materials · ${STREET}, NY 11418 · `}
        {HOURS} ·{" "}
        <Link href="/" className="text-accent no-underline">
          nylumberbs.com
        </Link>
        {" · "}
        {nearbyRegions(region.slug).map((other, i) => (
          <span key={other.slug}>
            {i > 0 && " · "}
            <Link href={`/delivery/${other.slug}`} className="text-white-65 no-underline">
              {other.name} delivery
            </Link>
          </span>
        ))}
      </footer>
    </div>
  );
}
