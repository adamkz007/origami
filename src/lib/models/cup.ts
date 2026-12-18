import { diamond, type ModelDef } from '$lib/paper/model';
import { mountain, say, valley } from '$lib/paper/ops';
import { bring, through } from '$lib/paper/refs';

// Each side corner lands on the opposite edge, (2 − √2) of the way up it.
// That makes the flap's lower edge exactly horizontal.
const t = 2 - Math.SQRT2;
const paper = diamond(200, 'back');
paper.marks.pR = [100 - 100 * t, -100 * t]; // on the right edge, top layer of the triangle
paper.marks.pL = [-100 + 100 * t, -100 * t]; // on the left edge

export const cup: ModelDef = {
  slug: 'cup',
  name: 'Cup',
  level: 1,
  minutes: 3,
  paper,
  names: { T: 'the top corner', B: 'the bottom corner', L: 'the left corner', R: 'the right corner', pL: 'the left edge', pR: 'the right edge' },
  steps: [
    [valley(bring('B').to('T')), say('Fold the bottom corner up to the top corner.')],
    [valley(bring('L').to('pR')), say('Fold the left corner across so it just touches the right edge.')],
    [valley(bring('R').to('pL')), say('Fold the right corner across the same way.')],
    [valley(through('pL', 'pR'), { side: 'B', layers: { flap: 'B' } }), say('Fold the front top flap down over the corners.')],
    [mountain(through('pL', 'pR'), { side: 'T', layers: { flap: 'T' } }), say('Fold the back flap down behind. Your cup is done!')]
  ]
};
