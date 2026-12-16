<script lang="ts">
  import { parseAnswerBlocks } from '$lib/data/parseFlashcards';
  import { X, ZoomIn } from 'lucide-svelte';

  let { answer, accent }: { answer: string; accent: string } = $props();

  const blocks = $derived(parseAnswerBlocks(answer));
  let zoomedImage = $state<{ src: string; alt: string } | null>(null);

  type Segment = { kind: 'bold' | 'arrow' | 'drcr' | 'warn' | 'text'; value: string };

  function tokenizeInline(text: string): Segment[] {
    const out: Segment[] = [];
    const regex = /(\*\*[^*]+\*\*|→|⚠|\b(?:DR|CR)\b)/g;
    let last = 0;
    for (const match of text.matchAll(regex)) {
      const idx = match.index ?? 0;
      if (idx > last) out.push({ kind: 'text', value: text.slice(last, idx) });
      const token = match[0];
      if (token.startsWith('**')) out.push({ kind: 'bold', value: token.slice(2, -2) });
      else if (token === '→') out.push({ kind: 'arrow', value: '→' });
      else if (token === '⚠') out.push({ kind: 'warn', value: '⚠' });
      else out.push({ kind: 'drcr', value: token });
      last = idx + token.length;
    }
    if (last < text.length) out.push({ kind: 'text', value: text.slice(last) });
    return out;
  }
  function subheaderStyle(title: string): string {
    if (title.startsWith('SAME FOR IFRS AND ASPE')) {
      return 'background-color: rgba(16, 185, 129, 0.18); color: #6ee7b7;';
    }
    if (title.startsWith('IFRS')) {
      return 'background-color: rgba(56, 189, 248, 0.18); color: #7dd3fc;';
    }
    if (title.startsWith('ASPE')) {
      return 'background-color: rgba(167, 139, 250, 0.2); color: #ddd6fe;';
    }
    if (title === 'TRAP') {
      return 'background-color: rgba(244, 63, 94, 0.22); color: #fda4af;';
    }
    return `background-color: ${accent}24; color: ${accent};`;
  }
</script>

