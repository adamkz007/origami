<script lang="ts">
  import { basics, foldedBasic } from '$lib/basics';
  import FoldLoop from '$lib/components/FoldLoop.svelte';
  import Icon from '$lib/components/Icon.svelte';
  import Tools from '$lib/components/Tools.svelte';

  const demos = basics.map((b) => ({ ...b, model: foldedBasic(b) }));
</script>

<svelte:head>
  <title>Folding Basics · origa.mi</title>
  <meta name="description" content="Every basic origami fold, animated on real paper." />
</svelte:head>

<header>
  <a href="/" class="icon-btn" aria-label="All models"><Icon name="back" /></a>
  <h1>Folding Basics</h1>
  <Tools />
</header>

<main>
  <ul class="grid">
    {#each demos as d, i (d.slug)}
      <li class="card" style="--tilt:{[-1.1, 0.9, -0.6, 1.2, -0.9][i % 5]}deg">
        <div class="paper">
          <FoldLoop model={d.model} show={d.show} label={d.name} />
        </div>
        <h2>{d.name}</h2>
      </li>
    {/each}
  </ul>
</main>

<style>
  header {
    display: flex;
    align-items: center;
    gap: 8px;
    max-width: 1080px;
    margin: 0 auto;
    padding: 14px 16px 0;
  }
  h1 {
    flex: 1;
    font-size: 42px;
  }
  main {
    max-width: 1080px;
    margin: 0 auto;
    padding: 20px 16px 64px;
  }
  .grid {
    list-style: none;
    margin: 0;
    padding: 0;
    display: grid;
    grid-template-columns: repeat(auto-fill, minmax(min(100%, 240px), 1fr));
    gap: 26px 22px;
  }
  .card {
    background: var(--card);
    border-radius: var(--radius);
    padding: 10px 10px 12px;
    box-shadow:
      0 1px 0 var(--kraft) inset,
      0 6px 18px var(--shadow);
    transform: rotate(var(--tilt));
  }
  .paper {
    aspect-ratio: 1;
    border-radius: 10px;
    background: var(--bg);
    padding: 8%;
  }
  h2 {
    font-size: 30px;
    padding: 8px 4px 0;
    text-align: center;
  }
  @media (max-width: 560px) {
    .grid {
      grid-template-columns: repeat(2, 1fr);
      gap: 16px 12px;
    }
    h2 {
      font-size: 22px;
    }
    h1 {
      font-size: 34px;
    }
  }
</style>
