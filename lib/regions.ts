import data from "@/data/regions.json";

export interface Region {
  slug: string;
  name: string;
  h1: string;
  body: string;
  banner: string;
  areas: string[];
}

export const regions: Region[] = data;

export const getRegion = (slug: string) => regions.find((r) => r.slug === slug);

export const nearbyRegions = (slug: string) => regions.filter((r) => r.slug !== slug).slice(0, 4);
