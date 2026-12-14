<script>
  import { CopyButton } from "@duskit/components";
  /** @type {{name:string, rawValue:string, variant?:"secondary" | "tertiary"}} */
  let { name, rawValue, variant = "tertiary" } = $props();
</script>

<CopyButton
  data-tooltip-id="main-tooltip"
  data-tooltip-text="Copy to clipboard"
  {name}
  {rawValue}
  {variant}
/>
