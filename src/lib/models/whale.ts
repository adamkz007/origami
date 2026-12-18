import { diamond, type ModelDef } from '$lib/paper/model';
import { drawEye, foldUnfold, mountain, reverseFold, say, valley } from '$lib/paper/ops';
import { atAngle, bisect, bring, through } from '$lib/paper/refs';

const paper = diamond(200, 'back');
// where the kite folds meet the upper and lower right edges
const k = 100 * (Math.SQRT2 - 1);
Object.assign(paper.marks, { kT: [k, -(100 - k)], kB: [k, 100 - k], eye: [58, -12] });
const centre = through('L', 'R');

/** Whale: a kite, the wide end folded over, in half, the tail flicked up. */
export const whale: ModelDef = {
  slug: 'whale',
  name: 'Whale',
  level: 2,
  minutes: 5,
  paper,
  names: { T: 'the top corner', B: 'the bottom corner', L: 'the left corner', R: 'the right corner', O: 'the centre', kT: 'the top flap corner', kB: 'the bottom flap corner' },
  steps: [
    [foldUnfold(bring('T').to('B')), say('Fold in half, top corner to bottom corner, then unfold: the centre line.')],
    [
      valley(bisect(through('L', 'T'), centre, 'T'), { side: 'T' }),
      valley(bisect(through('L', 'B'), centre, 'B'), { side: 'B' }),
      say('Fold the two left edges to the centre line: a kite.')
    ],
    [valley(through('kT', 'kB'), { side: 'R' }), say('Fold the wide end over, level with the corners of the flaps.')],
    [mountain(centre, { side: [0, 40] }), say('Fold the whale in half, away from you.')],
    // the tail points left (180°); reflected over a line at 35° it points up-left at 70°
    [reverseFold(atAngle([-35, 0], 35), { flap: 'L' }), say('Inside-reverse fold the tail up.')],
    [drawEye('eye'), say('Draw an eye. Your whale is done!')]
  ]
};
