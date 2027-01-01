export const heroText = {
  eyebrow: "CONTRACTOR-FIRST  |  NY  |  LI  |  NJ",
  headline: ["BUILDING MATERIALS,", "DELIVERED."],
  body: "Lumber, drywall, roofing, concrete -- everything your job needs. One call, one delivery, done. Serving contractors across the tri-state area.",
};

export const promos = ["FREE DELIVERY $500+", "SAME-DAY BEFORE NOON", "CONTRACTOR NET 30"];

const photo = {
  lumber: "/images/products/lumber-studs.jpg",
  plywood: "/images/products/plywood-osb.jpg",
  fasteners: "/images/products/fasteners-hardware.jpg",
  tools: "/images/products/tools-safety.jpg",
  roofing: "/media/a4a1d243710171bc54dd53b76706e81a1c8f93311e904c8cbe5f7c3ea913e84c.jpg",
  drywall: "/media/fac71ea57bfc6bebc0ad45f27b4bf4bf1a8a9fa2b2cb7b99f3132f5defcb2b17.jpg",
  concrete: "/media/a8f1e4f5a3d93e401fbbf2b13921d2bfec53130e0b2cb73fe891e92d37dbc4c7.jpg",
  insulation: "/media/26f93dc36372a60ffc6a81699e1c1f8e09ef16011623d5554c19cc89aa712b11.jpg",
  doors: "/media/80a652c661da967e050d6c967cc088656d27854e95113ba26aa7e2632b536531.jpg",
  siding: "/media/35334b3437e7357e0092742baef9b827e6ed2e6beba2834fcd70ea9118358c8f.jpg",
  plumbing: "/media/d9eb30c6bb452b6857a883b71315b6308592425583bb1b56576eb8c042d322bc.jpg",
  electrical: "/media/68881d01b764a25056c4b2065142761026a6a8db2718b15800a7914755ef501c.jpg",
};

/** size: "lg" = half-width two-row tile, "wide" = half-width, "sm" = quarter. */
export const categoryTiles: { name: string; desc: string; img: string; size: "lg" | "wide" | "sm" }[] = [
  { name: "Lumber & Studs", desc: "Framing, treated, SPF, Douglas Fir", img: photo.lumber, size: "lg" },
  { name: "Plywood & OSB", desc: "CDX, sheathing, ZIP System", img: photo.plywood, size: "lg" },
  { name: "Roofing", desc: "Shingles, felt, ice & water", img: photo.roofing, size: "sm" },
  { name: "Drywall", desc: "Board, compound, tape, bead", img: photo.drywall, size: "sm" },
  { name: "Concrete & Masonry", desc: "Quikrete, blocks, rebar", img: photo.concrete, size: "sm" },
  { name: "Insulation", desc: "Batts, rigid foam, house wrap", img: photo.insulation, size: "sm" },
  { name: "Doors & Windows", desc: "Interior, exterior, trim", img: photo.doors, size: "sm" },
  { name: "Fasteners & Hardware", desc: "Nails, screws, bolts, hangers", img: photo.fasteners, size: "sm" },
  { name: "Siding", desc: "Vinyl, fiber cement, trim coil", img: photo.siding, size: "sm" },
  { name: "Tools & Safety", desc: "Power tools, PPE, supplies", img: photo.tools, size: "sm" },
  { name: "Plumbing", desc: "Pipe, fittings, valves", img: photo.plumbing, size: "wide" },
  { name: "Electrical", desc: "Wire, panels, switches", img: photo.electrical, size: "wide" },
];

export const topProducts = [
  { name: "2×4×8 SPF Stud", cat: "Lumber", unit: "ea", stock: "In Stock", img: photo.lumber },
  { name: '1/2" × 4×8 Drywall Board', cat: "Drywall", unit: "sheet", stock: "In Stock", img: photo.drywall },
  { name: "R-13 Fiberglass Batts", cat: "Insulation", unit: "bag", stock: "Popular", img: photo.insulation },
  { name: '7/16" ZIP System Sheathing', cat: "Plywood", unit: "sheet", stock: "In Stock", img: photo.plywood },
  { name: "30yr Architectural Shingles", cat: "Roofing", unit: "bundle", stock: "In Stock", img: photo.roofing },
  { name: "80lb Quikrete Mix", cat: "Concrete", unit: "bag", stock: "In Stock", img: photo.concrete },
];

export const services = [
  {
    num: "01",
    title: "Jobsite Delivery",
    desc: "Materials delivered directly to your job site across NY, Long Island, and NJ. No pickup runs, no loading your own truck, no wasted time.",
    features: ["Same-day available before noon", "All five boroughs + tri-state", "No loading dock needed"],
    numClass: "text-brand",
  },
  {
    num: "02",
    title: "Contractor Accounts",
    desc: "Set up a house account and order on terms. Net 30 available for qualified contractors. Talk to a real person who knows your projects.",
    features: ["Net 30 terms available", "Dedicated account rep", "Volume pricing tiers"],
    numClass: "text-ink",
  },
  {
    num: "03",
    title: "Bulk & Package Pricing",
    desc: "Contractor pricing on full-unit and package deals. Custom quotes for large orders. We keep your margins healthy so you can keep building.",
    features: ["Unit and package pricing", "Custom quotes for large orders", "Price matching where possible"],
    numClass: "text-accent",
  },
];

export const deliveryBody =
  "No more pickup runs. No more loading your own truck. We deliver straight to your jobsite -- on time, every time.";

export const deliveryAreas = [
  { name: "New York City", sub: "All five boroughs", primary: true },
  { name: "Long Island", sub: "Nassau & Suffolk", primary: false },
  { name: "New Jersey", sub: "Bergen to Monmouth", primary: false },
  { name: "Westchester", sub: "Southern Westchester", primary: false },
  { name: "Connecticut", sub: "Fairfield County", primary: false },
];

export const reasons = [
  {
    num: "01",
    title: "Real People",
    desc: "Talk to someone who knows 2x4 from 2x6. We pick up the phone and remember your name.",
  },
  {
    num: "02",
    title: "Jobsite Delivery",
    desc: "No loading your truck. We deliver to the site -- all five boroughs, LI, NJ.",
  },
  {
    num: "03",
    title: "Contractor Pricing",
    desc: "Net 30 terms, volume discounts, package deals. Your margins stay healthy.",
  },
  {
    num: "04",
    title: "In-Stock Guarantee",
    desc: "If we quote it, we have it. No backorder surprises when you're on a deadline.",
  },
];

export const ctaBody =
  "One call gets your materials on a truck. No voicemail trees, no hold music -- just someone who knows construction.";

export const footerBlurb =
  "Building supply and lumber delivery serving contractors across New York, Long Island, and New Jersey.";

export const footerShop = [
  { name: "Lumber & Studs", slug: "Lumber & Studs" },
  { name: "Plywood & OSB", slug: "Plywood & OSB" },
  { name: "Roofing", slug: "Roofing" },
  { name: "Drywall", slug: "Drywall" },
  { name: "Concrete", slug: "Concrete & Masonry" },
  { name: "Insulation", slug: "Insulation" },
  { name: "Doors & Windows", slug: "Doors & Windows" },
  { name: "Fasteners & Hardware", slug: "Fasteners & Hardware" },
];

export const footerServices = [
  "Jobsite Delivery",
  "Contractor Accounts",
  "Bulk Pricing",
  "Same-Day Delivery",
  "Custom Orders",
];
