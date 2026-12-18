/**
 * Exact rigid-folding motion for compound folds.
 *
 * Squash fold. Around the flap's apex the paper forms a closed chain of four
 * equal sectors hinged together:  hinge H — t_b — S_t — t_a — spine — u_a — S_u — u_b — H
 * (t = top layer of the flap, u = the layer under it). The hinge ray H stays
 * fixed; the spine ray P travels from where it starts (s0) over the top to the
 * hinge (h). For each position of P, the two creases S_t and S_u are the two
 * points at angle β from both H and P (two cones meeting on the unit sphere).
 * Each sector then moves rigidly to sit between its two rays, so every crease
 * stays attached at every instant.
 */
import { add3, cross3, dot3, mul3, norm3, sub3, type V3, type Xf } from './geom';

export type SquashRole = 'ta' | 'tb' | 'ua' | 'ub';

export interface SquashEl {
  kind: 'squash';
  apex: V3;
  /** unit rays in the paper plane at the start of the fold */
  h: V3;
  s0: V3;
  sd: V3;
  /** sector angle */
  beta: number;
  /** +1: the flap rises toward the viewer */
  lift: number;
  role: SquashRole;
}

const K = 1.2; // how high the spine swings on its way over

function frame(a1: V3, a2: V3): [V3, V3, V3] {
  const e1 = norm3(a1);
  const e2 = norm3(sub3(a2, mul3(e1, dot3(a2, e1))));
  return [e1, e2, cross3(e1, e2)];
}

/** Proper rotation taking the pair (a1, a2) onto (b1, b2) (equal angles). */
function mapPair(a1: V3, a2: V3, b1: V3, b2: V3): Xf['R'] {
  const E = frame(a1, a2);
  const F = frame(b1, b2);
  const R: Xf['R'] = [0, 0, 0, 0, 0, 0, 0, 0, 0];
  for (let i = 0; i < 3; i++)
    for (let j = 0; j < 3; j++) R[i * 3 + j] = F[0][i] * E[0][j] + F[1][i] * E[1][j] + F[2][i] * E[2][j];
  return R;
}

/** Spine and crease rays at time t ∈ (0,1). */
export function squashRays(el: SquashEl, t: number) {
  const up: V3 = [0, 0, el.lift];
  const mid = mul3(add3(el.s0, el.h), 0.5);
  const half = mul3(sub3(el.s0, el.h), 0.5);
  const P = norm3(add3(add3(mid, mul3(half, Math.cos(Math.PI * t))), mul3(up, Math.sin(Math.PI * t) * K)));
  const g = dot3(el.h, P);
  const cb = Math.cos(el.beta);
  const a = cb / (1 + g);
  const hp = cross3(el.h, P);
  const hpl = Math.hypot(hp[0], hp[1], hp[2]);
  const c = hpl < 1e-12 ? 0 : Math.sqrt(Math.max(0, 1 - (2 * cb * cb) / (1 + g))) / hpl;
  const base = mul3(add3(el.h, P), a);
  const S1 = norm3(add3(base, mul3(hp, c)));
  const S2 = norm3(add3(base, mul3(hp, -c)));
  // the top layer's crease ends mirrored across the hinge; the lower one returns home
  const away = sub3(mul3(el.h, 2 * dot3(el.sd, el.h)), el.sd); // sd reflected across h
  const [St, Su] = dot3(S1, away) - dot3(S1, el.sd) >= dot3(S2, away) - dot3(S2, el.sd) ? [S1, S2] : [S2, S1];
  return { P, St, Su };
}

