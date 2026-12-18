import { rect, type ModelDef } from '$lib/paper/model';
import { foldUnfold, mountain, say, valley } from '$lib/paper/ops';
import { bring, through } from '$lib/paper/refs';

const paper = rect(200, 250, 'back');
// after folding in half the sheet is 200 × 125; the corners of the folded edge
// fold to the centre line, 100 down, leaving a 25-tall brim below them
Object.assign(paper.marks, { tip: [0, 100], brimL: [-100, 100], brimR: [100, 100], brim: [0, 112] });

/** Paper hat: fold in half, corners to the middle, brims up. */
export const hat: ModelDef = {
  slug: 'hat',
  name: 'Paper hat',
  level: 1,
  minutes: 3,
  paper,
  names: { mT: 'the top edge', mB: 'the bottom edge', mL: 'the left corner', mR: 'the right corner', BL: 'the bottom-left corner', BR: 'the bottom-right corner', tip: 'the centre line' },
  steps: [
    [valley(bring('mT').to('mB')), say('Fold the paper in half, top edge down to the bottom.')],
    [foldUnfold(bring('BL').to('BR')), say('Fold in half side to side, then unfold: the centre line.')],
    [
      valley(bring('mL').to([0, 100])),
      valley(bring('mR').to([0, 100])),
      say('Fold the two top corners down to meet on the centre line.')
    ],
    [valley(through('brimL', 'brimR'), { side: 'brim', layers: { top: 1, at: 'brim' } }), say('Fold the front strip at the bottom up over the corners.')],
    [mountain(through('brimL', 'brimR'), { side: 'brim', layers: { bottom: 1, at: 'brim' } }), say('Fold the back strip up behind. Your hat is done!')]
  ]
};
