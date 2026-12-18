import { square, type ModelDef } from '$lib/paper/model';
import { rotate, say, shape, squash, turnOver, valley, view } from '$lib/paper/ops';
import { atAngle, bring, pointOn, pt, through, type PointRef } from '$lib/paper/refs';

// each front corner hinges at the middle of the top edge and swings down to
// 60° below the edge, so its tip pokes out past the slanted side
const wingTip = (corner: string): PointRef => (s) => {
  const p = pt(s, 'mB');
  const c = pt(s, corner);
  return [p[0] + Math.sign(c[0] - p[0]) * 50, p[1] + 50 * Math.sqrt(3)];
};

export const butterfly: ModelDef = {
  slug: 'butterfly',
  name: 'Butterfly',
  level: 3,
  minutes: 6,
  paper: square(200, 'back'),
  names: { O: 'the top point', mB: 'the middle of the bottom edge', mT: 'the middle of the top edge', mL: 'the middle of the left edge', mR: 'the middle of the right edge', BL: 'the corner', BR: 'the corner', TR: 'the corner' },
  steps: [
    [valley(bring('mT').to('mB')), say('Fold the paper in half, top edge down to the bottom edge.')],
    [valley(bring('mL').to('mR')), say('Fold in half again, left edge over to the right edge.')],
    [squash({ flap: 'BL', hinge: through('O', 'mB') }), say('Squash fold: lift the top flap, open it and press it flat into a triangle.')],
    turnOver(),
    [squash({ flap: 'BR', hinge: through('O', 'mB') }), say('Squash the other side too. This is the waterbomb base.')],
    [rotate(180), say('Turn it around so the point is at the bottom.')],
    [
      valley(bring('TR').to(wingTip('TR')), { layers: { flap: 'TR' } }),
      valley(bring('BR').to(wingTip('BR')), { layers: { flap: 'BR' } }),
      say('Fold the two top corners of the front layer down and out past the sides: the lower wings.')
    ],
    [
      shape({ region: { line: ['mB', 'O'], side: pointOn(atAngle('mB', 0), -50) }, hinge: ['mB', 'O'], angle: 24 }),
      shape({ region: { line: ['mB', 'O'], side: pointOn(atAngle('mB', 0), 50) }, hinge: ['mB', 'O'], angle: 24 }),
      view({ tilt: -24, turn: 0 }),
      say('Pinch the middle and lift the wings into a V. Your butterfly is done!')
    ]
  ]
};
