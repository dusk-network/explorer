<script>
  import { formatDusk, formatDuskExact } from "#lib/dusk/currency/index.js";
  import { makeClassName } from "@duskit/string";
  /** @type {{className?:string, lux:bigint | number | string}} */
  let { className, lux } = $props();

  const [whole, decimals] = $derived(formatDusk(lux).split("."));
</script>

<p
  class={makeClassName(["dusk-amount", className])}
  data-tooltip-id="main-tooltip"
  data-tooltip-place="right"
  data-tooltip-text="{formatDuskExact(lux)} DUSK"
>
  {whole}{#if decimals}.<span class="decimal-shadow">{decimals}</span>{/if}
  <span class="dusk-amount__unit">DUSK</span>
</p>