{#snippet inlineText(text: string)}
  {#each tokenizeInline(text) as seg}
    {#if seg.kind === 'bold'}
      <strong class="font-bold text-white">{seg.value}</strong>
    {:else if seg.kind === 'arrow'}
      <span class="mx-0.5 font-bold" style="color: {accent}">→</span>
    {:else if seg.kind === 'warn'}
      <span
        class="mr-1 inline-block rounded bg-amber-500/20 px-1.5 py-0.5 text-[11px] font-bold text-amber-300"
      >
        ⚠
      </span>
    {:else if seg.kind === 'drcr'}
      <span
        class="inline-block rounded px-1.5 py-0.5 text-[11px] font-bold tracking-wide {seg.value ===
        'DR'
          ? 'bg-emerald-500/20 text-emerald-300'
          : 'bg-sky-500/20 text-sky-300'}"
      >
        {seg.value}
      </span>
    {:else}
      {seg.value}
    {/if}
  {/each}
{/snippet}

<div class="w-full space-y-3 text-left text-[15px] leading-relaxed text-white/90">
  {#each blocks as block}
    {#if block.type === 'subheader'}
      <div class="pt-1">
        <div class="flex flex-wrap items-baseline gap-2">
          <span
            class="inline-block rounded-md px-2 py-0.5 text-[11px] font-bold uppercase tracking-wider"
            style={subheaderStyle(block.title)}
          >
            {block.title}
          </span>
          {#if block.note}
            <span class="text-xs font-medium text-white/70">{block.note}</span>
          {/if}
        </div>
      </div>
    {:else if block.type === 'formula'}
      <div
        class="rounded-xl border border-white/15 bg-white/[0.06] px-3.5 py-2.5 text-[14px] font-semibold text-white shadow-sm"
      >
        {@render inlineText(block.text)}
      </div>
    {:else if block.type === 'callout'}
      <div
        class="rounded-xl border-l-4 bg-white/[0.05] px-3.5 py-2.5 text-[14px] font-medium text-white"
        style="border-left-color: {accent}"
      >
        {#if block.label}
          <span class="mr-1 font-bold" style="color: {accent}">{block.label} →</span>
        {/if}
        {@render inlineText(block.text)}
      </div>
    {:else if block.type === 'image'}
      <button
        type="button"
        onclick={() => (zoomedImage = { src: block.src, alt: block.alt })}
        class="group relative w-full overflow-hidden rounded-xl border border-white/20 bg-white p-1.5 shadow-md transition-transform active:scale-[0.99]"
      >
        <img
          src={block.src}
          alt={block.alt}
          class="h-auto w-full rounded-lg object-contain"
          loading="lazy"
        />
        <span
          class="absolute bottom-2.5 right-2.5 inline-flex items-center gap-1 rounded-full bg-[#292524]/80 px-2 py-1 text-[10px] font-semibold text-white backdrop-blur-sm"
        >
          <ZoomIn class="h-3 w-3" />
          Tap to zoom
        </span>
      </button>
    {:else if block.type === 'table'}
      <div class="overflow-hidden rounded-xl border border-white/15 bg-white/[0.04]">
        <table class="w-full border-collapse text-left text-[13px]">
          <thead>
            <tr class="border-b border-white/15 bg-white/[0.06]">
              {#each block.headers as header}
                <th class="px-3 py-2 font-bold text-white">{header}</th>
              {/each}
            </tr>
          </thead>
          <tbody>
            {#each block.rows as row}
              <tr class="border-b border-white/10 last:border-b-0">
                {#each row as cell, ci}
                  <td
                    class="px-3 py-2 align-top {ci === 0
                      ? 'whitespace-nowrap font-semibold text-white'
                      : 'text-white/85'}"
                  >
                    {@render inlineText(cell)}
                  </td>
                {/each}
              </tr>
            {/each}
          </tbody>
        </table>
      </div>
    {:else if block.type === 'ordered'}
      <ol class="space-y-1.5">
        {#each block.items as item, idx}
          <li class="flex items-start gap-2.5">
            <span
              class="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full text-[11px] font-bold text-[#292524]"
              style="background-color: {accent}"
            >
              {idx + 1}
            </span>
            <span class="flex-1">{@render inlineText(item)}</span>
          </li>
        {/each}
      </ol>
    {:else if block.type === 'bullets'}
      <ul class="space-y-1.5">
        {#each block.items as item}
          <li
            class={item.isEntry
              ? 'rounded-lg border border-white/10 bg-white/[0.04] px-3 py-2 text-[14px]'
              : 'flex items-start gap-2'}
          >
            {#if !item.isEntry}
              <span
                class="mt-2 h-1.5 w-1.5 shrink-0 rounded-full"
                style="background-color: {accent}"
              ></span>
            {/if}
            <div class="flex-1 space-y-1">
              <div>{@render inlineText(item.text)}</div>
              {#if item.subItems.length > 0}
                <ul class="mt-1 space-y-1 pl-3">
                  {#each item.subItems as sub}
                    <li class="flex items-start gap-2 text-[14px] text-white/85">
                      {#if sub.orderedIndex !== undefined}
                        <span class="font-bold" style="color: {accent}">{sub.orderedIndex}.</span>
                      {:else}
                        <span class="mt-2 h-1 w-1 shrink-0 rounded-full bg-white/50"></span>
                      {/if}
                      <span class="flex-1">{@render inlineText(sub.text)}</span>
                    </li>
                  {/each}
                </ul>
              {/if}
            </div>
          </li>
        {/each}
      </ul>
    {:else}
      <p class="text-[15px] leading-relaxed text-white/90">{@render inlineText(block.text)}</p>
    {/if}
  {/each}
</div>

{#if zoomedImage}
  <div
    role="dialog"
    aria-modal="true"
    aria-label={zoomedImage.alt || 'Diagram preview'}
    class="fixed inset-0 z-50 flex items-center justify-center bg-black/90 p-3 backdrop-blur-sm"
  >
    <button
      type="button"
      aria-label="Close diagram preview"
      onclick={() => (zoomedImage = null)}
      class="absolute inset-0 h-full w-full cursor-zoom-out"
    ></button>
    <div class="relative z-10 max-h-[90dvh] w-full max-w-[92vw] overflow-auto rounded-2xl bg-white p-2 shadow-2xl">
      <button
        type="button"
        aria-label="Close"
        onclick={() => (zoomedImage = null)}
        class="absolute right-3 top-3 flex h-8 w-8 items-center justify-center rounded-full bg-[#292524]/85 text-white shadow"
      >
        <X class="h-4 w-4" />
      </button>
      <img src={zoomedImage.src} alt={zoomedImage.alt} class="h-auto w-full rounded-xl" />
    </div>
  </div>
{/if}