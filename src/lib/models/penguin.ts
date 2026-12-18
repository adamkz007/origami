import { diamond, type ModelDef } from '$lib/paper/model';
import { drawEye, foldUnfold, mountain, say, valley } from '$lib/paper/ops';
import { along, bring, through } from '$lib/paper/refs';

const paper = diamond(200, 'back');
paper.marks.beak = [0, -76]; // lands 24 below the head fold line
paper.marks.eyeL = [-11, -64];
paper.marks.eyeR = [11, -64];

/** Penguin: side folds hinge at the top corner, leaving a white belly. */
export const penguin: ModelDef = {
  slug: 'penguin',
  name: 'Penguin',
  level: 3,
  minutes: 6,
  paper,
  names: { T: 'the top corner', B: 'the bottom corner', L: 'the left corner', R: 'the right corner', O: 'the centre', beak: 'the head' },
  steps: [
    [foldUnfold(bring('L').to('R')), say('Fold in half side to side, then unfold: the centre line.')],
    [
      valley(through('T', along('L', 'B', 0.3)), { side: 'L' }),
      valley(through('T', along('R', 'B', 0.3)), { side: 'R' }),
      say('Fold both side corners in from the top corner, leaving a gap down the middle: the wings and the white belly.')
    ],
    [valley(bring('T').to('O')), say('Fold the top corner down to the centre.')],
    [valley(bring('T').to('beak'), { layers: { flap: 'T' } }), say('Fold the very tip back up a little: the beak.')],
    [mountain(bring('B').to(along('B', 'O', 0.84))), say('Fold the bottom corner behind so the penguin can stand.')],
    [drawEye('eyeL'), drawEye('eyeR'), say('Draw the eyes. Your penguin is done!')]
  ]
};
