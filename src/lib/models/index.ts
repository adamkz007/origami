import { compile, type Compiled, type ModelDef } from '$lib/paper/model';
import { airplane } from './airplane';
import { boat } from './boat';
import { cat } from './cat';
import { cicada } from './cicada';
import { cup } from './cup';
import { dog } from './dog';
import { flappingbird } from './flappingbird';
import { hat } from './hat';
import { heart } from './heart';
import { helmet } from './helmet';
import { tulip } from './tulip';
import { butterfly } from './butterfly';
import { crane } from './crane';
import { fish } from './fish';
import { lotus } from './lotus';
import { penguin } from './penguin';
import { sonobe } from './sonobe';
import { swan } from './swan';
import { whale } from './whale';

/** Every model, simple → hard. */
export const models: ModelDef[] = [
  fish,
  cup,
  dog,
  airplane,
  tulip,
  hat,
  cat,
  boat,
  helmet,
  heart,
  cicada,
  whale,
  penguin,
  butterfly,
  swan,
  crane,
  flappingbird,
  lotus,
  sonobe
].sort(
  (a, b) => a.level - b.level
);

export const getModel = (slug: string) => models.find((m) => m.slug === slug);

export const nextModel = (slug: string) => {
  const i = models.findIndex((m) => m.slug === slug);
  return i >= 0 && i < models.length - 1 ? models[i + 1] : undefined;
};

const cache = new Map<string, Compiled>();

/** Fold a model (memoised). Validation runs in tests and at build time. */
export function folded(slug: string, validate = false): Compiled {
  const key = `${slug}:${validate}`;
  let c = cache.get(key);
  if (!c) {
    const def = getModel(slug);
    if (!def) throw new Error(`no model "${slug}"`);
    c = compile(def, { validate });
    cache.set(key, c);
  }
  return c;
}
