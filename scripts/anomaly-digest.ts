/**
 * Lists the snapshot's most unusual readings as prompts for Insights posts.
 *
 *   npm run digest                     # top 10 across the homepage anomaly metrics
 *   npm run digest -- --all --top 20   # every series in the snapshot
 *   npm run digest -- --min-z 3
 *
 * Each item is a reading at least --min-z standard deviations from that
 * country's own five-year mean. Readings more than a year behind the series'
 * latest year are skipped, so the digest only suggests stories that are still
 * news. The aim is two to four posts a month in src/app/data/insights.ts.
 */
import { detectTopAnomalies, type AnomalyReading } from '../src/app/services/anomalyDetection';
import { ANOMALY_METRICS, getGlobalSnapshot, getSnapshotMeta } from '../src/server/snapshot';
import { ALL_DASHBOARD_METRICS, METRIC_GROUPS } from '../src/app/data/dashboardMetrics';
import { INSIGHTS } from '../src/app/data/insights';
import { getDisplayName, type CountryKey } from '../src/app/utils/countryMappings';
import { SITE_URL } from '../src/app/lib/site';

const TARGET_PER_MONTH = { min: 2, max: 4 };

function arg(name: string, fallback: number): number {
  const i = process.argv.indexOf(`--${name}`);
  const v = i >= 0 ? Number(process.argv[i + 1]) : NaN;
  return Number.isFinite(v) ? v : fallback;
}

const topN = arg('top', 10);
const minAbsZ = arg('min-z', 2);
const useAll = process.argv.includes('--all');

const snapshot = getGlobalSnapshot() as unknown as Record<string, unknown>;
const meta = getSnapshotMeta();

const metrics = useAll
  ? Object.keys(snapshot).filter(k => Array.isArray(snapshot[k]) && (snapshot[k] as unknown[]).length > 0)
  : ANOMALY_METRICS;

const humanise = (key: string) => key.replace(/([a-z])([A-Z])/g, '$1 $2').replace(/^./, c => c.toUpperCase());
const labelFor = (dataKey: string) => ALL_DASHBOARD_METRICS.find(m => m.dataKey === dataKey)?.label ?? humanise(dataKey);
const topicFor = (dataKey: string) => METRIC_GROUPS.find(g => g.metrics.some(m => m.dataKey === dataKey));

function previousValue(a: AnomalyReading): number | undefined {
  const rows = (snapshot[a.metric] ?? []) as Array<Record<string, unknown>>;
  const v = rows.find(r => Number(r.year) === a.latestYear - 1)?.[a.country];
  return typeof v === 'number' && Number.isFinite(v) ? v : undefined;
}

function isCurrent(a: AnomalyReading): boolean {
  const latest = meta.series[a.metric]?.latestYear;
  return latest == null || a.latestYear >= latest - 1;
}

// A near-flat baseline (headcounts reported as round numbers, rents of zero)
// turns any change into an enormous z-score that says nothing about the economy.
function hasBaseline(a: AnomalyReading): boolean {
  const scale = Math.max(Math.abs(a.meanFiveYear), Math.abs(a.latestValue));
  return a.stdFiveYear > 1e-9 && a.stdFiveYear >= 0.02 * scale;
}

const candidates = detectTopAnomalies({
  data: snapshot as Parameters<typeof detectTopAnomalies>[0]['data'],
  metricAllowlist: metrics,
  topN: Number.MAX_SAFE_INTEGER,
  minAbsZ,
});
const stale = candidates.filter(a => !isCurrent(a)).length;
const flat = candidates.filter(a => isCurrent(a) && !hasBaseline(a)).length;
const current = candidates.filter(a => isCurrent(a) && hasBaseline(a));
const picks = current.slice(0, topN);

const fmt = (v: number) => (Math.abs(v) >= 100 ? v.toFixed(0) : v.toFixed(2));

const lines: string[] = [];
lines.push(`# Anomaly digest, snapshot of ${meta.generatedAt.slice(0, 10)}`);
lines.push('');
lines.push(
  `${candidates.length} readings at |z| >= ${minAbsZ} across ${metrics.length} series; ` +
    `${stale} skipped as out of date and ${flat} for a near-flat baseline. Showing the top ${picks.length}.`,
);
lines.push('');

picks.forEach((a, i) => {
  const name = getDisplayName(a.country as CountryKey) ?? a.country;
  const label = labelFor(a.metric);
  const topic = topicFor(a.metric);
  const prev = previousValue(a);
  lines.push(`## ${i + 1}. ${name}: ${label} ${a.direction === 'above' ? 'unusually high' : 'unusually low'}`);
  lines.push(`- Latest: ${fmt(a.latestValue)} in ${a.latestYear}${prev !== undefined ? ` (${fmt(prev)} the year before)` : ''}`);
  lines.push(`- Five-year mean ${fmt(a.meanFiveYear)}, standard deviation ${fmt(a.stdFiveYear)}, z = ${a.zScore.toFixed(1)}`);
  if (topic) lines.push(`- Chart: ${SITE_URL}/indicators/${topic.slug}`);
  lines.push(`- Prompt: what explains this ${a.latestYear} reading for ${name}, and is it a one-off or a turning point?`);
  lines.push('');
});

const now = new Date();
const monthAgo = new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000).toISOString().slice(0, 10);
const recent = INSIGHTS.filter(p => p.date >= monthAgo).length;
const newest = INSIGHTS.map(p => p.date).sort().pop();
lines.push('## Publishing cadence');
lines.push(`- Insights in the last 30 days: ${recent} (target ${TARGET_PER_MONTH.min}-${TARGET_PER_MONTH.max} a month)`);
if (newest) {
  const days = Math.round((now.getTime() - new Date(newest).getTime()) / 86_400_000);
  lines.push(`- Most recent post: ${newest} (${days} days ago)`);
}
if (recent < TARGET_PER_MONTH.min) lines.push('- Behind target: pick one or two of the items above this week.');

console.log(lines.join('\n'));
