<script>
  import { ActivityCard } from "#lib/components/index.js";
  import { duskAPI, followTransactions } from "#lib/services/index.js";
  import activity from "#lib/stores/activity.js";
  const list = activity(followTransactions(duskAPI), "transactionsListEntries");
  const { data, error, isLoading } = $derived($list);
  const load = $derived({ retry: list.retry, error, loading: isLoading });
  // Only a request for more changes the length expected from the node.
  let asking = $state(false);
  function more() {
    asking = true;
    list.more();
  }
  $effect(() => {
    if (!isLoading) asking = false;
  });
  const complete = $derived(!asking && data && data.length < list.amount);
</script>

<section>
  <ActivityCard {...load} more={complete ? undefined : more} txns={data} />
</section>
