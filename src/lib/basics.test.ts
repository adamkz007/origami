import { describe, expect, it } from 'vitest';
import { apply2 } from '$lib/paper/geom';
import { placeAt, solvePaper } from '$lib/paper/render';
import { basics, foldedBasic } from './basics';

describe('Folding Basics demos', () => {
  it('covers the standard fold types', () => {
    expect(basics.map((b) => b.name)).toEqual([
      'Valley fold', 'Mountain fold', 'Crease', 'Pleat', 'Turn over', 'Rotate',
      'Squash fold', 'Petal fold', 'Inside reverse fold', 'Outside reverse fold'
    ]);
  });

  describe.each(basics.map((b) => b.slug))('%s', (slug) => {
    const b = basics.find((x) => x.slug === slug)!;
    const c = foldedBasic(b, true); // throws on any physical problem

    it('demonstrates the fold it is named after', () => {
      const shown = c.steps.slice(-b.show).map((s) => s.text).join(' ');
      const word = { crease: 'unfold', pleat: 'Valley fold', 'turn-over': 'Turn', rotate: 'Rotate' }[slug] ?? b.name.split(' ')[0];
      expect(shown).toContain(word);
      if (slug.endsWith('reverse')) expect(shown).toContain(b.name.split(' ')[0]);
    });

    it('stays in one piece mid-motion', () => {
      for (const st of c.steps.slice(-b.show))
        for (const t of [0.15, 0.4, 0.6, 0.85]) {
          const placed = st.pieces.map((p) => {
            const M = placeAt(p, t);
            return { pts: p.poly.map((q) => apply2(M, q)) };
          });
          expect(solvePaper(st, placed).stretch).toBeLessThan(0.02);
        }
    });
  });
});
