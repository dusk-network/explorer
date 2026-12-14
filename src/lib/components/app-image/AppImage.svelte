<svelte:options immutable={true} />

<script>
  import { addBasePath } from "#lib/navigation/index.js";

  /** @type {string} */
  export let alt;

  /** @type {string} */
  export let src;
</script>

<img {...$$restProps} {alt} src={addBasePath(src)} />
