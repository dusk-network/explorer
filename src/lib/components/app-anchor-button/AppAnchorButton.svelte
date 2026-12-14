<script>
  import { AnchorButton } from "@duskit/components";
  import { addBasePath } from "#lib/navigation/index.js";
  /** @type {{href:string, [key:string]:unknown}} */
  let { href, ...rest } = $props();
</script>

<AnchorButton {...rest} href={addBasePath(href)} />
