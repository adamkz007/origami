/**
 * Folding Basics: one short demo per fold type, built on the paper engine.
 * Each demo is a model whose last `show` steps are the fold being taught;
 * the steps before them only set the paper up.
 */
import { compile, rect, square, type Compiled, type ModelDef } from '$lib/paper/model';
import { foldUnfold, mountain, reverseFold, rotate, turnOver, valley, view, type Op } from '$lib/paper/ops';
import { along, atAngle, bring } from '$lib/paper/refs';
import { birdBase, birdPaper } from '$lib/models/crane';

export interface Basic {
  slug: string;
  name: string;
  def: ModelDef;
  /** how many final steps make up the demo */
  show: number;
}

const demo = (slug: string, name: string, paper: ModelDef['paper'], steps: (Op | Op[])[], show = 1): Basic => ({
  slug,
  name,
  show,
  def: { slug: `basics-${slug}`, name, level: 1, minutes: 1, paper, steps }
});

// A narrow strip folded in half lengthwise: a two-layer flap (like a neck) with
// its folded edge on the left and open edges on the right, tip at the bottom.
// Seen in three-quarter view, so the flap's opening is visible.
const strip = () => rect(60, 200, 'back');
const halfStrip = () => [[valley(bring('mL').to('mR')), view({ tilt: -38, turn: 32 })]];
// Both lines start on the folded edge, 70% of the way down. An inside reverse
// slants toward the tip, turning it in between the layers; an outside reverse
// slants back toward the body, so the tip can wrap around the open edges.
const spinePoint = along('mT', 'mB', 0.7);
const insideLine = atAngle(spinePoint, 50);
const outsideLine = atAngle(spinePoint, -50);

export const basics: Basic[] = [
  demo('valley', 'Valley fold', square(160, 'front'), [valley(bring('mB').to('mT'))]),
  demo('mountain', 'Mountain fold', square(160, 'front'), [mountain(bring('mB').to('mT'))]),
  demo('crease', 'Crease', square(160, 'front'), [foldUnfold(bring('BL').to('TR'))]),
  demo(
    'pleat',
    'Pleat',
    square(160, 'front'),
    [valley(bring('mT').to(along('mT', 'mB', 0.7))), valley(bring('mT').to(along('mT', 'mB', 0.35)), { layers: { flap: 'mT' } })],
    2
  ),
  demo('turn-over', 'Turn over', square(160, 'front'), [valley(bring('BR').to('O')), turnOver()]),
  demo('rotate', 'Rotate', square(160, 'front'), [valley(bring('BR').to('O')), rotate(90)]),
  demo('squash', 'Squash fold', birdPaper, birdBase.slice(0, 3)),
  demo('petal', 'Petal fold', birdPaper, birdBase.slice(0, 8)),
  demo('inside-reverse', 'Inside reverse fold', strip(), [...halfStrip(), reverseFold(insideLine, { flap: 'BL' })]),
  demo('outside-reverse', 'Outside reverse fold', strip(), [
    ...halfStrip(),
    reverseFold(outsideLine, { flap: 'BL', outside: true })
  ])
];

const cache = new Map<string, Compiled>();

export function foldedBasic(b: Basic, validate = false): Compiled {
  const key = `${b.slug}:${validate}`;
  let c = cache.get(key);
  if (!c) {
    c = compile(b.def, { validate });
    cache.set(key, c);
  }
  return c;
}
