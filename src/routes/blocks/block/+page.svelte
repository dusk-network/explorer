<script>
  import { onMount } from "svelte";
  import { toStore } from "svelte/store";
  import { navigating, page } from "$app/state";
  import {
    BlockDetails,
    LatestTransactionsCard,
  } from "#lib/components/index.js";
  import { duskAPI } from "#lib/services/index.js";
  import { appStore } from "#lib/stores/index.js";
  import { createDataStore } from "@duskit/svelte-stores";

  const dataStore = createDataStore(duskAPI.getBlock);
  const payloadStore = createDataStore(duskAPI.getBlockDetails);

  const getBlock = () => {
    const id = /** @type {string} */ (page.url.searchParams.get("id"));

    dataStore.getData(id);
    payloadStore.getData(id);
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

  onMount(getBlock);

  $: if (
    $navigation &&
    $navigation.from.route.id === $navigation.to?.route.id
  ) {
    $navigation.complete?.then(getBlock);
  }

  /** @type {Block} */
  let data;

  $: ({ isSmallScreen } = $appStore);
  $: ({ error, isLoading } = $dataStore);
  // Null until it's here, while the card says it loads.
  $: {
    data = /** @type {Block} */ ($dataStore.data);
  }
  $: ({ data: payloadData } = $payloadStore);
</script>

<section class="block">
  <div class="block__details">
    <BlockDetails
      on:retry={getBlock}
      {data}
      {error}
      loading={isLoading}
      payload={payloadData}
    />
  </div>
  <div class="block__transactions">
    <LatestTransactionsCard
      on:retry={getBlock}
      txns={data?.transactions.data}
      {error}
      loading={isLoading}
      isOnHomeScreen={false}
      {isSmallScreen}
      displayTooltips={true}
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
