<script>
  import { onMount } from "svelte";
  import { toStore } from "svelte/store";
  import { navigating, page } from "$app/state";
  import { TransactionDetails } from "$lib/components/";
  import { Banner } from "$lib/dusk/components/";
  import { duskAPI } from "$lib/services";
  import { marketDataStore } from "$lib/stores";
  import { createDataStore } from "$lib/dusk/svelte-stores";

  const dataStore = createDataStore(duskAPI.getTransaction);
  const getTransaction = async () => {
    const id = page.url.searchParams.get("id");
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
  $: ({ data, error, isLoading } = $dataStore);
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
