<script>
  import { Anchor } from "@duskit/components";
  import { addBasePath } from "#lib/navigation/index.js";
  /** @type {{href:string, children:Children, [key:string]:unknown}} */
  let { href, children, ...rest } = $props();
</script>

<Anchor {...rest} href={addBasePath(href)}>
  {@render children()}
</Anchor>