/** World motion of one squash region at time t (rotation about the apex). */
export function squashXf(el: SquashEl, t: number): Xf {
  const tt = Math.min(1 - 1e-10, Math.max(1e-10, t));
  const { P, St, Su } = squashRays(el, tt);
  let R: Xf['R'];
  if (el.role === 'tb') R = mapPair(el.h, el.sd, el.h, St);
  else if (el.role === 'ub') R = mapPair(el.h, el.sd, el.h, Su);
  else if (el.role === 'ta') R = mapPair(el.sd, el.s0, St, P);
  else R = mapPair(el.sd, el.s0, Su, P);
  const rot: Xf = { R, t: [0, 0, 0] };
  const ra: V3 = [
    R[0] * el.apex[0] + R[1] * el.apex[1] + R[2] * el.apex[2],
    R[3] * el.apex[0] + R[4] * el.apex[1] + R[5] * el.apex[2],
    R[6] * el.apex[0] + R[7] * el.apex[1] + R[8] * el.apex[2]
  ];
  return { R: rot.R, t: sub3(el.apex, ra) };
}

/**
 * Petal fold. At each side point k the moving paper is a closed hinge chain
 * between pieces that stay put (the top layer above the hinge H, and the second
 * layer's centre beyond the kite crease K_b):
 *   H — centre (lifts) — K_f — front side — edge E — back side — K_b
 * In the finished bird base the sides are tucked UNDER the lifted centre, so
 * the motion follows the branch where the edge E dips under: E travels on its
 * cone (angle β) around the fixed crease K_b, from where it starts to the hinge
 * line, passing below the paper. The centre's crease K_f is then where the
 * cone around H (angle α) meets the cone around E (angle β), on the raised
 * side. Every crease stays attached at every instant.
 */
export interface PetalEl {
  kind: 'petal';
  apex: V3;
  /** unit rays at the start: along H toward the centre, along the kite crease, along the outer edge */
  h: V3;
  k0: V3;
  e0: V3;
  /** angle H–K (centre sector) and K–E (side sectors) */
  alpha: number;
  beta: number;
  /** total turn of E about k0, signed so that E passes under the paper */
  phi: number;
  role: 'c' | 'fs' | 'bs';
}

function rotateDir(v: V3, d: V3, a: number): V3 {
  const c = Math.cos(a);
  const s = Math.sin(a);
  return add3(add3(mul3(v, c), mul3(cross3(d, v), s)), mul3(d, dot3(d, v) * (1 - c)));
}

/** Signed turn about k0 taking e0 to the hinge direction h, by the arc that dips below z = 0. */
export function petalTurn(h: V3, k0: V3, e0: V3): number {
  const proj = (v: V3) => norm3(sub3(v, mul3(k0, dot3(v, k0))));
  const a = proj(e0);
  const b = proj(h);
  const ang = Math.acos(Math.max(-1, Math.min(1, dot3(a, b))));
  const sgn = Math.sign(dot3(cross3(a, b), k0)) || 1;
  const short = sgn * ang;
  const mid = rotateDir(e0, k0, short / 2);
  return mid[2] >= 0 ? short : short - sgn * 2 * Math.PI; // the arc that rises
}

/** Two unit vectors at angle a from u and angle b from v; returns both. */
function cones(u: V3, a: number, v: V3, b: number): [V3, V3] {
  const g = dot3(u, v);
  const ca = Math.cos(a);
  const cb = Math.cos(b);
  const den = 1 - g * g;
  if (den < 1e-14) return [u, u];
  const x = (ca - g * cb) / den;
  const y = (cb - g * ca) / den;
  const base = add3(mul3(u, x), mul3(v, y));
  const w = cross3(u, v);
  const r2 = 1 - dot3(base, base);
  const c = Math.sqrt(Math.max(0, r2) / dot3(w, w));
  return [norm3(add3(base, mul3(w, c))), norm3(add3(base, mul3(w, -c)))];
}

export function petalRays(el: PetalEl, t: number) {
  const E = rotateDir(el.e0, el.k0, el.phi * t);
  const [A, B] = cones(el.h, el.alpha, E, el.beta);
  // The unmoved crease k0 always satisfies both cones (that branch would leave
  // the centre flat); the fold is the other intersection.
  const kf = dot3(A, el.k0) <= dot3(B, el.k0) ? A : B;
  return { kf, E };
}

