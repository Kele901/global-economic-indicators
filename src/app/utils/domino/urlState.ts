export interface DominoUrlState {
  domino?: string;
  case?: string;
  country?: string;
  factor?: string;
  direction?: string;
  evidence?: string;
  regime?: string;
}

const ORDER: (keyof DominoUrlState)[] = ['domino', 'case', 'country', 'factor', 'direction', 'evidence', 'regime'];
const SAFE = /^[A-Za-z0-9_-]{1,40}$/;

export function parseDominoState(search: string): DominoUrlState {
  const params = new URLSearchParams(search);
  const out: DominoUrlState = {};
  for (const key of ORDER) {
    const raw = params.get(key);
    if (raw && SAFE.test(raw)) out[key] = raw;
  }
  return out;
}

export function serializeDominoState(state: DominoUrlState): string {
  const params = new URLSearchParams();
  for (const key of ORDER) {
    const v = state[key];
    if (v) params.set(key, v);
  }
  const s = params.toString();
  return s ? `?${s}` : '';
}
