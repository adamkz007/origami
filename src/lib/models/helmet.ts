import { diamond, type ModelDef } from '$lib/paper/model';
import { mountain, say, valley } from '$lib/paper/ops';
import { along, bring, through } from '$lib/paper/refs';

const horn = (side: -1 | 1): [number, number] => [side * 50 * Math.SQRT1_2, 50 - 50 * Math.SQRT1_2];

/** Samurai helmet (kabuto). */
export const helmet: ModelDef = {
  slug: 'helmet',
  name: 'Samurai helmet',
  level: 2,
  minutes: 6,
  paper: diamond(200, 'front'),
  names: { T: 'the top corner', B: 'the bottom corner', L: 'the left corner', R: 'the right corner', O: 'the top point' },
  steps: [
    [valley(bring('T').to('B')), say('Fold the top corner down to the bottom corner.')],
    [valley(bring('L').to('B')), valley(bring('R').to('B')), say('Fold both side corners down to the bottom point.')],
    [
      valley(bring('L').to('O'), { layers: { flap: 'L' } }),
      valley(bring('R').to('O'), { layers: { flap: 'R' } }),
      say('Fold those two flaps back up to the top point.')
    ],
    [
      // each horn folds within its own small flap, hinged at the flap's lower
      // inner corner (0, 50): the tip (50 away) swings out to 45° up-and-out
      valley(bring('L').to(horn(-1)), { layers: { flap: 'L' } }),
      valley(bring('R').to(horn(1)), { layers: { flap: 'R' } }),
      say('Fold the two tips out at an angle to make the horns.')
    ],
    [valley(bring('T').to(along('B', 'O', 0.6)), { layers: { flap: 'T' } }), say('Fold the front bottom flap up, just short of the horns.')],
    [valley(through('mBL', 'mBR'), { side: along('B', 'O', 0.2), layers: { top: 1, at: along('B', 'O', 0.4) } }), say('Fold it up again along the bottom of the helmet: the brim.')],
    [mountain(bring('B').to('O'), { layers: { flap: 'B' } }), say('Fold the back flap behind. Your helmet is done!')]
  ]
};