export function petalXf(el: PetalEl, t: number): Xf {
  const tt = Math.min(1 - 1e-6, Math.max(1e-6, t));
  const { kf, E } = petalRays(el, tt);
  const R =
    el.role === 'c'
      ? mapPair(el.h, el.k0, el.h, kf)
      : el.role === 'fs'
        ? mapPair(el.k0, el.e0, kf, E)
        : mapPair(el.k0, el.e0, el.k0, E);
  const ra: V3 = [
    R[0] * el.apex[0] + R[1] * el.apex[1] + R[2] * el.apex[2],
    R[3] * el.apex[0] + R[4] * el.apex[1] + R[5] * el.apex[2],
    R[6] * el.apex[0] + R[7] * el.apex[1] + R[8] * el.apex[2]
  ];
  return { R, t: sub3(el.apex, ra) };
}

/**
 * Reverse folds (inside and outside). The flap is two mirror-image halves
 * joined along a spine; the fold line L crosses the spine at V. Around V four
 * creases meet: the body's spine (up), the tip's spine (S), and L on each half.
 * By symmetry S stays in the middle plane between the halves, so the paper must
 * OPEN: each body half swings about the spine by ψ so its copy of L keeps the
 * tip attached. First the halves open (the tip rides along), then the tip's
 * spine sweeps through to its mirrored place while the halves close again.
 * Whether it passes inside the body or around the outside follows from the
 * fold line's angle: an inside reverse turns the tip in, an outside one wraps it.
 */
export interface ReverseEl {
  kind: 'reverse';
  apex: V3;
  /** unit, in plane: along the body's spine, and across it toward the flap */
  up: V3;
  w: V3;
  /** angle between the body spine and the fold line */
  gamma: number;
  /** signed sweep of the tip spine, from straight down to its mirrored place */
  delta: number;
  /** +1 for the half nearer the viewer, −1 for the far half */
  half: 1 | -1;
  role: 'tip' | 'body';
}

const OPEN = 0.3; // share of the step spent opening the flap

export function reverseRays(el: ReverseEl, t: number) {
  let s = Math.PI;
  let psi = Math.PI / 2;
  if (t < OPEN) psi = (Math.PI / 2) * (t / OPEN);
  else {
    // ease into the landing: the halves' closing angle goes like a square root
    // of the remaining sweep, so slow the sweep quadratically to land smoothly
    const u = (t - OPEN) / (1 - OPEN);
    s = Math.PI + el.delta * (1 - (1 - u) * (1 - u));
    const a = Math.cos(s);
    const b = Math.sin(s);
    if (Math.abs(b) > 1e-12) {
      const cp = (-Math.cos(el.gamma) * (1 + a)) / (b * Math.sin(el.gamma));
      psi = Math.acos(Math.max(-1, Math.min(1, cp)));
    }
  }
  const n: V3 = [0, 0, el.half];
  const cg = Math.cos(el.gamma);
  const sg = Math.sin(el.gamma);
  const LF = add3(mul3(el.up, cg), mul3(add3(mul3(el.w, Math.cos(psi)), mul3(n, Math.sin(psi))), sg));
  const S = add3(mul3(el.up, Math.cos(s)), mul3(el.w, Math.sin(s)));
  return { LF, S, psi };
}

export function reverseXf(el: ReverseEl, t: number): Xf {
  const tt = Math.min(1 - 1e-6, Math.max(1e-6, t));
  const { LF, S } = reverseRays(el, tt);
  const l0 = add3(mul3(el.up, Math.cos(el.gamma)), mul3(el.w, Math.sin(el.gamma)));
  const down = mul3(el.up, -1);
  const R = el.role === 'body' ? mapPair(el.up, l0, el.up, LF) : mapPair(l0, down, LF, S);
  const ra: V3 = [
    R[0] * el.apex[0] + R[1] * el.apex[1] + R[2] * el.apex[2],
    R[3] * el.apex[0] + R[4] * el.apex[1] + R[5] * el.apex[2],
    R[6] * el.apex[0] + R[7] * el.apex[1] + R[8] * el.apex[2]
  ];
  return { R, t: sub3(el.apex, ra) };
}
