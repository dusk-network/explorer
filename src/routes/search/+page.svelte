<script>
  import { toStore } from "svelte/store";
  import { page } from "$app/state";

  const pageUrl = toStore(() => page.url);

  $: query = $pageUrl.searchParams.get("q")?.trim();
</script>

<!--
  A search that found nothing: its own address, so that a reload or a shared
  link searches again. The notice under the search box says why; this page
  stands under it.
-->
<p class="search-page">
  {query
    ? "Searching…"
    : "Try an account, block height or hash, transaction ID or .dusk name"}
</p>

<style>
  .search-page {
    margin: 0;
    color: var(--calm-muted);
  }
</style>
