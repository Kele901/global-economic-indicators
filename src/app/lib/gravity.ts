import data from '../data/economicGravity.json';

// Typed access to the computed centre of gravity (scripts/build-gravity.ts).

export const CONTINENTS = ['Asia', 'Europe', 'Americas', 'Africa', 'Oceania'] as const;
export type Continent = (typeof CONTINENTS)[number];

export interface GravityPoint {
  year: number;
  lat: number;
  lon: number;
  coverage: number | null;
  nearest: { place: string; km: number };
}

export type ShareRow = { year: number; illustrative?: boolean } & Record<Continent, number>;

export interface GravityData {
  generatedAt: string;
  sources: { benchmarks: string; modern: string; extension: string; nominal: string };
  extendedThrough: number;
  estimatedRegionTotals: Record<string, string[]>;
  centroid: GravityPoint[];
  shares: ShareRow[];
  latest: { nominalYear: number; nominalGdpBillionUsd: Record<string, number> };
}

export const GRAVITY = data as GravityData;

export const CONTINENT_COLORS: Record<Continent, string> = {
  Asia: '#f97316',
  Europe: '#3b82f6',
  Americas: '#22c55e',
  Africa: '#eab308',
  Oceania: '#8b5cf6',
};

export function pointIn(year: number): GravityPoint | undefined {
  return GRAVITY.centroid.find(p => p.year === year);
}

export function sharesIn(year: number): ShareRow | undefined {
  return GRAVITY.shares.find(s => s.year === year);
}

export const latestPoint = (): GravityPoint => GRAVITY.centroid[GRAVITY.centroid.length - 1];
export const latestShares = (): ShareRow => GRAVITY.shares[GRAVITY.shares.length - 1];

/** The continent with the largest share in a row, and that share. */
export function leader(row: ShareRow): { continent: Continent; share: number } {
  const continent = CONTINENTS.reduce((a, b) => (row[b] > row[a] ? b : a));
  return { continent, share: row[continent] };
}

export function kmBetween(a: { lat: number; lon: number }, b: { lat: number; lon: number }): number {
  const rad = (d: number) => (d * Math.PI) / 180;
  const dLat = rad(b.lat - a.lat), dLon = rad(b.lon - a.lon);
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(rad(a.lat)) * Math.cos(rad(b.lat)) * Math.sin(dLon / 2) ** 2;
  return 2 * 6371 * Math.asin(Math.sqrt(h));
}

/**
 * Overall heading from a to b in degrees clockwise from north, as it reads on
 * a map. The great-circle initial bearing is not used: near the pole it can
 * point north-east for a move that ends up south-east.
 */
export function bearing(a: { lat: number; lon: number }, b: { lat: number; lon: number }): number {
  const meanLat = ((a.lat + b.lat) / 2) * (Math.PI / 180);
  const dx = (b.lon - a.lon) * Math.cos(meanLat);
  const dy = b.lat - a.lat;
  return ((Math.atan2(dx, dy) * 180) / Math.PI + 360) % 360;
}

const COMPASS = ['north', 'north-east', 'east', 'south-east', 'south', 'south-west', 'west', 'north-west'];
export const compass = (deg: number) => COMPASS[Math.round(deg / 45) % 8];

export interface PeriodStats {
  /** Undefined when the period starts before the first estimates (1 CE). */
  start?: { share: ShareRow; point: GravityPoint };
  end: { share: ShareRow; point: GravityPoint };
  km?: number;
  direction?: string;
}

export function periodStats(startYear: number | undefined, endYear: number): PeriodStats {
  const at = (year: number) => {
    const share = sharesIn(year), point = pointIn(year);
    if (!share || !point) throw new Error(`No computed data for ${year}`);
    return { share, point };
  };
  const end = at(endYear);
  if (startYear === undefined || startYear < 1) return { end };
  const start = at(startYear);
  return { start, end, km: kmBetween(start.point, end.point), direction: compass(bearing(start.point, end.point)) };
}

export function formatCoord({ lat, lon }: { lat: number; lon: number }): string {
  return `${Math.abs(lat).toFixed(1)}°${lat >= 0 ? 'N' : 'S'}, ${Math.abs(lon).toFixed(1)}°${lon >= 0 ? 'E' : 'W'}`;
}

export const yearLabel = (year: number) => (year < 0 ? `${-year} BCE` : year < 1000 ? `${year} CE` : `${year}`);

export const pctText = (v: number) => `${Math.round(v)}%`;

/** Rounded to the nearest 10 km, e.g. "3,400 km". */
export const formatKm = (n: number) => `${(Math.round(n / 10) * 10).toLocaleString('en-GB')} km`;

/** "Reykjavik" from "Reykjavik, Iceland". */
export const placeName = (place: string) => place.split(',')[0];

/** "$30.8 trillion" from billions of US dollars. */
export const trillions = (billions: number) => `$${(billions / 1000).toFixed(1)} trillion`;
