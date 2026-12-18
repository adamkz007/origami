import type { ModelDef } from '$lib/paper/model';
import { reverseFold, say, valley, mountain, view } from '$lib/paper/ops';
import { along, atAngle, pointOn } from '$lib/paper/refs';
import { birdBase, birdPaper } from './crane';

/**
 * Flapping bird: the bird base with its legs reverse-folded up (not narrowed,
 * so they stay broad), a head, and wings that rise and fall.
 */
export const flappingbird: ModelDef = {
  slug: 'flappingbird',
  name: 'Flapping bird',
  level: 4,
  minutes: 12,
  paper: birdPaper,
  names: { T: 'the top corner', B: 'the bottom corner', L: 'the left corner', R: 'the right corner', O: 'the centre' },
  steps: [
    ...birdBase,
    [
      // a leg hanging straight down, reflected over a line at 152.5°, points out at
      // 35° above the horizontal; folding right where the legs divide keeps it long and clear of the wings
      reverseFold(atAngle(along('O', 'B', 0.33), 27.5), { flap: 'T' }),
      reverseFold(atAngle(along('O', 'B', 0.33), 152.5), { flap: 'B' }),
      say('Inside-reverse fold both bottom points up between the layers: the neck and the tail.')
    ],
    [
      // 20 units down the neck from its tip, a line at 190° turns the tip into a head
      reverseFold(atAngle(pointOn(atAngle('B', 35), 20), 190), { flap: 'B' }),
      say('Inside-reverse fold the tip of the neck to make the head.')
    ],
    [
      valley(atAngle('O', 0), { side: 'L', angle: 35, layers: { top: 1, at: along('L', 'O', 0.3) } }),
      mountain(atAngle('O', 0), { side: 'R', angle: 35, layers: { bottom: 1, at: along('R', 'O', 0.3) } }),
      view({ tilt: -15, turn: -40 }),
      say('Curve the wings out a little. Hold the neck and pull the tail: the wings flap!')
    ]
  ]
};
