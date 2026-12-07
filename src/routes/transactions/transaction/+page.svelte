<script>
  import { onMount } from "svelte";
  import { toStore } from "svelte/store";
  import { navigating, page } from "$app/state";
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

  const navigation = toStore(() =>
    navigating.from
      ? {
          complete: navigating.complete,
          from: navigating.from,
          to: navigating.to,
        }
      : null,
  );

  onMount(getTransaction);

  $: if (
    $navigation &&
    $navigation.from.route.id === $navigation.to?.route.id
  ) {
    $navigation.complete?.then(getTransaction);
  }
  /** @type {Transaction | string} */
  let data;

  $: ({ error, isLoading } = $dataStore);
  // Null until it's here, while the card says it loads.
  $: {
    data = /** @type {Transaction | string} */ ($dataStore.data);
  }
  $: ({ data: marketData } = $marketDataStore);
</script>

<section class="transaction">
  {#if typeof data === "string"}
    <Banner title="Not confirmed yet" variant="info">
      {data}
    </Banner>
  {:else}
    <TransactionDetails
      on:retry={getTransaction}
      {data}
      {error}
      loading={isLoading}
      market={marketData}
    />
  {/if}
</section>
