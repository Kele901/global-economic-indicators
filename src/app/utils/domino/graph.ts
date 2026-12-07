import type { Domino, DominoStep, Evidence, Factor, FactorGroup, Link } from '../../services/dominoCurated/types';

export interface Point {
  x: number;
  y: number;
}

const EVIDENCE_RANK: Record<Evidence, number> = { strong: 0, mixed: 1, disputed: 2 };

/**
 * Columns by factor group, ordered within each column so that linked factors
 * sit near each other (a few rounds of the barycentre heuristic). Fully
 * deterministic, so the map looks the same on every render.
 */
export function layeredLayout(
  factors: Factor[],
  links: Link[],
  groupOrder: FactorGroup[],
  { width, height, padX = 70, padY = 34 }: { width: number; height: number; padX?: number; padY?: number },
): Record<string, Point> {
  const columns = groupOrder.map(g => factors.filter(f => f.group === g).map(f => f.id));
  const neighbours = new Map<string, string[]>();
  for (const l of links) {
    (neighbours.get(l.from) ?? neighbours.set(l.from, []).get(l.from)!).push(l.to);
    (neighbours.get(l.to) ?? neighbours.set(l.to, []).get(l.to)!).push(l.from);
  }

  const place = () => {
    const pos: Record<string, Point> = {};
    const colW = columns.length > 1 ? (width - padX * 2) / (columns.length - 1) : 0;
    columns.forEach((col, ci) => {
      const step = col.length > 1 ? (height - padY * 2) / (col.length - 1) : 0;
      col.forEach((id, ri) => {
        pos[id] = { x: padX + ci * colW, y: col.length > 1 ? padY + ri * step : height / 2 };
      });
    });
    return pos;
  };

  for (let round = 0; round < 6; round++) {
    const pos = place();
    for (const col of columns) {
      const score = new Map<string, number>();
      for (const id of col) {
        const ys = (neighbours.get(id) ?? []).map(n => pos[n]?.y).filter((y): y is number => y !== undefined);
        score.set(id, ys.length ? ys.reduce((a, b) => a + b, 0) / ys.length : pos[id].y);
      }
      col.sort((a, b) => score.get(a)! - score.get(b)! || a.localeCompare(b));
    }
  }
  return place();
}

export function neighbours(id: string, links: Link[]): { incoming: Link[]; outgoing: Link[] } {
  return { incoming: links.filter(l => l.to === id), outgoing: links.filter(l => l.from === id) };
}

/** Every simple path from one factor to another of at most `maxDepth` links, shortest and best-evidenced first. */
export function paths(from: string, to: string, links: Link[], maxDepth = 3): Link[][] {
  if (from === to) return [];
  const out: Link[][] = [];
  const byFrom = new Map<string, Link[]>();
  for (const l of links) (byFrom.get(l.from) ?? byFrom.set(l.from, []).get(l.from)!).push(l);

  const walk = (node: string, trail: Link[], seen: Set<string>) => {
    if (trail.length >= maxDepth) return;
    for (const l of byFrom.get(node) ?? []) {
      if (seen.has(l.to)) continue;
      const next = [...trail, l];
      if (l.to === to) {
        out.push(next);
        continue;
      }
      seen.add(l.to);
      walk(l.to, next, seen);
      seen.delete(l.to);
    }
  };
  walk(from, [], new Set([from]));

  const weakest = (p: Link[]) => Math.max(...p.map(l => EVIDENCE_RANK[l.evidence]));
  return out.sort((a, b) => a.length - b.length || weakest(a) - weakest(b) || a.map(l => l.id).join().localeCompare(b.map(l => l.id).join()));
}

/** The weakest evidence rating along a path: a chain is only as strong as its weakest link. */
export function pathEvidence(path: Link[]): Evidence {
  return path.reduce<Evidence>((w, l) => (EVIDENCE_RANK[l.evidence] > EVIDENCE_RANK[w] ? l.evidence : w), 'strong');
}

export interface Upstream {
  factor: string;
  depth: number;
  via: Link[];
}

/** Factors that lead to `target` within `maxDepth` links, each with one shortest route. Used by reverse mode. */
export function upstream(target: string, links: Link[], maxDepth = 3): Upstream[] {
  const byTo = new Map<string, Link[]>();
  for (const l of links) (byTo.get(l.to) ?? byTo.set(l.to, []).get(l.to)!).push(l);
  const found = new Map<string, Upstream>([[target, { factor: target, depth: 0, via: [] }]]);
  let frontier = [target];
  for (let depth = 1; depth <= maxDepth; depth++) {
    const next: string[] = [];
    for (const node of frontier) {
      for (const l of (byTo.get(node) ?? []).slice().sort((a, b) => EVIDENCE_RANK[a.evidence] - EVIDENCE_RANK[b.evidence] || a.id.localeCompare(b.id))) {
        if (found.has(l.from)) continue;
        found.set(l.from, { factor: l.from, depth, via: [l, ...found.get(node)!.via] });
        next.push(l.from);
      }
    }
    frontier = next;
  }
  found.delete(target);
  return Array.from(found.values()).sort((a, b) => a.depth - b.depth || a.factor.localeCompare(b.factor));
}

export interface ChainStep extends DominoStep {
  from: string;
  to: string;
  link: string;
}

/** Resolves domino steps to their factors; returns null if a link is missing or the chain breaks. */
export function buildChain(steps: DominoStep[], linkById: Record<string, Link>, start?: string): ChainStep[] | null {
  const out: ChainStep[] = [];
  let at = start;
  for (const s of steps) {
    const l = linkById[s.link];
    if (!l) return null;
    if (at !== undefined && l.from !== at) return null;
    out.push({ ...s, from: l.from, to: l.to });
    at = l.to;
  }
  return out;
}

/** The factor a branch starts from: the domino's starter for -1, otherwise the effect of that main-chain step. */
export function branchOrigin(domino: Domino, afterStep: number, linkById: Record<string, Link>): string | null {
  if (afterStep < 0) return domino.starter;
  const step = domino.steps[afterStep];
  return step ? linkById[step.link]?.to ?? null : null;
}

/** All factor ids that appear in a domino, in order of first appearance. */
export function dominoFactors(domino: Domino, linkById: Record<string, Link>): string[] {
  const ids = [domino.starter];
  const add = (id: string | undefined) => {
    if (id && !ids.includes(id)) ids.push(id);
  };
  for (const s of domino.steps) add(linkById[s.link]?.to);
  for (const b of domino.branches) for (const s of b.steps) add(linkById[s.link]?.to);
  return ids;
}
