<script>
  import { ActivityCard } from "#lib/components/index.js";
  import { duskAPI, followBlocks } from "#lib/services/index.js";
  import activity from "#lib/stores/activity.js";
  const list = activity(followBlocks(duskAPI), "blocksListEntries");
  const { data, error, isLoading } = $derived($list);
  const load = $derived({ retry: list.retry, error, loading: isLoading });
</script>

<section>
  <ActivityCard {...load} blocks={data} />
</section>
