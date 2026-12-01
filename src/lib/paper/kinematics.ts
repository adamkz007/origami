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
