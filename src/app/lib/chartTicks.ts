const STEP_MULTIPLIERS = [1, 2, 2.5, 5, 10];

/**
 * Round-number axis ticks covering [min, max] with at most `maxTicks` marks,
 * e.g. [-5, 30] -> [0, 10, 20, 30] rather than Recharts' even split of -5, 2, 9, 16...
 */
export function niceTicks([min, max]: [number, number], maxTicks = 7): number[] {
  if (!Number.isFinite(min) || !Number.isFinite(max) || max <= min) return [];
  const rough = (max - min) / (maxTicks - 1);
  const magnitude = 10 ** Math.floor(Math.log10(rough));
  const step = magnitude * (STEP_MULTIPLIERS.find(mult => mult * magnitude >= rough) ?? 10);
  const ticks: number[] = [];
  for (let tick = Math.ceil(min / step) * step; tick <= max + step * 1e-9; tick += step) {
    ticks.push(Number(tick.toPrecision(12)));
  }
  return ticks;
}
