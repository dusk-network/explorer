<script>
  import { Button } from "@duskit/components";
  import { get } from "svelte/store";
  import { appStore } from "#lib/stores/index.js";
  import { accountsOf } from "#lib/chain-info/index.js";
  import { getPrimaryNames } from "#lib/dusk-domains/index.js";
  import { DataCard, Blocks, Transactions } from "#lib/components/index.js";

  /** @type {LoadState & {
   * blocks?: Block[] | null, txns?: Transaction[] | null,
   * account?: string, more?: () => void,
   * mode?: "page" | "home" | "account" | "block"
   * }} */
  let { blocks, txns, account, more, mode = "page", ...load } = $props();

  const step = get(appStore).chainInfoEntries;
  /** @type {PrimaryNames} */
  let names = $state.raw(new Map());
  const mobile = $derived($appStore.isSmallScreen);
  const home = $derived(mode === "home");
  const paged = $derived(mode === "page" || mode === "account");
  const data = $derived(blocks ?? txns);
  const title = $derived(blocks !== undefined ? "Blocks" : "Transactions");
  const path = $derived(title.toLowerCase());
  const total = $derived(data?.length ?? 0);
  let limit = $state(step);
  let requested = $state(-1);
  const count = $derived(paged ? Math.min(limit, total) : total);
  const shown = $derived(txns?.slice(0, count));
  const waiting = $derived(!!more && !load.error && total <= requested);

  $effect(() => {
    // Merge late batches without losing names learned since the request.
    if (!shown) return;
    let active = true;
    getPrimaryNames(accountsOf(shown))
      .then((found) => {
        if (active && found.size) names = new Map([...names, ...found]);
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  });

  // Starting over (including retry or another account) resets paging.
  $effect(() => {
    if (!data) {
      requested = -1;
      limit = step;
    }
  });

  function showMore() {
    if (waiting) return;
    limit += step;
    if (more && limit > total) {
      requested = total;
      more();
    }
  }
</script>

{#snippet footer()}
  {#if !more}<span class="card-count">{count} of {total}</span>{/if}
  {#if count < total || more}
    <Button
      disabled={waiting}
      on:click={showMore}
      text={waiting ? "Loading…" : "Show more"}
      variant="secondary"
    />
  {/if}
{/snippet}

<DataCard
  {...load}
  {data}
  {title}
  emptyText={title === "Blocks"
    ? undefined
    : mode === "block"
      ? "No transactions"
      : "No transactions yet."}
  variant={mode === "page" ? "page" : "section"}
  className={home ? `tables-layout tables-layout--${path}` : undefined}
  headerLink={home ? { href: `/${path}`, label: `All ${path}` } : undefined}
  footer={paged ? footer : undefined}
>
  {#if blocks}
    <Blocks data={blocks.slice(0, count)} brief={home} {mobile} />
  {:else if shown}
    <Transactions data={shown} brief={home} {mobile} {account} {names} />
  {/if}
</DataCard>
