import { rect, type ModelDef } from '$lib/paper/model';
import { foldUnfold, mountain, say, valley, view } from '$lib/paper/ops';
import { along, bisect, through } from '$lib/paper/refs';

const paper = rect(140, 198, 'back');
const centre = through('mT', 'mB');
const wing = through('mT', along('mB', 'BR', 0.3));

export const airplane: ModelDef = {
  slug: 'airplane',
  name: 'Paper airplane',
  level: 1,
  minutes: 3,
  paper,
  names: { mT: 'the top edge', mB: 'the bottom edge', mL: 'the left edge', mR: 'the right edge', TL: 'the top-left corner', TR: 'the top-right corner' },
  steps: [
    [foldUnfold(through('mT', 'mB'), { side: 'mL' }), say('Fold the paper in half the long way, then unfold: the centre crease.')],
    [
      valley(bisect(through('TL', 'TR'), centre, 'mL'), { side: 'TL' }),
      valley(bisect(through('TL', 'TR'), centre, 'mR'), { side: 'TR' }),
      say('Fold the top corners to the centre crease.')
    ],
    [mountain(centre, { side: 'BL' }), say('Fold the plane in half, away from you.')],
    [
      valley(wing, { side: 'BR', angle: 76, layers: { top: 1, at: along('BR', 'mB', 0.4) } }),
      // after folding in half, corner BL sits directly behind BR
      mountain(wing, { side: 'BL', angle: 76, layers: { bottom: 1, at: along('BL', 'mB', 0.4) } }),
      view({ tilt: -40, turn: -50 }),
      say('Fold both wings down level with the bottom edge and open them out. Ready to fly!')
    ]
  ]
};
