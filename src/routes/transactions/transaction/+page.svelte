<script>
  import { page } from "$app/state";
  import { TransactionDetails } from "#lib/components/index.js";
  import { Banner } from "@duskit/components";
  import { duskAPI } from "#lib/services/index.js";
  import { marketDataStore } from "#lib/stores/index.js";
  import { createDataStore } from "@duskit/svelte-stores";

  const dataStore = createDataStore(duskAPI.getTransaction);
  const getTransaction = async () => {
    const id = /** @type {string} */ (page.url.searchParams.get("id"));
    await dataStore.getData(id);
  };

  $effect(() => {
    getTransaction();
  });
  const { data, error, isLoading } = $derived($dataStore);

  const { data: marketData } = $derived($marketDataStore);
</script>

<section class="transaction">
  {#if typeof data === "string"}
    <Banner title="Not confirmed yet" variant="info">
      {data}
    </Banner>
  {:else}
    <TransactionDetails
      retry={getTransaction}
      {data}
      {error}
      loading={isLoading}
      market={marketData}
    />
  {/if}
</section>
