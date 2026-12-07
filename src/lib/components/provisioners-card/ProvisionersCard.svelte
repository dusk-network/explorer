<svelte:options immutable={true} />

<script>
  import { get } from "svelte/store";
  import {
    DataCard,
    ProvisionersList,
    ProvisionersTable,
  } from "#lib/components/index.js";
  import { Button, Switch, Textbox } from "@duskit/components";
  import { isDuskName, resolveDuskName } from "#lib/dusk-domains/index.js";
  import { compareValues } from "#lib/dusk/value/index.js";
  import { appStore } from "#lib/stores/index.js";

  import "./ProvisionersCard.css";

  /** @type {HostProvisioner[] | null}*/
  export let provisioners;

  /** @type {Error | null}*/
  export let error;

  /** @type {Boolean} */
  export let loading;

  /** @type {boolean} */
  export let isSmallScreen;

  const ITEMS_TO_DISPLAY = get(appStore).chainInfoEntries;

  let itemsToDisplay = ITEMS_TO_DISPLAY;

  /** @type {string} */
  let query = "";

  /** Whether the list also shows those with no stake, only rewards left. */
  let showNoStake = false;

  /** @param {HostProvisioner} p */
  const hasActiveStake = (p) =>
    p.amount !== 0 || p.locked_amt !== 0 || p.eligibility !== 0;

  /**
   * A provisioner with its owner, ranked later.
   *
   * @param {HostProvisioner} p
   * @returns {EnrichedProvisioner}
   */
  const withOwner = (p) => {
    const [ownerType, ownerAddress] = Object.entries(p.owner ?? {})[0] ?? [
      "",
      "",
    ];

    return {
      ...p,
      hasSeparateOwner: Boolean(ownerAddress) && ownerAddress !== p.key,
      ownerAddress,
      ownerType,
      rank: 0,
    };
  };

  /**
   * Whether a provisioner's staking or owner address contains the query.
   *
   * @param {EnrichedProvisioner} p
   * @param {string} search
   */
  const matches = (p, search) =>
    p.key.toLowerCase().includes(search) ||
    p.ownerAddress.toLowerCase().includes(search);

  $: all = Array.isArray(provisioners) ? provisioners : [];

  /** @type {EnrichedProvisioner[]} */
  $: withStake = all
    .filter(hasActiveStake)
    .map(withOwner)
    .toSorted((a, b) => compareValues(b.amount ?? 0, a.amount ?? 0))
    .map((p, index) => ({ ...p, rank: index + 1 }));

  // After those with a stake and unranked, the most rewards first.
  /** @type {EnrichedProvisioner[]} */
  $: withNoStake = all
    .filter((p) => !hasActiveStake(p))
    .map(withOwner)
    .toSorted((a, b) => compareValues(b.reward ?? 0, a.reward ?? 0));

  /** @type {EnrichedProvisioner[]} */
  $: enrichedProvisioners = showNoStake
    ? [...withStake, ...withNoStake]
    : withStake;

  /**
   * What each `.dusk` name searched for resolved to: the account, or why
   * there is none. One lookup per name typed in full; a failed one is
   * tried again.
   *
   * @type {Record<string, { account?: string, error?: string }>}
   */
  let lookups = {};

  /** @param {string} name */
  function lookUp(name) {
    const known = lookups[name];

    if (known && !known.error) {
      return;
    }

    lookups = { ...lookups, [name]: {} };
    resolveDuskName(name).then(
      (account) => {
        lookups = { ...lookups, [name]: { account } };
      },
      (/** @type {Error} */ failure) => {
        lookups = { ...lookups, [name]: { error: failure.message } };
      },
    );
  }

  $: search = query.trim().toLowerCase();
  $: nameSearched = isDuskName(search) ? search : null;
  $: if (nameSearched) {
    lookUp(nameSearched);
  }
  $: searchedName = nameSearched
    ? { name: nameSearched, ...lookups[nameSearched] }
    : null;
  $: foundProvisioners = searchedName
    ? enrichedProvisioners.filter(
        (p) =>
          p.key === searchedName?.account ||
          p.ownerAddress === searchedName?.account,
      )
    : search
      ? enrichedProvisioners.filter((p) => matches(p, search))
      : enrichedProvisioners;
  $: displayedProvisioners = foundProvisioners.slice(0, itemsToDisplay);
  $: hasMore = itemsToDisplay < foundProvisioners.length;

  const loadMoreItems = () => {
    if (itemsToDisplay < foundProvisioners.length) {
      itemsToDisplay += ITEMS_TO_DISPLAY;
    }
  };
</script>

<DataCard
  on:retry
  data={provisioners}
  emptyText="No provisioners yet."
  {error}
  {loading}
  title="Provisioners"
>
  <div class="provisioners-card__search">
    <Textbox
      aria-label="Search provisioners by staking or owner account, or .dusk name"
      bind:value={query}
      placeholder="Staking or owner account, or .dusk name"
      type="search"
    />
    {#if withNoStake.length}
      <span class="provisioners-card__no-stake">
        <Switch
          aria-label="Show provisioners with no stake"
          bind:checked={showNoStake}
        />
        Show {withNoStake.length} with no stake
      </span>
    {/if}
  </div>
  {#if !displayedProvisioners.length}
    <p class="provisioners-card__empty">
      {#if searchedName?.error}
        {searchedName.error}
      {:else if searchedName && !searchedName.account}
        Looking up {searchedName.name}…
      {:else if searchedName}
        No provisioner for {searchedName.name}
      {:else}
        No provisioner matches “{query.trim()}”
      {/if}
    </p>
  {:else if isSmallScreen}
    <div class="data-card__list">
      {#each displayedProvisioners as provisioner (provisioner)}
        <ProvisionersList data={provisioner} />
      {/each}
    </div>
  {:else}
    <ProvisionersTable
      data={displayedProvisioners}
      className="data-card__table"
    />
  {/if}
  <svelte:fragment slot="footer">
    {#if foundProvisioners.length}
      <span class="data-card__count"
        >{displayedProvisioners.length} of {foundProvisioners.length}</span
      >
    {/if}
    {#if hasMore}
      <Button on:click={loadMoreItems} text="Show more" variant="secondary" />
    {/if}
  </svelte:fragment>
</DataCard>
