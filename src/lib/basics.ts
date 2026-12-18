/**
 * Folding Basics: one short demo per fold type, built on the paper engine.
 * Each demo is a model whose last `show` steps are the fold being taught;
 * the steps before them only set the paper up.
 */
import { compile, diamond, square, type Compiled, type ModelDef } from '$lib/paper/model';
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

// a triangle folded in half again: a two-layer flap joined along the centre line
// seen in three-quarter view, so the flap's opening is visible
const halfTriangle = () => [[valley(bring('L').to('R')), view({ tilt: -38, turn: 32 })]];
// An inside reverse turns the tip back into the body; an outside reverse wraps
// it around the outside, so its line slopes the other way.
const insideLine = atAngle(along('T', 'B', 0.62), 32);
const outsideLine = atAngle(along('T', 'B', 0.62), 148);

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
  demo('inside-reverse', 'Inside reverse fold', diamond(200, 'front'), [...halfTriangle(), reverseFold(insideLine, { flap: 'B' })]),
  demo('outside-reverse', 'Outside reverse fold', diamond(200, 'front'), [
    ...halfTriangle(),
    reverseFold(outsideLine, { flap: 'B', outside: true })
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
