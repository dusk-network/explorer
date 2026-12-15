<script>
  import { untrack } from "svelte";
  import { decodeBase58 } from "@dusk-network/app-core/account";

  import { page } from "$app/state";
  import { AccountOverview, ActivityCard } from "#lib/components/index.js";
  import { getStakedDusk } from "#lib/contracts/index.js";
  import { duskAPI } from "#lib/services/index.js";
  import { appStore } from "#lib/stores/index.js";
  import { createDataStore } from "@duskit/ui/svelte-stores";

  const key = $derived(page.url.searchParams.get("key"));
  const searchedName = $derived(page.url.searchParams.get("name"));
  const isAccount = $derived(!!key && decodeBase58(key)?.length === 96);
  const chainId = $derived($appStore.nodeInfo.chain_id);
  const account = createDataStore(duskAPI.getAccountStatus);
  const stake = createDataStore(duskAPI.getStake);
  const tip = createDataStore(duskAPI.getChainTip);
  const sozu = createDataStore(getStakedDusk);

  // Retry starts over. A new pager owns its accumulated pages, so a late
  // answer from an earlier visit can never append to the current account.
  /** @typedef {ReturnType<typeof duskAPI.accountHistory>} Pager */
  /** @type {Pager} */
  let pager;
  const history = createDataStore(
    /** @param {Pager} source @param {Transaction[]} previous */
    async (source, previous) => {
      const { transactions, done } = await source.next(
        $appStore.transactionsListEntries,
      );
      return { done, transactions: previous.concat(transactions) };
    },
  );
  function getTransactions() {
    if (!key) return;
    pager = duskAPI.accountHistory(key);
    history.reset();
    history.getData(pager, []);
  }
  function moreTransactions() {
    if ($history.data && !$history.data.done)
      history.getData(pager, $history.data.transactions);
  }

  // reset invalidates outstanding requests even when returning to the same key.
  $effect(() => {
    if (!key || !isAccount) return;
    untrack(getTransactions);
    account.getData(key);
    stake.getData(key);
    return () => {
      account.reset();
      stake.reset();
      history.reset();
    };
  });

  // Only provisioners need the chain tip for their eligibility date.
  $effect(() => {
    if ($stake.data?.active || $stake.data?.inactive)
      untrack(() => {
        if (!$tip.data && !$tip.isLoading) tip.getData();
      });
  });

  // Sozu needs the network as well as the account. Failure hides the extra balance.
  $effect(() => {
    if (!key || !isAccount || chainId === undefined) return;
    sozu.getData(key, chainId);
    return sozu.reset;
  });
</script>

{#if isAccount && key}
  <section>
    <article>
      <AccountOverview
        errorFetchingAccountStatus={!!$account.error}
        errorFetchingStake={!!$stake.error}
        accountBalance={$account.data?.balance}
        accountAddress={key}
        {searchedName}
        stake={$stake.isLoading ? undefined : $stake.data}
        stakedDusk={$sozu.data}
        tip={$tip.data}
      />
    </article>

    <ActivityCard
      retry={getTransactions}
      account={key}
      more={$history.data?.done ? undefined : moreTransactions}
      txns={$history.data?.transactions}
      error={$history.error}
      loading={$history.isLoading}
      mode="account"
    />
  </section>
{:else if key}
  <p class="account-missing">Not a valid account</p>
{:else}
  <p class="account-missing">No account given.</p>
{/if}

<style>
  .account-missing {
    margin: 0;
    color: var(--layout-muted-text-color);
  }
</style>
