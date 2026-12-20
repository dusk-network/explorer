<script>
  import { ActivityCard } from "#lib/components/index.js";
  import StatisticsPanel from "#lib/containers/statistics-panel/StatisticsPanel.svelte";
  import { duskAPI, followChainInfo } from "#lib/services/index.js";
  import activity from "#lib/stores/activity.js";
  const list = activity(followChainInfo(duskAPI), "chainInfoEntries");
  const { data, error, isLoading } = $derived($list);
  const load = $derived({ retry: list.retry, error, loading: isLoading });
</script>

<section class="landing">
  <h1 class="sr-only">Dusk Explorer</h1>
  <article class="chain-info">
    <StatisticsPanel />
  </article>

  <div class="tables">
    <ActivityCard {...load} mode="home" blocks={data?.blocks ?? null} />

    <ActivityCard {...load} mode="home" txns={data?.transactions} />
  </div>
</section>

<style>
  :global {
    .landing {
      display: flex;
      flex-direction: column;
      gap: 2.5rem;
    }

    .tables {
      display: grid;
      grid-template-columns: repeat(2, minmax(0, 1fr));
      gap: 2.5rem;
    }

    .tables-layout {
      min-width: 0;
    }

    @media (max-width: 74.99rem) {
      .tables {
        grid-template-columns: minmax(0, 1fr);
      }
    }

    /* Phones and tablets, with the lists' rows: the latest transactions first. */
    @media (max-width: 64rem) {
      .landing {
        gap: 2rem;
      }

      .tables-layout--transactions {
        order: -1;
      }
    }
  }
</style>
