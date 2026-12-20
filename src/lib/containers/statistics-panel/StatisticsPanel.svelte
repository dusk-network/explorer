<script>
  import {
    mdiAccountGroupOutline,
    mdiCubeOutline,
    mdiCurrencyUsd,
    mdiSwapVertical,
  } from "@mdi/js";
  import { onMount } from "svelte";

  import { formatDuskExact, luxToDusk } from "#lib/dusk/currency/index.js";
  import {
    createCompactFormatter,
    createValueFormatter,
  } from "#lib/dusk/value/index.js";
  import { formatDateTime } from "#lib/dusk/date/index.js";
  import { getRelativeTimeString } from "#lib/dusk/string/index.js";
  import { logo } from "@duskit/ui/icons";
  import { Icon } from "@duskit/ui";
  import { StaleDataNotice } from "#lib/components/index.js";
  import WorldMap from "#lib/components/world-map/WorldMap.svelte";
  import { isMainnet } from "#lib/network/index.js";
  import {
    appStore,
    chainHeadStore,
    chainStatsStore,
    marketDataStore,
  } from "#lib/stores/index.js";
  import nodeLocationStore from "#lib/stores/nodeLocationStore.js";

  import "./StatisticsPanel.css";

  const valueFormatter = createValueFormatter("en", 0, 3);
  const millionFormatter = createCompactFormatter("en");

  /**
   * @param { number | bigint } value
   */
  const formatter = (value) => {
    return value >= 1e6 ? millionFormatter(value) : valueFormatter(value);
  };

  /** No new block for this long, and the page says it waits for one. */
  const WAITING_AFTER = 30_000;

  /** The time, to the second, to tell how long ago the newest block came. */
  let now = $state(Date.now());

  onMount(() => {
    const clock = setInterval(() => {
      now = Date.now();
    }, 1000);
    return () => clearInterval(clock);
  });
  const { data: market } = $derived($marketDataStore);
  const { data: stats, error: statsError } = $derived($chainStatsStore);
  const { head: newest } = $derived($chainHeadStore);
  const { data: nodes } = $derived($nodeLocationStore);

  // The node locates the nodes it knows of, each by its public IP address,
  // to the city; the map groups them by city.
  const located = $derived(
    nodes?.reduce((sum, { count }) => sum + count, 0) ?? 0,
  );
  const locatedNodes = $derived(
    located === 1 ? "1 node" : located ? `${located} nodes` : "Nodes",
  );

  /**
   * Live while new blocks come, waiting once the newest one came over 30
   * seconds ago; nothing said while the last block can't be read, or
   * hasn't been yet. A block heard as it came came then; one read on
   * opening, or after a gap, came at its own time, no later than then: a
   * chain that stopped meanwhile isn't live.
   *
   * @type {"live" | "waiting" | "unknown"}
   */
  const chain = $derived(
    statsError || !newest
      ? "unknown"
      : now - newest.at < WAITING_AFTER
        ? "live"
        : "waiting",
  );

  /** @param {number | null | undefined} change */
  function priceMove(change) {
    if (typeof change !== "number" || !Number.isFinite(change)) return;
    const percent = Math.abs(change).toFixed(2);
    if (percent === "0.00") return { text: "Unchanged (24h)" };
    return {
      text: `${change < 0 ? "−" : "+"}${percent}% (24h)`,
      way: change < 0 ? "down" : "up",
    };
  }

  /** @typedef {{
   * title:string, data?:number|string|null, icon?:string, unit?:string,
   * dollars?:boolean, exact?:string, block?:boolean,
   * note?:{text:string,way?:string,more?:string}
   * }} Statistic */
  /** @param {string} title @param {bigint|number|undefined} lux */
  const stake = (title, lux) => ({
    title,
    icon: logo,
    unit: "DUSK",
    data: lux ? luxToDusk(Number(lux)) : undefined,
    exact: lux ? `${formatDuskExact(lux)} DUSK` : "--- DUSK",
  });

  // Mainnet adds price and market cap. Only the first four get cards.
  const mainnet = $derived(isMainnet($appStore.nodeInfo));
  const supply = $derived(market?.circulatingSupply);
  const counts = $derived(stats?.txCount);
  const cluster = $derived(nodes?.[0]);
  /** @type {Statistic[]} */
  const items = $derived([
    ...(mainnet
      ? [
          {
            title: "DUSK price",
            data: market?.currentPrice.usd,
            icon: mdiCurrencyUsd,
            dollars: true,
            note: priceMove(market?.priceChange24h),
          },
        ]
      : []),
    {
      ...stake("Staked", stats?.activeStake),
      note:
        stats?.activeStake && supply
          ? {
              text: `${((luxToDusk(Number(stats.activeStake)) / supply) * 100).toFixed(1)}% of circulating supply`,
            }
          : undefined,
    },
    {
      title: "Last block",
      data: stats?.lastBlock,
      block: true,
      icon: mdiCubeOutline,
    },
    {
      title: "Total transactions",
      data: counts?.total,
      icon: mdiSwapVertical,
      note: counts
        ? {
            text: `${valueFormatter(counts.public)} public`,
            more: `${valueFormatter(counts.shielded)} shielded`,
          }
        : undefined,
    },
    ...(mainnet
      ? [{ title: "Market cap", data: market?.marketCap.usd, dollars: true }]
      : []),
    {
      title: "Active provisioners",
      data: stats?.activeProvisioners,
      icon: mdiAccountGroupOutline,
    },
    stake("Pending stake", stats?.waitingStake),
    { title: "Pending provisioners", data: stats?.waitingProvisioners },
    { title: "Largest cluster", data: cluster?.count, unit: "nodes" },
    {
      title: "Largest cluster location",
      data: cluster ? `${cluster.city}, ${cluster.countryCode}` : null,
    },
  ]);
