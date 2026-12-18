import { diamond, type ModelDef } from '$lib/paper/model';
import { say, valley } from '$lib/paper/ops';
import { atAngle, bring, pointOn } from '$lib/paper/refs';

/** Tulip flower: the two corners fold up past the top as petals. */
export const tulip: ModelDef = {
  slug: 'tulip',
  name: 'Tulip',
  level: 1,
  minutes: 3,
  paper: diamond(200, 'back'),
  names: { T: 'the top corner', B: 'the bottom corner', L: 'the left corner', R: 'the right corner', O: 'the centre' },
  steps: [
    [valley(bring('B').to('T')), say('Fold the bottom corner up to the top corner.')],
    // each petal hinges at the middle of the base: its corner swings up to stand
    // 20° out from upright (still 100 from the centre, so the line runs through it)
    [valley(bring('L').to(pointOn(atAngle('O', -110), 100))), say('Fold the left corner up so it stands just left of the top.')],
    [valley(bring('R').to(pointOn(atAngle('O', -70), 100))), say('Fold the right corner up over it, just right of the top. Your tulip is done!')]
  ]
};
