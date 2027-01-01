import type { Metadata } from "next";
import { Barlow, Bebas_Neue, JetBrains_Mono } from "next/font/google";
import Script from "next/script";
import type { ReactNode } from "react";
import { JsonLd } from "@/components/JsonLd";
import { regions } from "@/lib/regions";
import { SITE_NAME, SITE_URL } from "@/lib/site";
import "./globals.css";

const barlow = Barlow({
  weight: ["400", "500", "600", "700", "800"],
  subsets: ["latin"],
  variable: "--font-barlow",
  adjustFontFallback: false,
});
const bebas = Bebas_Neue({
  weight: "400",
  subsets: ["latin"],
  variable: "--font-bebas",
  adjustFontFallback: false,
});
const jetbrains = JetBrains_Mono({
  weight: ["400", "700", "800"],
  subsets: ["latin"],
  variable: "--font-jetbrains",
  adjustFontFallback: false,
});

// Set NEXT_PUBLIC_GTAG_ID to turn on Google Ads tracking. Off by default so a
// copy of the site never reports into the live business's ad account.
const GTAG_ID = process.env.NEXT_PUBLIC_GTAG_ID;

const shareTitle = "NY Lumber & Building Supply — Materials Delivered to Your Jobsite";
const shareDescription =
  "Lumber, drywall, roofing, concrete, hardware — delivered to jobsites across NY, Long Island, and NJ. One call, one delivery, done.";
const shareImage = { url: "/logo-web.png", width: 512, height: 512, alt: SITE_NAME };

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: {
    default: "NY Lumber & Building Supply — Lumber Yard in Richmond Hill, Queens | Jobsite Delivery",
    template: `%s — ${SITE_NAME}`,
  },
  description:
    "Lumber yard in Richmond Hill, Queens. Lumber, drywall, roofing, concrete, and hardware delivered to your jobsite across NYC, Long Island, and NJ. Contractor Net-30 accounts. Call (718) 559-0094.",
  keywords: [
    "lumber yard Queens",
    "building supply Richmond Hill",
    "lumber delivery NYC",
    "building materials delivered",
    "drywall delivery",
    "contractor supply Queens NY",
  ],
  robots: "index, follow",
  alternates: { canonical: "/" },
  openGraph: {
    type: "website",
    title: shareTitle,
    description: shareDescription,
    url: "/",
    siteName: SITE_NAME,
    locale: "en_US",
    images: [shareImage],
  },
  twitter: {
    card: "summary_large_image",
    title: shareTitle,
    description: shareDescription,
    images: [shareImage],
  },
  icons: {
    icon: [
      { url: "/favicon.ico", sizes: "any" },
      { url: "/favicon-32x32.png", type: "image/png", sizes: "32x32" },
      { url: "/favicon-16x16.png", type: "image/png", sizes: "16x16" },
      { url: "/favicon.ico?favicon.2vob68tjqpejf.ico", type: "image/x-icon", sizes: "256x256" },
    ],
    apple: "/apple-touch-icon.png",
  },
};

const storeSchema = {
  "@context": "https://schema.org",
  "@type": "HardwareStore",
  name: "New York Lumber & Building Materials",
  alternateName: SITE_NAME,
  url: SITE_URL,
  image: `${SITE_URL}/logo-web.png`,
  telephone: "+17185590094",
  priceRange: "$$",
  sameAs: ["https://www.instagram.com/ny.lumber.building.supply/"],
  address: {
    "@type": "PostalAddress",
    streetAddress: "109-11 Atlantic Ave",
    addressLocality: "Richmond Hill",
    addressRegion: "NY",
    postalCode: "11418",
    addressCountry: "US",
  },
  openingHoursSpecification: [
    {
      "@type": "OpeningHoursSpecification",
      dayOfWeek: ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"],
      opens: "06:00",
      closes: "18:00",
    },
  ],
  areaServed: regions.map((r) => (r.slug === "westchester" ? "Westchester County" : r.name)),
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en" className={`${barlow.variable} ${bebas.variable} ${jetbrains.variable}`}>
      <body>
        <JsonLd data={storeSchema} />
        {children}
        {GTAG_ID && (
          <>
            <Script src={`https://www.googletagmanager.com/gtag/js?id=${GTAG_ID}`} />
            <Script id="gtag">
              {`window.dataLayer=window.dataLayer||[];function gtag(){dataLayer.push(arguments);}gtag('js',new Date());gtag('config',${JSON.stringify(GTAG_ID)});`}
            </Script>
          </>
        )}
      </body>
    </html>
  );
}
