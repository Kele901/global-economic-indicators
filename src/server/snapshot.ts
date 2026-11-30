import fs from 'fs';
import path from 'path';
import type { GlobalData } from '../app/services/worldbank';
import type { SnapshotMeta } from '../app/lib/snapshotMeta';
import { detectTopAnomalies, type AnomalyReading } from '../app/services/anomalyDetection';

// Server-only access to the published data snapshot. Pages read it at build
// time, so the numbers are in the HTML rather than fetched by the browser.

const SNAPSHOT_DIR = path.join(process.cwd(), 'public', 'data', 'snapshots');

let globalCache: GlobalData | null = null;
let metaCache: SnapshotMeta | null = null;

export function getGlobalSnapshot(): GlobalData {
  globalCache ??= JSON.parse(fs.readFileSync(path.join(SNAPSHOT_DIR, 'global.json'), 'utf8')) as GlobalData;
  return globalCache;
}

export function getSnapshotMeta(): SnapshotMeta {
  metaCache ??= JSON.parse(fs.readFileSync(path.join(SNAPSHOT_DIR, 'meta.json'), 'utf8')) as SnapshotMeta;
  return metaCache;
}

export function pickSeries<K extends keyof GlobalData>(keys: K[]): Pick<GlobalData, K> {
  const snapshot = getGlobalSnapshot();
  const out = {} as Pick<GlobalData, K>;
  for (const key of keys) out[key] = snapshot[key] ?? ([] as unknown as GlobalData[K]);
  return out;
}

export const ANOMALY_METRICS = ['inflationRates', 'gdpGrowth', 'unemploymentRates', 'interestRates', 'governmentDebt'];

export function getTopAnomalies(topN = 3): AnomalyReading[] {
  return detectTopAnomalies({
    data: getGlobalSnapshot() as unknown as Parameters<typeof detectTopAnomalies>[0]['data'],
    topN,
    minAbsZ: 2,
    metricAllowlist: ANOMALY_METRICS,
  });
}
