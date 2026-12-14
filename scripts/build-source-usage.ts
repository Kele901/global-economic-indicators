/**
 * Builds the "Used on" map for /data-sources: which pages show each dataset in DATA_SOURCES.
 *
 * A file "uses" a dataset when it contains the dataset's id as a quoted string
 * (ChartMeta sourceId="...", ChapterMeta sourceIds={[...]}, registries such as
 * compareMetrics). The relative-import graph is then followed upwards from each
 * such file to every page.tsx that pulls it in.
 *
 * Run with `npm run sources:usage`. A vitest test fails when the committed file
 * is out of date.
 */
import fs from 'node:fs';
import path from 'node:path';
import { DATA_SOURCES } from '../src/app/data/dataProvenance';

const ROOT = path.resolve(__dirname, '..');
const APP = path.join(ROOT, 'src', 'app');
export const OUTPUT = path.join(APP, 'data', 'generated', 'sourceUsage.json');

/** Files that define or document ids rather than display the data. */
const SKIP = [/[\\/]__tests__[\\/]/, /\.test\.tsx?$/, /[\\/]data[\\/]dataProvenance\.ts$/, /[\\/]data[\\/]generated[\\/]/];
const EXTS = ['.ts', '.tsx'];
/** Routes that never show a dataset to readers. */
const HIDDEN_ROUTE = /^\/(api|embed)(\/|$)/;

function walk(dir: string, out: string[] = []): string[] {
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) walk(full, out);
    else if (EXTS.includes(path.extname(entry.name))) out.push(full);
  }
  return out;
}

function resolveImport(from: string, spec: string): string | null {
  if (!spec.startsWith('.')) return null;
  const base = path.resolve(path.dirname(from), spec);
  const candidates = [base, ...EXTS.map(e => base + e), ...EXTS.map(e => path.join(base, `index${e}`))];
  return candidates.find(c => fs.existsSync(c) && fs.statSync(c).isFile()) ?? null;
}

const IMPORT_RE = /(?:import|export)\s[^'"]*?from\s*['"]([^'"]+)['"]|import\(\s*['"]([^'"]+)['"]\s*\)/g;

function routeOf(pageFile: string): string {
  const rel = path.relative(APP, path.dirname(pageFile)).split(path.sep).filter(s => s && !/^\(.*\)$/.test(s));
  return `/${rel.join('/')}`;
}

/** Map of dataset id to the sorted routes that show it. Every registered id is present, possibly with no routes. */
export function buildSourceUsage(): Record<string, string[]> {
  const ids = DATA_SOURCES.map(s => s.id);
  const files = walk(APP).filter(f => !SKIP.some(re => re.test(f)));

  const importers = new Map<string, Set<string>>();
  const mentions = new Map<string, Set<string>>();
  for (const file of files) {
    const text = fs.readFileSync(file, 'utf8');
    for (const m of text.matchAll(IMPORT_RE)) {
      const target = resolveImport(file, m[1] ?? m[2]);
      if (!target) continue;
      if (!importers.has(target)) importers.set(target, new Set());
      importers.get(target)!.add(file);
    }
    for (const id of ids) {
      if (text.includes(`'${id}'`) || text.includes(`"${id}"`)) {
        if (!mentions.has(id)) mentions.set(id, new Set());
        mentions.get(id)!.add(file);
      }
    }
  }

  const pagesCache = new Map<string, Set<string>>();
  const pagesFor = (start: string): Set<string> => {
    if (pagesCache.has(start)) return pagesCache.get(start)!;
    const found = new Set<string>();
    const seen = new Set<string>([start]);
    const queue = [start];
    while (queue.length) {
      const f = queue.shift()!;
      if (path.basename(f) === 'page.tsx') found.add(f);
      for (const parent of importers.get(f) ?? []) {
        if (!seen.has(parent)) {
          seen.add(parent);
          queue.push(parent);
        }
      }
    }
    pagesCache.set(start, found);
    return found;
  };

  const usage: Record<string, string[]> = {};
  for (const id of [...ids].sort()) {
    const routes = new Set<string>();
    for (const file of mentions.get(id) ?? []) {
      for (const page of pagesFor(file)) routes.add(routeOf(page));
    }
    usage[id] = [...routes].filter(r => !HIDDEN_ROUTE.test(r)).sort();
  }
  return usage;
}

export function serialise(usage: Record<string, string[]>): string {
  return `${JSON.stringify(usage, null, 2)}\n`;
}

if (process.argv[1] && /build-source-usage\.ts$/.test(process.argv[1])) {
  const usage = buildSourceUsage();
  fs.mkdirSync(path.dirname(OUTPUT), { recursive: true });
  fs.writeFileSync(OUTPUT, serialise(usage));
  const used = Object.values(usage).filter(r => r.length > 0).length;
  console.log(`Wrote ${path.relative(ROOT, OUTPUT)}: ${used} of ${Object.keys(usage).length} datasets appear on at least one page.`);
}
