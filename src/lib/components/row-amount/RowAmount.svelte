<script>
  import { formatDusk, formatDuskExact } from "#lib/dusk/currency/index.js";
  /** @type {{lux:NodeInteger, muted?:boolean, sign?:string, unit?:boolean, unsent?:boolean}} */
  let {
    lux,
    muted = false,
    sign = "",
    unit = false,
    unsent = false,
  } = $props();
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
