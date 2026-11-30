// Shape of public/data/snapshots/meta.json, written by scripts/build-snapshot.ts.
export interface SnapshotMeta {
  generatedAt: string;
  coverage: {
    worldBankThrough: number | null;
    policyRatesThrough: number | null;
  };
  carriedOver: string[];
  emptySeries: string[];
  series: Record<string, { latestYear: number | null; countries: number }>;
}

export function formatRefreshDate(iso: string): string {
  return new Date(iso).toLocaleDateString('en-GB', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    timeZone: 'UTC',
  });
}

/** e.g. "World Bank data through 2024 · interest rates through 2026 · refreshed 30 Nov 2026" */
export function describeSnapshot(meta: SnapshotMeta): string {
  const parts: string[] = [];
  if (meta.coverage.worldBankThrough) parts.push(`World Bank data through ${meta.coverage.worldBankThrough}`);
  if (meta.coverage.policyRatesThrough) parts.push(`interest rates through ${meta.coverage.policyRatesThrough}`);
  parts.push(`refreshed ${formatRefreshDate(meta.generatedAt)}`);
  return parts.join(' · ');
}
