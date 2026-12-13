<svelte:options immutable={true} />

<script>
  import { makeClassName } from "@duskit/string";
  import "./DetailList.css";

  /** @type {string | Undefined} */
  export let className = undefined;

  $: classes = makeClassName(["detail-list", className]);
</script>

<dl class={classes}>
  <slot />
</dl>
