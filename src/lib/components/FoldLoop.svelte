<script lang="ts">
  import { onMount } from 'svelte';
  import type { Compiled } from '$lib/paper/model';
  import { fitEnds, fitPts, frameAt, T_SHOW, type ViewBox } from '$lib/paper/render';
  import { ui } from '$lib/ui.svelte';
  import PaperView from './PaperView.svelte';

  /** Loops the last `show` steps of a compiled demo, forever, while on screen. */
  let { model, show, label }: { model: Compiled; show: number; label: string } = $props();

  const STEP_MS = 2800;
  const BETWEEN_MS = 500;
  const END_MS = 1500;

  const first = $derived(model.steps.length - show);
  let k = $state(0);
  let u = $state(0);

  // one fixed view box for the whole demo, so the camera never jumps
  const vb: ViewBox = $derived.by(() => {
    const pts: [number, number][] = [];
    for (let i = first; i < model.steps.length; i++) {
      const e = fitEnds(model.steps[i], 0.1);
      for (const b of [e.start, e.end]) pts.push([b.x, b.y], [b.x + b.w, b.y + b.h]);
    }
    return fitPts(pts, 0.02);
  });

  const frame = $derived(ui.reducedMotion ? frameAt(model.steps[first], T_SHOW) : frameAt(model.steps[first + k], u));

  let el: HTMLDivElement | undefined = $state();

  onMount(() => {
    let visible = false;
    const io = new IntersectionObserver(([e]) => (visible = e.isIntersecting), { rootMargin: '60px' });
    if (el) io.observe(el);
    let raf = 0;
    let prev = performance.now();
    let elapsed = 0;
    const tick = (now: number) => {
      const dt = Math.min(64, now - prev);
      prev = now;
      if (visible && !ui.reducedMotion) {
        elapsed += dt;
        const last = k === show - 1;
        const hold = last ? END_MS : BETWEEN_MS;
        u = Math.min(1, elapsed / STEP_MS);
        if (elapsed > STEP_MS + hold) {
          elapsed = 0;
          u = 0;
          k = last ? 0 : k + 1;
        }
      }
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => {
      cancelAnimationFrame(raf);
      io.disconnect();
    };
  });
</script>

<div class="loop" bind:this={el}>
  <PaperView {frame} {vb} {label} />
</div>

<style>
  .loop {
    width: 100%;
    height: 100%;
  }
</style>
