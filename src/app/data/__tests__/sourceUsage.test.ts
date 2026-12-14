// @vitest-environment node
import fs from 'node:fs';
import { beforeAll, describe, expect, it } from 'vitest';
import { OUTPUT, buildSourceUsage, serialise } from '../../../../scripts/build-source-usage';
import { DATA_SOURCES } from '../dataProvenance';

describe('sourceUsage.json', () => {
  let usage: Record<string, string[]>;

  // Scans every file under src/app, which is slow when the whole suite runs in parallel.
  beforeAll(() => { usage = buildSourceUsage(); }, 60_000);

  it('is up to date; run `npm run sources:usage` if this fails', () => {
    expect(fs.readFileSync(OUTPUT, 'utf8').replace(/\r\n/g, '\n')).toBe(serialise(usage));
  });

  it('covers every registered dataset with real routes', () => {
    expect(Object.keys(usage).sort()).toEqual(DATA_SOURCES.map(s => s.id).sort());
    for (const routes of Object.values(usage)) {
      for (const r of routes) expect(r).toMatch(/^\/[\w\-/[\]]*$/);
    }
    expect(usage['wb-inflation']).toContain('/inflation');
  });
});
