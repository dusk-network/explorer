<svelte:options immutable={true} />

<script>
  import { Rerender } from "@duskit/components";
  import { formatDateTime } from "#lib/dusk/date/index.js";
  import { getRelativeTimeString } from "#lib/dusk/string/index.js";

  /** @type {Date} */
  export let date;
</script>

<!--
  The explorer's compact form, "18 s ago", kept current, with the full time
  on hover: Duskit's RelativeTime writes the long one, "18 seconds ago",
  which the lists' columns have no room for.
-->
<time
  class="dusk-relative-time"
  data-tooltip-id="main-tooltip"
  data-tooltip-text={formatDateTime(date)}
  datetime={date.toISOString()}
>
  <Rerender generateValue={() => getRelativeTimeString(date)} />
</time>
