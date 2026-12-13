<svelte:options immutable={true} />

<script>
  import { formatDusk, formatDuskExact } from "#lib/dusk/currency/index.js";

  /** @type {NodeInteger} */
  export let lux;

  /** Whether nothing moved, or an amount a failure would have sent didn't. */
  export let muted = false;

  /** The way it went: "+", "−" or nothing. */
  export let sign = "";

  /** Whether it says "DUSK", where no column header does. */
  export let unit = false;

  /** Whether it is struck through: a failure would have sent it. */
  export let unsent = false;
</script>

<!-- An amount in a list's row, in full on hover. -->
<span
  class="row-amount"
  class:row-amount--muted={muted}
  class:row-amount--unsent={unsent}
  >{sign}<span title="{formatDuskExact(lux)} DUSK">{formatDusk(lux)}</span>{unit
    ? " "
    : ""}{#if unit}<span class="row-unit">DUSK</span>{/if}{#if unsent}<span
      class="sr-only">, nothing sent</span
    >{/if}</span
>
