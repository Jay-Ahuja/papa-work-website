import type { Metadata } from "next";
import { Categories } from "@/components/landing/Categories";
import { Contact } from "@/components/landing/Contact";
import { Delivery } from "@/components/landing/Delivery";
import { Footer } from "@/components/landing/Footer";
import { Hero } from "@/components/landing/Hero";
import { LandingEffects } from "@/components/landing/LandingEffects";
import { LandingHeader } from "@/components/landing/LandingHeader";
import { Services } from "@/components/landing/Services";
import { TopProducts } from "@/components/landing/TopProducts";
import { WhyUs } from "@/components/landing/WhyUs";

// Keeps the footer's copyright year current without a rebuild.
export const revalidate = 86400;

export const metadata: Metadata = {
  title: { absolute: "NY Lumber & Building Supply — Materials Delivered" },
  description: "Building materials delivered to your jobsite across NY, Long Island, and NJ.",
};

export default function LandingPage() {
  return (
    <div className="font-body">
      <LandingHeader />
      <Hero />
      <Categories />
      <TopProducts />
      <Services />
      <Delivery />
      <WhyUs />
      <Contact />
      <Footer />
      <LandingEffects />
    </div>
  );
}
