<script>
  import { onMount } from "svelte";
  import PageHead from "./PageHead.svelte";

  import { NotificationProvider, ToastContainer, Tooltip } from "@duskit/ui";
  import { Footer, Navbar, TestnetStrip } from "#lib/components/index.js";
  import { appStore } from "#lib/stores/index.js";
  import { nodeAnswers } from "#lib/network/index.js";
  import { duskAPI } from "#lib/services/index.js";
  import "../style/main.css";

  /** How often the node is asked if it's there while the tab shows, in ms. */
  const NODE_CHECK_INTERVAL = 60_000;

  const askNode = () =>
    duskAPI.getNodeInfo().then(
      (nodeInfo) => {
        nodeAnswers.set(true);

        // Only what changed: all that's drawn from the store draws again.
        if (JSON.stringify(nodeInfo) !== JSON.stringify($appStore.nodeInfo)) {
          appStore.setNodeInfo(nodeInfo);
        }
      },
      () => {
        nodeAnswers.set(false);
      },
    );

  const askNodeIfShown = () => {
    if (!document.hidden) {
      askNode();
    }
  };

  // Prerender the head. The live explorer needs the browser's hostname
  // and query string to choose its node and look up a detail page.
  let mounted = $state(false);
  onMount(() => {
    mounted = true;
    // A link from the old address arrives marked, so that a browser's
    // remembered redirect from before the move can't send it round in a
    // circle. Here, the mark has done its job.
    const url = new URL(window.location.href);

    if (url.searchParams.has("moved")) {
      url.searchParams.delete("moved");
      window.history.replaceState(window.history.state, "", url);
    }

    askNode();

    const timer = setInterval(askNodeIfShown, NODE_CHECK_INTERVAL);

    document.addEventListener("visibilitychange", askNodeIfShown);

    return () => {
      clearInterval(timer);
      document.removeEventListener("visibilitychange", askNodeIfShown);
    };
  });

  /** @type {{children?:Children}} */
  let { children } = $props();
  $effect(() => {
    document.documentElement.classList.toggle("dark", $appStore.darkMode);
  });
  /**
   * Whether the last search found nothing: its notice stands in for the
   * page, so the previous result can't pass for its answer.
   */
  let hasSearchMissed = $state(false);
</script>

<PageHead />

{#if mounted}
  <header>
    <TestnetStrip />
    <Navbar
      onSearchMiss={(miss) => {
        hasSearchMissed = miss;
      }}
    />
  </header>
  <main hidden={hasSearchMissed} id="explorer">
    {@render children?.()}
  </main>
  <footer>
    <Footer />
  </footer>

  <Tooltip
    defaultDelayShow={$appStore.hasTouchSupport ? 0 : undefined}
    id="main-tooltip"
  />
  <!-- Where a copy that failed says so. -->
  <NotificationProvider>
    <ToastContainer placement="bottom-right" tooltipId="main-tooltip" />
  </NotificationProvider>
{/if}
