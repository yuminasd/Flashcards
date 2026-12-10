<script lang="ts">
  import type { WithElementRef } from '$lib/utils.js';
  import type { HTMLAttributes } from 'svelte/elements';
  import { cn } from '$lib/utils.js';

  let {
    ref = $bindable(null),
    class: className,
    children,
    ...restProps
  }: WithElementRef<HTMLAttributes<HTMLHeadingElement>> = $props();
</script>

<h3
  bind:this={ref}
  class={cn('text-lg font-semibold leading-snug tracking-tight', className)}
  {...restProps}
>
  {@render children?.()}
</h3>
