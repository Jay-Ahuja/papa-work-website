export const SITE_URL = "https://nylumberbs.com";
export const SITE_NAME = "NY Lumber & Building Supply";
export const PHONE = "(718) 559-0094";
/** For links and search engines: +17185590094 */
export const PHONE_INTL = `+1${PHONE.replace(/\D/g, "")}`;
export const PHONE_HREF = `tel:${PHONE_INTL}`;
export const EMAIL = "info@nylumber.com";

// The map on the home page has its own address: MAP_SRC in components/landing/Delivery.tsx.
const ADDRESS = "109-11 Atlantic Ave";
const CITY = "Richmond Hill";
export const ZIP = "11418";
export const STREET = `${ADDRESS}, ${CITY}`;
export const POSTAL_ADDRESS = {
  "@type": "PostalAddress",
  streetAddress: ADDRESS,
  addressLocality: CITY,
  addressRegion: "NY",
  postalCode: ZIP,
  addressCountry: "US",
};

// These two say the same thing: one for visitors, one for search engines.
export const HOURS = "Mon-Sat 6AM-6PM";
export const OPENING_HOURS = [
  {
    "@type": "OpeningHoursSpecification",
    dayOfWeek: ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"],
    opens: "06:00",
    closes: "18:00",
  },
];

export const shopCategoryHref = (category: string) => `/shop?category=${encodeURIComponent(category)}`;
