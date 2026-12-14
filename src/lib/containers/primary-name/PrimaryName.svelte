<script>
  import { DuskName } from "#lib/components/index.js";
  import { getPrimaryName } from "#lib/dusk-domains/index.js";
  /** @type {{address:string}} */
  let { address } = $props();

  // The name is optional: nothing shows while it loads, if there is none
  // or if the lookup fails.
  const primaryName = $derived(getPrimaryName(address).catch(() => null));
</script>

{#await primaryName then name}
  {#if name}
    <DuskName href="/accounts/?key={address}" {name} />
  {/if}
{/await}