</script>

{#snippet valueOf(/** @type {Statistic} */ item)}
  {@const { data, unit, block, dollars } = item}
  {@const known = !!data || data === 0}
  <span class="stat-value">
    {#if known && data != null}
      {dollars ? "$" : ""}{typeof data === "string"
        ? data
        : block
          ? valueFormatter(data)
          : formatter(data)}
    {:else}<span class="stat-empty">—</span>{/if}
  </span>
  {#if unit && known}<span class="stat-unit">{unit}</span>{/if}
  {#if dollars}<StaleDataNotice />{/if}
{/snippet}

<!--
  The network's map first, and beside it the four numbers that matter most
  as cards, each under its label with a line that says more; the rest in one
  quiet card of smaller labels and values, under the four on wide screens.
-->
<div class="statistics-panel">
  <figure class="stats-face">
    <WorldMap nodes={nodes ?? []} />
    <figcaption class="stats-face-caption">
      {locatedNodes}, located roughly by IP
    </figcaption>
  </figure>
  <div class="stat-cards">
    {#each items.slice(0, 4) as item (item.title)}
      <div
        class="stat stat--primary"
        data-tooltip-id={item.exact ? "main-tooltip" : undefined}
        data-tooltip-place={item.exact ? "top" : undefined}
        data-tooltip-text={item.exact}
      >
        <span class="stat-title"
          ><Icon
            path={item.icon ?? ""}
            size="default"
          />{item.title}{#if item.block}
            <!-- Live while new blocks come, and says so when none has for a while. -->
            <span
              class="stats-live"
              class:stats-live--waiting={chain === "waiting"}
              role="status"
              >{#if chain !== "unknown"}{#key newest?.height}<span
                    aria-hidden="true"
                    class="stats-live-dot"
                  ></span>{/key}{#if chain === "live"}<span class="sr-only"
                    >Live</span
                  >{:else}Waiting for blocks{/if}{/if}</span
            >
          {/if}</span
        >
        <div class="stat-reading">
          {@render valueOf(item)}
        </div>
        {#if item.block}
          <!-- How long ago the last block was made, by its own time, never ahead of now; as the status, nothing while it can't be read. -->
          {#if chain !== "unknown" && newest}
            <time
              class="stat-note"
              data-tooltip-id="main-tooltip"
              data-tooltip-text={formatDateTime(newest.date)}
              datetime={newest.date.toISOString()}
              >{getRelativeTimeString(
                new Date(Math.min(newest.date.getTime(), now)),
              )}</time
            >
          {/if}
        {:else if item.note}
          <span
            class="stat-note"
            class:stat-note--down={item.note.way === "down"}
            class:stat-note--up={item.note.way === "up"}
          >
            <span class="stat-note-part">{item.note.text}</span>
            {#if item.note.more}
              <span class="stat-note-part"
                ><span aria-hidden="true" class="stat-note-dot">·</span>
                {item.note.more}</span
              >
            {/if}
          </span>
        {/if}
      </div>
    {/each}
  </div>
  <dl class="stats-secondary">
    {#each items.slice(4) as item (item.title)}
      <div
        class="stat stat--secondary"
        data-tooltip-id={item.exact ? "main-tooltip" : undefined}
        data-tooltip-place={item.exact ? "top" : undefined}
        data-tooltip-text={item.exact}
      >
        <dt class="stat-title">{item.title}</dt>
        <dd class="stat-reading">
          {@render valueOf(item)}
        </dd>
      </div>
    {/each}
  </dl>
</div>
