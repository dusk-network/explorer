<script>
  import { toStore } from "svelte/store";
  import { decodeBase58 } from "@dusk-network/networks/account";

  import { page } from "$app/state";
  import { AccountOverview, TransactionsCard } from "#lib/components/index.js";
  import { getStakedDusk } from "#lib/contracts/index.js";
  import { duskAPI } from "#lib/services/index.js";
  import { appStore } from "#lib/stores/index.js";
  import { createDataStore } from "@duskit/svelte-stores";

  /**
   * The account's history, read a page at a time, and the transactions
   * read of it so far.
   *
   * @typedef {{
   *   done: boolean,
   *   pager: ReturnType<typeof duskAPI.accountHistory>,
   *   transactions: Transaction[],
   * }} Reading
   */

  /** @type {Reading | null} */
  let reading = null;

  const dataStore = createDataStore(
    /** @param {Reading} of */
    async (of) => {
      const next = await of.pager.next($appStore.transactionsListEntries);

      of.transactions = [...of.transactions, ...next.transactions];
      of.done = next.done;

      return of.transactions;
    },
  );

  const getTransactions = () => {
    if (key) {
      reading = {
        done: false,
        pager: duskAPI.accountHistory(key),
        transactions: [],
      };
      dataStore.reset();
      dataStore.getData(reading);
    }
  };

  const moreTransactions = () => {
    if (reading && !reading.done) {
      dataStore.getData(reading);
    }
  };

  /**
   * The account reads in flight answer only for the account last asked
   * for: going A → B → A, the first A's late answer is dropped.
   */
  let generation = 0;

  let errorFetchingAccountStatus = false;
  /** @type {AccountStatus|null} */
  let accountStatus = null;

  /**
   * @param {string} accountKey
   * @param {number} asked The generation that asks
   */
  function fetchAccountStatus(accountKey, asked) {
    accountStatus = null;
    duskAPI.getAccountStatus(accountKey).then(
      (status) => {
        if (asked === generation) {
          accountStatus = status;
          errorFetchingAccountStatus = false;
        }
      },
      () => {
        if (asked === generation) {
          errorFetchingAccountStatus = true;
        }
      },
    );
  }

  let errorFetchingStake = false;
  /** @type {AccountStake | null | undefined} */
  let stake = undefined;

  /**
   * One read of the stake contract per account shown.
   *
   * @param {string} accountKey
   * @param {number} asked The generation that asks
   */
  function fetchStake(accountKey, asked) {
    stake = undefined;
    errorFetchingStake = false;
    duskAPI.getStake(accountKey).then(
      (result) => {
        if (asked === generation) {
          stake = result;
        }
      },
      () => {
        if (asked === generation) {
          errorFetchingStake = true;
        }
      },
    );
  }

  /** @type {bigint | null} */
  let stakedDusk = null;

  /** @type {string | null} */
  let lastStakedDuskAsk = null;

  /**
   * The account's stDUSK from Sozu, in one Multicall for Dusk query, once
   * the node has said which network it is on. A failed read shows nothing.
   *
   * @param {string} accountKey
   * @param {number | null} chain The node's network
   * @param {number} asked The generation that asks
   */
  function fetchStakedDusk(accountKey, chain, asked) {
    stakedDusk = null;
    getStakedDusk(accountKey, chain).then(
      (result) => {
        if (asked === generation) {
          stakedDusk = result;
        }
      },
      () => {},
    );
  }

  /** @type {{ date: Date, height: number } | null} */
  let tip = null;

  let isTipAsked = false;

  // A stake's dates count from the last block: one more query, once, and
  // only for a provisioner.
  function askForTip() {
    if (isTipAsked) {
      return;
    }

    isTipAsked = true;
    duskAPI.getChainTip().then(
      (last) => {
        tip = last;
      },
      () => {
        isTipAsked = false;
      },
    );
  }

  $: if (stake && (stake.active || stake.inactive)) {
    askForTip();
  }

  /** @type {string | null} */
  let lastRequestedKey = null;

  const pageUrl = toStore(() => page.url);

  $: key = $pageUrl.searchParams.get("key");
  $: searchedName = $pageUrl.searchParams.get("name");
  // A public account's address: 96 bytes. Anything else, the node can't answer.
  $: isAccount = !!key && decodeBase58(key)?.length === 96;
  $: if (key && isAccount && key !== lastRequestedKey) {
    lastRequestedKey = key;
    generation += 1;
    getTransactions();
    fetchAccountStatus(key, generation);
    fetchStake(key, generation);
  }
  $: chainId = $appStore.nodeInfo.chain_id;
  $: if (
    key &&
    isAccount &&
    chainId !== undefined &&
    `${key}:${chainId}` !== lastStakedDuskAsk
  ) {
    lastStakedDuskAsk = `${key}:${chainId}`;
    fetchStakedDusk(key, chainId, generation);
  }
  $: ({ data, error, isLoading } = $dataStore);
  $: ({ isSmallScreen } = $appStore);
  $: done = data !== null && !!reading?.done;
</script>

{#if isAccount && key}
  <section>
    <article>
      <AccountOverview
        {errorFetchingAccountStatus}
        {errorFetchingStake}
        accountBalance={accountStatus?.balance}
        accountAddress={key}
        {searchedName}
        {stake}
        {stakedDusk}
        {tip}
      />
    </article>

    <TransactionsCard
      on:retry={getTransactions}
      account={key}
      more={done ? undefined : moreTransactions}
      txns={data}
      {error}
      loading={isLoading}
      {isSmallScreen}
      variant="section"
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
    color: var(--calm-muted);
  }
</style>
