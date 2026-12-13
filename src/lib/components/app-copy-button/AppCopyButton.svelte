<svelte:options immutable={true} />

<script>
  import { CopyButton } from "@duskit/components";

  /** What it copies, as its label says: "Copy block hash". */
  export let name;

  /** @type {string} */
  export let rawValue;

  /** @type {"secondary" | "tertiary"} */
  export let variant = "tertiary";
</script>

<CopyButton
  data-tooltip-id="main-tooltip"
  data-tooltip-text="Copy to clipboard"
  {name}
  {rawValue}
  {variant}
/>
