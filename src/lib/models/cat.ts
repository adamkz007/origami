import { diamond, type ModelDef } from '$lib/paper/model';
import { drawEye, say, turnOver, valley } from '$lib/paper/ops';
import { bring } from '$lib/paper/refs';

const paper = diamond(200, 'back');
// each ear hinges on a line through its flap's outer corner (∓50, 50), so the
// tip (70.7 from that corner) swings up to 78° above the horizontal
const r = 50 * Math.SQRT2;
const a = (78 * Math.PI) / 180;
const ear = (s: 1 | -1): [number, number] => [s * (50 - r * Math.cos(a)), 50 - r * Math.sin(a)];
// after the first fold the triangle hangs point-down from its folded top edge;
// the face (seen from the back) is the top half of the sheet
Object.assign(paper.marks, { eyeL: [-16, -38], eyeR: [16, -38], nose: [0, -60], crown: [0, -18], chin: [0, -82] });

/** Cat face: corners down to the chin, then back up past the top as ears. */
export const cat: ModelDef = {
  slug: 'cat',
  name: 'Cat face',
  level: 1,
  minutes: 4,
  paper,
  names: { T: 'the top corner', B: 'the bottom corner', L: 'the left corner', R: 'the right corner', O: 'the middle of the top edge' },
  steps: [
    [valley(bring('T').to('B')), say('Fold the top corner down to the bottom corner.')],
    [valley(bring('L').to('B')), valley(bring('R').to('B')), say('Fold both side corners down to the bottom point.')],
    [
      // each corner swings back up and out, past the top point: an ear
      valley(bring('L').to(ear(-1)), { layers: { flap: 'L' } }),
      valley(bring('R').to(ear(1)), { layers: { flap: 'R' } }),
      say('Fold the two points back up and out past the top: the ears.')
    ],
    turnOver(),
    [valley(bring('O').to([0, 22]), { layers: { top: 2, at: [0, 6] } }), say('Fold the top point down a little.')],
    [valley(bring('B').to([0, 72]), { layers: { top: 2, at: [0, 96] } }), say('Fold the bottom point up a little.')],
    [drawEye('eyeL'), drawEye('eyeR'), drawEye('nose'), say('Draw the eyes and nose. Your cat is done!')]
  ]
};
