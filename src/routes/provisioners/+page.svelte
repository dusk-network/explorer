<script>
  import { onDestroy, onMount } from "svelte";

  import { Tooltip } from "@duskit/components";
  import { ProvisionersCard } from "#lib/components/index.js";
  import { duskAPI } from "#lib/services/index.js";
  import { appStore } from "#lib/stores/index.js";
  import { createPollingDataStore } from "@duskit/svelte-stores";

  const pollingDataStore = createPollingDataStore(
    duskAPI.getProvisioners,
    $appStore.provisionersFetchInterval,
  );

  onMount(() => pollingDataStore.start());
  onDestroy(pollingDataStore.stop);

  const { data, error, isLoading } = $derived($pollingDataStore);
  const { hasTouchSupport, isSmallScreen } = $derived($appStore);
</script>

<section>
  <ProvisionersCard
    retry={() => pollingDataStore.start()}
    provisioners={data}
    {error}
    loading={isLoading}
    {isSmallScreen}
  />
  <Tooltip
    defaultDelayShow={hasTouchSupport ? 0 : undefined}
    id="provisioners-tooltip"
  />
</section>

<style>
  :global {
    #provisioners-tooltip {
      word-break: break-all;
    }
  }
</style>
