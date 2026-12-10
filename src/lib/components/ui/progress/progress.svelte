<script lang="ts">
  import type { WithElementRef } from '$lib/utils.js';
  import type { HTMLAttributes } from 'svelte/elements';
  import { cn } from '$lib/utils.js';

  let {
    ref = $bindable(null),
    class: className,
    value = 0,
    max = 100,
    ...restProps
  }: WithElementRef<HTMLAttributes<HTMLDivElement>> & {
    value?: number;
    max?: number;
  } = $props();

  const percentage = $derived(Math.min(100, Math.max(0, (value / (max || 100)) * 100)));
</script>

<div
  bind:this={ref}
  role="progressbar"
  aria-valuemin={0}
  aria-valuemax={max}
  aria-valuenow={value}
  class={cn('relative h-2 w-full overflow-hidden rounded-full bg-secondary', className)}
  {...restProps}
>
  <div
    class="h-full w-full flex-1 bg-primary transition-all duration-300 ease-out"
    style="transform: translateX(-{100 - percentage}%)"
  ></div>
</div>
