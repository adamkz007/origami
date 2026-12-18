/**
 * Motion + projection. A step is replayed by re-applying each face's recorded
 * rotations at a fraction of their angle; shared paper points are welded so
 * compound folds stay in one piece mid-motion. Output is 2D polygons for SVG.
 */
import {
  absArea,
  intersectConvex,
  add,
  apply,
  apply2,
  applyDir,
  centroid,
  compose,
  dist,
  len,
  mul,
  norm,
  rotation,
  sub,
  type V2,
  type V3,
  type Xf
} from './geom';
import type { Piece, StepPlan } from './model';
import { petalXf, reverseXf, squashXf } from './kinematics';
import type { DiagramItem, View } from './sheet';

/* ---------- timing inside one step (u ∈ [0,1]) ---------- */
export const T_SHOW = 0.28; // diagram draws on
export const T_MOVE = 0.86; // motion ends

export const ease = (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
const clamp01 = (t: number) => Math.max(0, Math.min(1, t));
const smooth = (t: number) => t * t * (3 - 2 * t);
export const motionT = (u: number) => ease(clamp01((u - T_SHOW) / (T_MOVE - T_SHOW)));

/* ---------- placement at time t ---------- */

export function placeAt(p: Piece, t: number): Xf {
  if (t <= 1e-6) return p.start;
  const hasBack = p.path.some((e) => e.kind === 'rot' && e.back);
  // the exact placements at the very ends (the solved motions converge to them,
  // but their ray constructions degenerate exactly at the end points)
  if (t >= 1 - 1e-6 && !hasBack) return p.end;
  let M = p.start;
  for (const e of p.path) {
    if (e.kind === 'rot') {
      // a fold with its own window of the step eases in and out inside it
      const k = e.win ? smooth(clamp01((t - e.win[0]) / (e.win[1] - e.win[0]))) : t;
      const a = e.back ? e.angle * Math.sin(Math.PI * k) * 0.92 : e.angle * k;
      M = compose(rotation(e.p, e.d, a), M);
    } else if (e.kind === 'squash') {
      M = compose(squashXf(e, t), M);
    } else if (e.kind === 'petal') {
      M = compose(petalXf(e, t), M);
    } else if (e.kind === 'reverse') {
      M = compose(reverseXf(e, t), M);
    } else {
      const R = rotation(e.p, e.d, e.angle * t);
      const moved = compose(R, M);
      M = { R: moved.R, t: add3(moved.t, mul3(e.shift, t)) };
    }
  }
  return M;
}
const add3 = (a: V3, b: V3): V3 => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
const mul3 = (a: V3, k: number): V3 => [a[0] * k, a[1] * k, a[2] * k];

/* ---------- camera ---------- */

export function camera(v: View): Xf {
  const tilt = (v.tilt * Math.PI) / 180;
  const turn = (v.turn * Math.PI) / 180;
  return compose(rotation([0, 0, 0], [0, 1, 0], turn), rotation([0, 0, 0], [1, 0, 0], tilt));
}
const lerpView = (a: View, b: View, t: number): View => ({
  tilt: a.tilt + (b.tilt - a.tilt) * t,
  turn: a.turn + (b.turn - a.turn) * t
});

/* ---------- frame ---------- */

export interface DrawPoly {
  pts: V2[];
  side: 0 | 1;
  shade: number;
}

export interface Overlay {
  creases: { a: V2; b: V2; kind: 'valley' | 'mountain' | 'xray' | 'axis' }[];
  arrows: { d: string; head: V2[]; tail?: V2[]; style: 'valley' | 'mountain' | 'unfold' | 'push' | 'lift' | 'flip' | 'rotate' }[];
  dots: V2[];
  repeat?: { at: V2; n: number };
  draw: number;
  alpha: number;
}

export interface Frame {
  polys: DrawPoly[];
  eyes: { at: V2; r: number }[];
  overlay: Overlay;
}

const LIGHT = norm3([-0.35, -0.55, 0.76]);
function norm3(v: V3): V3 {
  const l = Math.hypot(v[0], v[1], v[2]) || 1;
  return [v[0] / l, v[1] / l, v[2] / l];
}

interface Placed {
  pts: V3[];
  M: Xf;
  layer: number;
  /** ±1: the side of the face (along its paper normal) that higher layers lie on */
  up: number;
  sheet: number;
}

function place(step: StepPlan, t: number): Placed[] {
  const out: Placed[] = step.pieces.map((p) => {
    const M = placeAt(p, t);
    return {
      pts: p.poly.map((q) => apply2(M, q)),
      M,
      layer: p.zStart + (p.zEnd - p.zStart) * t,
      // a face that turns over is edge-on half-way: switch conventions there
      up: t < 0.5 ? p.upStart : p.upEnd,
      sheet: p.sheet
    };
  });
  if (t > 0 && t < 1) solvePaper(step, out);
  return out;
}

/* ---------- paper solver ---------- */

interface Topology {
  /** vertex index per piece corner */
  idx: number[][];
  count: number;
  /** vertices that only belong to paper that is not moving this step */
  pinned: boolean[];
  /** [i, j, rest length, stiffness] */
  links: [number, number, number, number][];
}

const topo = new WeakMap<StepPlan, Topology>();

/** Shared paper points become one vertex; faces become edge + brace links. */
function topologyOf(step: StepPlan): Topology {
  let T = topo.get(step);
  if (T) return T;
  const ids = new Map<string, number>();
  const moving: boolean[] = [];
  const idx = step.pieces.map((p) =>
    p.poly.map((q) => {
      const k = `${p.sheet}:${Math.round(q[0] * 1e4)},${Math.round(q[1] * 1e4)}`;
      let i = ids.get(k);
      if (i === undefined) {
        i = ids.size;
        ids.set(k, i);
        moving[i] = false;
      }
      if (p.path.length) moving[i] = true;
      return i;
    })
  );
  const links: Topology['links'] = [];
  const seen = new Set<string>();
  step.pieces.forEach((p, pi) => {
    const n = p.poly.length;
    for (let a = 0; a < n; a++)
      for (let b = a + 1; b < n; b++) {
        const i = idx[pi][a];
        const j = idx[pi][b];
        const key = i < j ? `${i}-${j}` : `${j}-${i}`;
        if (seen.has(key)) continue;
        seen.add(key);
        const edge = b === a + 1 || (a === 0 && b === n - 1);
        const rest = Math.hypot(p.poly[a][0] - p.poly[b][0], p.poly[a][1] - p.poly[b][1]);
        // edges never stretch; braces across a face let paper flex a little, as real paper does
        links.push([i, j, rest, edge ? 1 : 0.35]);
      }
  });
  T = { idx, count: ids.size, pinned: moving.map((m) => !m), links };
  topo.set(step, T);
  return T;
}

/**
 * Keep the paper in one piece mid-motion. Each paper point gets a single
 * position (starting from the average of where its faces put it), then edge
 * lengths are restored and faces braced, with still paper pinned in place.
 * Exact motions (single hinges, squash) already satisfy every link and pass
 * through unchanged.
 */
export function solvePaper(step: StepPlan, placed: { pts: V3[] }[], iterations = 40): { gap: number; stretch: number } {
  const T = topologyOf(step);
  const sum: V3[] = Array.from({ length: T.count }, () => [0, 0, 0] as V3);
  const cnt = new Array(T.count).fill(0);
  let gap = 0;
  const first: (V3 | null)[] = new Array(T.count).fill(null);
  placed.forEach((pl, pi) =>
    pl.pts.forEach((w, c) => {
      const i = T.idx[pi][c];
      const f = first[i];
      if (f) gap = Math.max(gap, Math.hypot(f[0] - w[0], f[1] - w[1], f[2] - w[2]));
      else first[i] = w;
      sum[i] = [sum[i][0] + w[0], sum[i][1] + w[1], sum[i][2] + w[2]];
      cnt[i]++;
    })
  );
  if (gap < 1e-7) return { gap: 0, stretch: 0 }; // already exact
  const X = sum.map((s, i) => [s[0] / cnt[i], s[1] / cnt[i], s[2] / cnt[i]] as V3);
  for (let it = 0; it < iterations; it++) {
    for (const [i, j, rest, k] of T.links) {
      const pi = X[i];
      const pj = X[j];
      const dx = pj[0] - pi[0];
      const dy = pj[1] - pi[1];
      const dz = pj[2] - pi[2];
      const L = Math.hypot(dx, dy, dz) || 1e-9;
      const wi = T.pinned[i] ? 0 : 1;
      const wj = T.pinned[j] ? 0 : 1;
      if (wi + wj === 0) continue;
      const c = (k * (L - rest)) / L / (wi + wj);
      pi[0] += dx * c * wi;
      pi[1] += dy * c * wi;
      pi[2] += dz * c * wi;
      pj[0] -= dx * c * wj;
      pj[1] -= dy * c * wj;
      pj[2] -= dz * c * wj;
    }
  }
  let stretch = 0;
  for (const [i, j, rest, k] of T.links) {
    if (k < 1 || rest < 1e-6) continue;
    const L = Math.hypot(X[j][0] - X[i][0], X[j][1] - X[i][1], X[j][2] - X[i][2]);
    stretch = Math.max(stretch, Math.abs(L - rest) / rest);
  }
  placed.forEach((pl, pi) => pl.pts.forEach((_, c) => (pl.pts[c] = [...X[T.idx[pi][c]]] as V3)));
  return { gap, stretch };
}

/** Painter's order: faces grouped by plane; groups far→near, layers inside a group. */
function order(placed: Placed[], C: Xf, eps: number): number[] {
  const groups = new Map<string, { idx: number[]; depth: number }>();
  placed.forEach((p, i) => {
    let n = applyDir(p.M, [0, 0, 1]);
    if (n[2] < -1e-6 || (Math.abs(n[2]) <= 1e-6 && (n[0] < 0 || (Math.abs(n[0]) < 1e-6 && n[1] < 0))))
      n = [-n[0], -n[1], -n[2]];
    const d = n[0] * p.pts[0][0] + n[1] * p.pts[0][1] + n[2] * p.pts[0][2];
    const k = `${Math.round(n[0] * 200)},${Math.round(n[1] * 200)},${Math.round(n[2] * 200)},${Math.round(d / eps / 4)}`;
    const g = groups.get(k) ?? { idx: [], depth: 0 };
    g.idx.push(i);
    groups.set(k, g);
  });
  for (const g of groups.values()) {
    let s = 0;
    for (const i of g.idx) {
      const c = placed[i].pts.reduce((a, b) => add3(a, b), [0, 0, 0] as V3);
      s += apply(C, mul3(c, 1 / placed[i].pts.length))[2];
    }
    g.depth = s / g.idx.length;
  }
  // Inside one plane, faces are drawn bottom layer first. On a face lifted out
  // of the flat (a wing, a petal), "up the stack" is a direction in space that
  // may point away from the camera, and then the order runs the other way.
  const stackKey = (i: number) => {
    const p = placed[i];
    const towards = applyDir(C, applyDir(p.M, [0, 0, 1]))[2] * p.up;
    return towards >= -1e-9 ? p.layer : -p.layer;
  };
  const base = [...groups.values()]
    .sort((a, b) => a.depth - b.depth)
    .flatMap((g) => g.idx.sort((a, b) => stackKey(a) - stackKey(b)));
  if (groups.size < 2) return base;
  return refineOrder(placed, C, base, groupOf(groups, placed.length), eps);
}

function groupOf(groups: Map<string, { idx: number[] }>, n: number) {
  const g = new Array<number>(n);
  let k = 0;
  for (const v of groups.values()) {
    for (const i of v.idx) g[i] = k;
    k++;
  }
  return g;
}

/**
 * Tilted faces can't be ordered by their centres: a flap whose centre is higher
 * can still lie under another face where the two overlap. For every pair of
 * non-coplanar faces that overlap on screen, compare the depth of both planes
 * at a point inside the overlap, then sort topologically (keeping the base
 * order wherever no overlap decides it).
 */
function refineOrder(placed: Placed[], C: Xf, base: number[], group: number[], eps: number): number[] {
  const n = placed.length;
  const cam = placed.map((p) => p.pts.map((q) => apply(C, q)));
  const poly2 = cam.map((pts) => pts.map((q) => [q[0], q[1]] as V2));
  const normal = placed.map((p) => applyDir(C, applyDir(p.M, [0, 0, 1])));
  const box = poly2.map((pts) => {
    let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
    for (const [x, y] of pts) {
      x0 = Math.min(x0, x); y0 = Math.min(y0, y); x1 = Math.max(x1, x); y1 = Math.max(y1, y);
    }
    return { x0, y0, x1, y1 };
  });
  // faces seen edge-on project to slivers with repeated points: leave them to the base order
  const usable = poly2.map((pts) => {
    for (let a = 0; a < pts.length; a++) {
      const b = pts[(a + 1) % pts.length];
      if (Math.hypot(b[0] - pts[a][0], b[1] - pts[a][1]) < 1e-9) return false;
    }
    return absArea(pts) > eps * eps;
  });
  const depthAt = (i: number, q: V2) => {
    const nn = normal[i];
    const o = cam[i][0];
    if (Math.abs(nn[2]) < 0.05) {
      // edge-on: use the nearest point of the face
      let best = -Infinity;
      for (const c of cam[i]) best = Math.max(best, c[2]);
      return best;
    }
    return o[2] - (nn[0] * (q[0] - o[0]) + nn[1] * (q[1] - o[1])) / nn[2];
  };
  const after: number[][] = Array.from({ length: n }, () => []);
  const indeg = new Array(n).fill(0);
  for (let i = 0; i < n; i++)
    for (let j = i + 1; j < n; j++) {
      if (group[i] === group[j]) continue;
      const a = box[i];
      const b = box[j];
      if (a.x1 <= b.x0 || b.x1 <= a.x0 || a.y1 <= b.y0 || b.y1 <= a.y0) continue;
      if (!usable[i] || !usable[j]) continue;
      const inter = intersectConvex(poly2[i], poly2[j]);
      if (inter.length < 3 || absArea(inter) < eps * eps) continue;
      const q = centroid(inter);
      const di = depthAt(i, q);
      const dj = depthAt(j, q);
      if (Math.abs(di - dj) < eps) continue;
      const [far, near] = di < dj ? [i, j] : [j, i];
      after[far].push(near);
      indeg[near]++;
    }
  // Kahn's algorithm, always taking the earliest ready face in the base order
  const rank = new Array(n);
  base.forEach((f, r) => (rank[f] = r));
  const ready = base.filter((f) => indeg[f] === 0);
  const out: number[] = [];
  const done = new Array(n).fill(false);
  while (out.length < n) {
    if (!ready.length) {
      // a cycle (interlocking faces): fall back to the base order for what is left
      for (const f of base) if (!done[f]) ready.push(f), indeg[f] = 0;
      ready.splice(1);
    }
    ready.sort((a, b) => rank[a] - rank[b]);
    const f = ready.shift()!;
    if (done[f]) continue;
    done[f] = true;
    out.push(f);
    for (const g of after[f]) if (--indeg[g] === 0 && !done[g]) ready.push(g);
  }
  return out;
}

/** The order pieces are painted in (far → near) at motion time t, for tests. */
export function drawOrder(step: StepPlan, t: number): number[] {
  return order(place(step, t), camera(lerpView(step.viewFrom, step.viewTo, t)), stepSize(step) * 0.002);
}

export function frameAt(step: StepPlan, u: number, opts: { overlay?: boolean; t?: number } = {}): Frame {
  const t = opts.t ?? motionT(u);
  const v = lerpView(step.viewFrom, step.viewTo, t);
  if (step.peek) {
    // look into the opening paper mid-fold, and be back by the end
    const k = Math.sin(Math.PI * t) ** 2;
    v.tilt += step.peek.tilt * k;
    v.turn += step.peek.turn * k;
  }
  const C = camera(v);
  const placed = place(step, t);
  const size = stepSize(step);
  const polys: DrawPoly[] = [];
  for (const i of order(placed, C, size * 0.002)) {
    const p = placed[i];
    const n = applyDir(C, applyDir(p.M, [0, 0, 1]));
    const lambert = Math.abs(n[0] * LIGHT[0] + n[1] * LIGHT[1] + n[2] * LIGHT[2]);
    polys.push({
      pts: p.pts.map((q) => {
        const c = apply(C, q);
        return [c[0], c[1]] as V2;
      }),
      side: n[2] >= 0 ? 0 : 1,
      shade: Math.max(0, Math.min(0.8, (LIGHT[2] - lambert) * 0.7 + (1 - Math.abs(n[2])) * 0.12))
    });
  }
  const eyes = step.decorations
    .filter((d) => d.piece >= 0)
    .map((d) => {
      const w = apply2(placed[d.piece].M, d.p);
      const c = apply(C, w);
      return { at: [c[0], c[1]] as V2, r: size * 0.018 };
    });
  const overlay =
    opts.overlay === false
      ? emptyOverlay()
      : projectDiagram(step.diagram, C, size, clamp01(u / T_SHOW), u <= T_MOVE ? 1 : clamp01(1 - ((u - T_MOVE) / (1 - T_MOVE)) * 1.4));
  return { polys, eyes, overlay };
}

export const restFrame = (step: StepPlan) => frameAt(step, 1, { overlay: false, t: 1 });

const emptyOverlay = (): Overlay => ({ creases: [], arrows: [], dots: [], draw: 0, alpha: 0 });

/* ---------- diagram ---------- */

function head(tip: V2, from: V2, size: number, half = false): V2[] {
  const v = sub(tip, from);
  const d: V2 = len(v) < 1e-9 ? [0, 1] : norm(v);
  const n: V2 = [-d[1], d[0]];
  const back = sub(tip, mul(d, size));
  return half ? [add(back, mul(n, size * 0.6)), tip] : [add(back, mul(n, size * 0.55)), tip, sub(back, mul(n, size * 0.55))];
}

function projectDiagram(items: DiagramItem[], C: Xf, size: number, draw: number, alpha: number): Overlay {
  const P = (w: V3): V2 => {
    const c = apply(C, w);
    return [c[0], c[1]];
  };
  const ov: Overlay = { creases: [], arrows: [], dots: [], draw, alpha };
  const hs = size * 0.06;
  for (const it of items) {
    if (it.kind === 'crease') ov.creases.push({ a: P(it.a), b: P(it.b), kind: it.style });
    else if (it.kind === 'dot') ov.dots.push(P(it.at));
    else if (it.kind === 'repeat') ov.repeat = { at: P(it.at), n: it.n };
    else if (it.kind === 'arrow') {
      const a = P(it.from);
      const b = P(it.to);
      const bow3 = it.bow;
      const bw = P(add3(it.from, bow3));
      let bow = sub(bw, a);
      if (len(bow) < 1e-9) bow = [0, -1];
      bow = norm(bow);
      const L = dist(a, b);
      if (L < size * 0.02) continue;
      const c = add(mul(add(a, b), 0.5), mul(bow, L * 0.32 + size * 0.03));
      const d = `M${a[0]},${a[1]} Q${c[0]},${c[1]} ${b[0]},${b[1]}`;
      const style = it.style;
      ov.arrows.push({
        d,
        head: head(b, c, hs, style === 'mountain'),
        tail: style === 'unfold' ? head(a, c, hs * 0.85) : undefined,
        style
      });
    } else if (it.kind === 'flip') {
      const at = P(it.at);
      const w = it.width;
      const [cx, y] = at;
      const a: V2 = [cx - w, y];
      const e: V2 = [cx + w, y];
      const d = `M${a[0]},${a[1]} C${cx - w * 0.2},${y + w * 0.9} ${cx + w * 0.3},${y - w * 0.7} ${cx},${y} S${cx + w * 0.6},${y + w * 0.5} ${e[0]},${e[1]}`;
      ov.arrows.push({ d, head: head(e, [cx + w * 0.6, y + w * 0.5], hs), style: 'flip' });
    } else if (it.kind === 'rotate') {
      const c = P(it.at);
      const r = it.r;
      const a0 = -Math.PI * 0.85;
      const a1 = a0 + ((it.deg * Math.PI) / 180) * 0.9;
      const p0: V2 = [c[0] + r * Math.cos(a0), c[1] + r * Math.sin(a0)];
      const p1: V2 = [c[0] + r * Math.cos(a1), c[1] + r * Math.sin(a1)];
      const sweep = it.deg > 0 ? 1 : 0;
      const tang: V2 = it.deg > 0 ? [-Math.sin(a1), Math.cos(a1)] : [Math.sin(a1), -Math.cos(a1)];
      ov.arrows.push({
        d: `M${p0[0]},${p0[1]} A${r},${r} 0 0 ${sweep} ${p1[0]},${p1[1]}`,
        head: head(p1, sub(p1, tang), hs),
        style: 'rotate'
      });
    }
  }
  return ov;
}

/* ---------- framing ---------- */

export interface ViewBox {
  x: number;
  y: number;
  w: number;
  h: number;
}

export function stepSize(step: StepPlan) {
  const pts: V2[] = [];
  for (const p of step.pieces)
    for (const M of [p.start, p.end])
      for (const q of p.poly) {
        const w = apply2(M, q);
        pts.push([w[0], w[1]]);
      }
  const b = bbox(pts);
  return Math.max(b.x1 - b.x0, b.y1 - b.y0, 1);
}

function bbox(pts: V2[]) {
  let x0 = Infinity,
    y0 = Infinity,
    x1 = -Infinity,
    y1 = -Infinity;
  for (const [x, y] of pts) {
    x0 = Math.min(x0, x);
    y0 = Math.min(y0, y);
    x1 = Math.max(x1, x);
    y1 = Math.max(y1, y);
  }
  return { x0, y0, x1, y1 };
}

export function fitPts(pts: V2[], pad = 0.18): ViewBox {
  const b = bbox(pts);
  const s = Math.max(b.x1 - b.x0, b.y1 - b.y0, 1) * (1 + pad * 2);
  return { x: (b.x0 + b.x1) / 2 - s / 2, y: (b.y0 + b.y1) / 2 - s / 2, w: s, h: s };
}

/** View boxes for the start (with its diagram) and the end of a step. */
export function fitEnds(step: StepPlan, pad = 0.18): { start: ViewBox; end: ViewBox } {
  const startPts: V2[] = [];
  const f0 = frameAt(step, 0, { t: 0, overlay: false });
  for (const p of f0.polys) startPts.push(...p.pts);
  const ov = frameAt(step, T_SHOW, { t: 0 }).overlay;
  for (const c of ov.creases) startPts.push(c.a, c.b);
  for (const a of ov.arrows) startPts.push(...a.head);
  for (const d of ov.dots) startPts.push(d);
  const endPts: V2[] = [];
  for (const p of frameAt(step, 1, { t: 1, overlay: false }).polys) endPts.push(...p.pts);
  return { start: fitPts(startPts, pad), end: fitPts(endPts, pad) };
}

export const lerpBox = (a: ViewBox, b: ViewBox, t: number): ViewBox => ({
  x: a.x + (b.x - a.x) * t,
  y: a.y + (b.y - a.y) * t,
  w: a.w + (b.w - a.w) * t,
  h: a.h + (b.h - a.h) * t
});

/** A square view box that holds the whole step: start, middle, end and its diagram. */
export function fitStep(step: StepPlan, pad = 0.18, withOverlay = true): ViewBox {
  const pts: V2[] = [];
  for (const t of withOverlay ? [0, 0.5, 1] : [1]) {
    const f = frameAt(step, 0.5, { t, overlay: false });
    for (const p of f.polys) pts.push(...p.pts);
  }
  if (withOverlay) {
    const ov = frameAt(step, T_SHOW, { t: 0 }).overlay;
    for (const c of ov.creases) pts.push(c.a, c.b);
    for (const a of ov.arrows) pts.push(...a.head);
    for (const d of ov.dots) pts.push(d);
  }
  return fitPts(pts, pad);
}

export { centroid };
