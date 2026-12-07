<script>
  import { BlocksCard } from "#lib/components/index.js";
  import { duskAPI, followBlocks } from "#lib/services/index.js";
  import { appStore, chainHeadStore } from "#lib/stores/index.js";
  import { createFollowingDataStore } from "#lib/dusk/svelte-stores/index.js";
  import { onDestroy, onMount } from "svelte";

  // Read again at each new block.
  const pollingDataStore = createFollowingDataStore(
    followBlocks(duskAPI),
    chainHeadStore,
  );

  onMount(() => pollingDataStore.start($appStore.blocksListEntries));
  onDestroy(pollingDataStore.stop);

  $: ({ data, error, isLoading } = $pollingDataStore);
  $: ({ blocksListEntries, isSmallScreen } = $appStore);
</script>

<section>
  <BlocksCard
    on:retry={() => pollingDataStore.start(blocksListEntries)}
    blocks={data}
    {error}
    loading={isLoading}
    {isSmallScreen}
  />
</section>
