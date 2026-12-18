import { square, type ModelDef } from '$lib/paper/model';
import { foldUnfold, mountain, say, turnOver, valley } from '$lib/paper/ops';
import { atAngle, bring, through } from '$lib/paper/refs';
import type { V2 } from '$lib/paper/geom';

const paper = square(200, 'back');
// a point in each lobe (paper), for folding one lobe's corners at a time
// paper points that end up in each lobe's inner top corner
Object.assign(paper.marks, { lobeA: [-99, 24], lobeB: [99, 24] });

/** round off one lobe's corners (world, after turning over; x mirrored by `s`) */
const round = (lobe: string, s: 1 | -1) => {
  const p = (x: number, y: number): V2 => [s * x, y];
  return [
    mountain(through(p(12, -75), p(0, -63)), { side: p(1, -74), layers: { flap: lobe } }),
    mountain(through(p(54, -75), p(75, -54)), { side: p(74, -74) })
  ];
};

/** Heart: top and bottom to the middle, the bottom halves up, corners rounded. */
export const heart: ModelDef = {
  slug: 'heart',
  name: 'Heart',
  level: 2,
  minutes: 5,
  paper,
  names: { mT: 'the top edge', mB: 'the bottom edge', mL: 'the left edge', mR: 'the right edge', O: 'the centre' },
  steps: [
    [foldUnfold(bring('mL').to('mR')), say('Fold in half side to side, then unfold: the centre line.')],
    [valley(bring('mT').to('O')), say('Fold the top edge down to the centre.')],
    [valley(bring('mB').to([0, -50])), say('Fold the bottom edge up to the top edge.')],
    [
      // each half of the bottom edge swings up about a 45° line from its middle
      valley(atAngle([0, 25], 45), { side: [-60, 20] }),
      valley(atAngle([0, 25], -45), { side: [60, 20] }),
      say('Fold each half of the bottom edge up to the centre line.')
    ],
    turnOver(),
    [...round('lobeA', 1), ...round('lobeB', -1), say('Fold the top corners behind to round off the heart. Your heart is done!')]
  ]
};
