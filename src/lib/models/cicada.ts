import { diamond, type ModelDef } from '$lib/paper/model';
import { mountain, say, valley } from '$lib/paper/ops';
import { atAngle, bring } from '$lib/paper/refs';

// each wing hinges on a line through its flap's outer corner (∓50, −50), so the
// whole flap folds cleanly: the tip (70.7 from that corner) swings down to 62°
// below the horizontal, just past the bottom point
const r = 50 * Math.SQRT2;
const a = (62 * Math.PI) / 180;
const wing = (s: 1 | -1): [number, number] => [s * (50 - r * Math.cos(a)), -50 + r * Math.sin(a)];

/** Cicada (semi): a triangle, the corners up, the wings down, the head folded twice. */
export const cicada: ModelDef = {
  slug: 'cicada',
  name: 'Cicada',
  level: 2,
  minutes: 5,
  paper: diamond(200, 'back'),
  names: { T: 'the top point', B: 'the bottom corner', L: 'the left corner', R: 'the right corner', O: 'the bottom point' },
  steps: [
    [valley(bring('B').to('T')), say('Fold the bottom corner up to the top corner.')],
    [valley(bring('L').to('T')), valley(bring('R').to('T')), say('Fold both bottom corners up to the top point.')],
    [
      // each flap's tip swings down past the bottom point and out: a wing
      valley(bring('L').to(wing(-1)), { layers: { flap: 'L' } }),
      valley(bring('R').to(wing(1)), { layers: { flap: 'R' } }),
      say('Fold the two flaps down so their tips stick out past the bottom: the wings.')
    ],
    [valley(bring('B').to([0, -38]), { layers: { top: 1, at: [0, -92] } }), say('Fold the top layer of the top point down.')],
    [valley(bring('T').to([0, -58]), { layers: { top: 1, at: [0, -92] } }), say('Fold the next layer down too, a little higher: the head.')],
    [
      mountain(atAngle([-41, 0], 90), { side: [-49, -50] }),
      mountain(atAngle([41, 0], 90), { side: [49, -50] }),
      say('Fold the two sides behind. Your cicada is done!')
    ]
  ]
};
