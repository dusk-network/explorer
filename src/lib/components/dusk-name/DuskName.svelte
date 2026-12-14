<script>
  import { AppAnchor } from "#lib/components/index.js";
  import { Anchor } from "@duskit/components";

  import "./DuskName.css";
  /** @type {{name:{ name: string, url: string }, href?:string}} */
  let { name, href } = $props();
</script>

<span class="primary-name-group">
  {#if href}
    <AppAnchor className="primary-name chain-link" {href}>{name.name}</AppAnchor
    >
  {:else}
    <span class="primary-name">{name.name}</span>
  {/if}
  <Anchor
    aria-label="Open {name.name} on Dusk Domains"
    className="primary-name__site"
    data-tooltip-id="main-tooltip"
    data-tooltip-text="Open on Dusk Domains"
    href={name.url}>↗</Anchor
  >
</span>
