// Debug output for the data fetchers. Silent unless DEBUG_DATA=1 (server and
// scripts) or NEXT_PUBLIC_DEBUG_DATA=1 (browser), and never in a production
// build, so real failures logged with console.warn/error stay visible.
const enabled =
  process.env.NODE_ENV !== 'production' &&
  (process.env.DEBUG_DATA === '1' || process.env.NEXT_PUBLIC_DEBUG_DATA === '1');

export function debugLog(...args: unknown[]): void {
  if (enabled) console.log(...args);
}

export function debugWarn(...args: unknown[]): void {
  if (enabled) console.warn(...args);
}
