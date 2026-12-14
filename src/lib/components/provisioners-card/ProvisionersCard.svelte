<script>
  import { get } from "svelte/store";
  import { DataCard, Provisioners } from "#lib/components/index.js";
  import { untrack } from "svelte";
  import { Button, Switch, Textbox } from "@duskit/components";
  import { isDuskName, resolveDuskName } from "#lib/dusk-domains/index.js";
  import { compareValues } from "#lib/dusk/value/index.js";
  import { appStore } from "#lib/stores/index.js";

  import "./ProvisionersCard.css";

  /** @type {LoadState & {provisioners:HostProvisioner[]|null,isSmallScreen:boolean}} */
  let { provisioners, isSmallScreen, ...load } = $props();
  const ITEMS_TO_DISPLAY = get(appStore).chainInfoEntries;

  let itemsToDisplay = $state(ITEMS_TO_DISPLAY);

  let query = $state("");
  let showNoStake = $state(false);
  // Rank by stake before filtering. Those with only rewards stay unranked.
  const { ranked, unranked } = $derived.by(() => {
    /** @type {EnrichedProvisioner[]} */
    const ranked = [];
    /** @type {EnrichedProvisioner[]} */
    const unranked = [];
    for (const p of provisioners ?? []) {
      const [ownerType, ownerAddress] = Object.entries(p.owner ?? {})[0] ?? [
        "",
        "",
      ];
      const group =
        p.amount !== 0 || p.locked_amt !== 0 || p.eligibility !== 0
          ? ranked
          : unranked;
      group.push({
        ...p,
        ownerType,
        ownerAddress,
        rank: 0,
        hasSeparateOwner: !!ownerAddress && ownerAddress !== p.key,
      });
    }
    ranked
      .sort((a, b) => compareValues(b.amount ?? 0, a.amount ?? 0))
      .forEach((p, i) => {
        p.rank = i + 1;
      });
    unranked.sort((a, b) => compareValues(b.reward ?? 0, a.reward ?? 0));
    return { ranked, unranked };
  });

  /**
   * What each `.dusk` name searched for resolved to: the account, or why
   * there is none. One lookup per name typed in full; a failed one is
   * tried again.
   *
   * @type {Record<string, { account?: string, error?: string }>}
   */
  let lookups = $state({});

  const search = $derived(query.trim().toLowerCase());
  const name = $derived(isDuskName(search) ? search : null);
  $effect(() => {
    const key = name;
    if (!key) return;
    const known = untrack(() => lookups[key]);
    if (known && !known.error) return;
    lookups[key] = {};
    resolveDuskName(key).then(
      (account) => {
        lookups[key] = { account };
      },
      (failure) => {
        lookups[key] = { error: failure.message };
      },
    );
  });
  const result = $derived(name ? lookups[name] : null);
  const all = $derived(showNoStake ? [...ranked, ...unranked] : ranked);
  const found = $derived(
    !search
      ? all
      : all.filter(({ key, ownerAddress }) =>
          [key, ownerAddress].some((address) =>
            name
              ? address === result?.account
              : address.toLowerCase().includes(search),
          ),
        ),
  );

  const shown = $derived(found.slice(0, itemsToDisplay));
  const hasMore = $derived(itemsToDisplay < found.length);

  const loadMoreItems = () => {
    itemsToDisplay += ITEMS_TO_DISPLAY;
  };
</script>

<DataCard
  {...load}
  data={provisioners}
  emptyText="No provisioners yet."
  title="Provisioners"
>
  <div class="stake-filter-search">
    <Textbox
      aria-label="Search provisioners by staking or owner account, or .dusk name"
      bind:value={query}
      placeholder="Staking or owner account, or .dusk name"
      type="search"
    />
    {#if unranked.length}
      <span class="stake-filter-no-stake">
        <Switch
          aria-label="Show provisioners with no stake"
          bind:checked={showNoStake}
        />
        Show {unranked.length} with no stake
      </span>
    {/if}
  </div>
  {#if !shown.length}
    <p class="stake-filter-empty">
      {#if result?.error}
        {result.error}
      {:else if name && !result?.account}
        Looking up {name}…
      {:else if name}
        No provisioner for {name}
      {:else}
        No provisioner matches “{query.trim()}”
      {/if}
    </p>
  {:else}
    <Provisioners data={shown} mobile={isSmallScreen} />
  {/if}
  {#snippet footer()}
    {#if found.length}
      <span class="card-count">{shown.length} of {found.length}</span>
    {/if}
    {#if hasMore}
      <Button on:click={loadMoreItems} text="Show more" variant="secondary" />
    {/if}
  {/snippet}
</DataCard>
