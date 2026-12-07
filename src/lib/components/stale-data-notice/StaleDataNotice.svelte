<script>
  import { mdiAlertOutline } from "@mdi/js";
  import { Icon } from "@duskit/components";
  import { formatDateTime } from "#lib/dusk/date/index.js";
  import { marketDataStore } from "#lib/stores/index.js";

  $: tooltipText = `Stale Data \nLast Update: ${$marketDataStore.lastUpdate ? formatDateTime($marketDataStore.lastUpdate, { seconds: false }) : ""}`;
  $: isStaleData = $marketDataStore.lastUpdate && marketDataStore.isDataStale();
</script>

{#if isStaleData}
  <Icon
    className="stale-data-notice"
    path={mdiAlertOutline}
    size="default"
    data-tooltip-id="main-tooltip"
    data-tooltip-text={tooltipText}
    data-tooltip-place="top"
  />
{/if}
