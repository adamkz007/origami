import { diamond, type ModelDef } from '$lib/paper/model';
import { foldUnfold, mountain, reverseFold, say, turnOver, valley } from '$lib/paper/ops';
import { atAngle, bisect, bring, pointOn, through } from '$lib/paper/refs';

const paper = diamond(200, 'back');
// where the first kite folds meet the upper and lower right edges
const k = 100 * (Math.SQRT2 - 1);
Object.assign(paper.marks, { kT: [k, -(100 - k)], kB: [k, 100 - k] });
const centre = through('L', 'R');

/** Swan: a kite narrowed twice, folded in half, neck and head reverse-folded. */
export const swan: ModelDef = {
  slug: 'swan',
  name: 'Swan',
  level: 3,
  minutes: 8,
  paper,
  names: { T: 'the top corner', B: 'the bottom corner', L: 'the sharp point', R: 'the wide end', O: 'the centre', kT: 'the top corner', kB: 'the bottom corner' },
  steps: [
    [foldUnfold(bring('T').to('B')), say('Fold in half, top corner to bottom corner, then unfold: the centre line.')],
    [
      valley(bisect(through('L', 'T'), centre, 'T'), { side: 'T' }),
      valley(bisect(through('L', 'B'), centre, 'B'), { side: 'B' }),
      say('Fold the two edges by the left corner to the centre line: a kite.')
    ],
    turnOver(),
    [
      valley(bisect(through('L', 'kT'), centre, 'kT'), { side: 'kT' }),
      valley(bisect(through('L', 'kB'), centre, 'kB'), { side: 'kB' }),
      say('Fold the long edges to the centre line again, making it narrower.')
    ],
    [mountain(centre, { side: [0, 20] }), say('Fold in half, away from you.')],
    // the neck points right (0°); reflected over a line at 130° it rises at 100°
    [reverseFold(atAngle([20, 0], 130), { flap: 'L' }), say('Inside-reverse fold the point up: the neck.')],
    // 22 down the neck from its tip, a line at 135° turns the tip forward: the head
    [reverseFold(atAngle(pointOn(atAngle('L', 80), 22), 135), { flap: 'L' }), say('Inside-reverse fold the tip of the neck forward: the head. Your swan is done!')]
  ]
};
