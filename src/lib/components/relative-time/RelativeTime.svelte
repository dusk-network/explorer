<svelte:options immutable={true} />

<script>
  import { Rerender } from "@duskit/components";
  import { makeClassName } from "@duskit/string";
  import { getRelativeTimeString } from "#lib/dusk/string/index.js";

  /** @type {boolean} */
  export let autoRefresh = false;

  /** @type {string | undefined} */
  export let className = undefined;

  /** @type {Date} */
  export let date;

  $: classes = makeClassName(["dusk-relative-time", className]);
</script>

<!--
  The explorer's compact form, "18 s ago": Duskit's RelativeTime writes the
  long one, "18 seconds ago", which the lists' columns have no room for.
-->
<time {...$$restProps} class={classes} datetime={date.toISOString()}>
  {#if autoRefresh}
    <Rerender
      generateValue={() => getRelativeTimeString(date, "compact")}
      let:value
    >
      <slot relativeTime={value}>{value}</slot>
    </Rerender>
  {:else}
    {@const relativeTime = getRelativeTimeString(date, "compact")}
    <slot {relativeTime}>{relativeTime}</slot>
  {/if}
</time>
