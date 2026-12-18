import { diamond, type ModelDef } from '$lib/paper/model';
import { drawEye, mountain, say, valley } from '$lib/paper/ops';
import { along, bring, through } from '$lib/paper/refs';

const paper = diamond(200, 'back');
// the top half folds down over the bottom, so its paper is mirrored top-to-bottom
Object.assign(paper.marks, { eyeL: [-24, -30], eyeR: [24, -30], nose: [0, -64] });

export const dog: ModelDef = {
  slug: 'dog',
  name: 'Dog face',
  level: 1,
  minutes: 3,
  paper,
  names: { T: 'the top corner', B: 'the bottom corner', L: 'the left corner', R: 'the right corner', O: 'the middle of the top edge' },
  steps: [
    [valley(bring('T').to('B')), say('Fold the top corner down to the bottom corner.')],
    [
      // each ear hinges from 45% along the top edge to a quarter of the way down the side,
      // so the corner drops to hang beside the face
      valley(through(along('O', 'L', 0.45), along('L', 'B', 0.25)), { side: 'L' }),
      valley(through(along('O', 'R', 0.45), along('R', 'B', 0.25)), { side: 'R' }),
      say('Fold both side corners down to make the ears.')
    ],
    [valley(bring('T').to(along('B', 'O', 0.25)), { layers: { flap: 'T' } }), say('Fold the front bottom tip up a little.')],
    [mountain(bring('B').to(along('B', 'O', 0.25)), { layers: { flap: 'B' } }), say('Fold the back tip behind.')],
    [drawEye('eyeL'), drawEye('eyeR'), drawEye('nose'), say('Draw the eyes and nose. Your dog is done!')]
  ]
};
