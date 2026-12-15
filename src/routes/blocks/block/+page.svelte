<script>
  import { page } from "$app/state";
  import { BlockDetails, ActivityCard } from "#lib/components/index.js";
  import { duskAPI } from "#lib/services/index.js";

  import { createDataStore } from "@duskit/ui/svelte-stores";

  const dataStore = createDataStore(duskAPI.getBlock);
  const payloadStore = createDataStore(duskAPI.getBlockDetails);

  const getBlock = () => {
    const id = /** @type {string} */ (page.url.searchParams.get("id"));

    dataStore.getData(id);
    payloadStore.getData(id);
  };

  $effect(() => {
    getBlock();
  });
  const { data, error, isLoading } = $derived($dataStore);

  const { data: payloadData } = $derived($payloadStore);
</script>

<section class="block">
  <div class="block__details">
    <BlockDetails
      retry={getBlock}
      {data}
      {error}
      loading={isLoading}
      payload={payloadData}
    />
  </div>
  <div class="block__transactions">
    <ActivityCard
      retry={getBlock}
      txns={data?.transactions.data}
      {error}
      loading={isLoading}
      mode="block"
    />
  </div>
</section>

<style>
  .block {
    display: flex;
    flex-direction: column;
    row-gap: 1.875em;
  }

  @media (max-width: 768px) {
    .block {
      row-gap: 1.25em;
    }
  }
</style>
