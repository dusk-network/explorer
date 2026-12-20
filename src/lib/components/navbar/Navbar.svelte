<script>
  import {
    mdiAccountGroupOutline,
    mdiCubeOutline,
    mdiHomeOutline,
    mdiSwapHorizontal,
  } from "@mdi/js";

  import { afterNavigate } from "$app/navigation";
  import { resolve } from "$app/paths";
  import { page } from "$app/state";

  import {
    DUSK_WORDMARK_GLYPH,
    DUSK_WORDMARK_LETTERS,
    DUSK_WORDMARK_VIEW_BOX,
  } from "#lib/dusk/icons/index.js";
  import { AppAnchor, SearchNotification } from "#lib/components/index.js";
  import { SearchField } from "#lib/containers/index.js";
  import {
    isConnected,
    networkLabel,
    nodeAnswers,
  } from "#lib/network/index.js";
  import {
    currentPage,
    goto,
    searchPagePath,
    searchQueryOf,
  } from "#lib/navigation/index.js";
  import { appStore } from "#lib/stores/index.js";

  import { Icon } from "@duskit/ui";
  import "./Navbar.css";

  /**
   * The search that found nothing, whose notice shows until it is closed.
   *
   * @type {SearchMiss | null}
   */
  let notificationData = $state(null);

  /** @type {ReturnType<typeof SearchField>} */
  let searchField;

  /**
   * Whether a text field has the focus: on a phone the pages bar then
   * makes way for the keyboard.
   */
  let typing = $state(false);

  const navigation = [
    { icon: mdiHomeOutline, link: "/", title: "Home" },
    { icon: mdiCubeOutline, link: "/blocks", title: "Blocks" },
    { icon: mdiSwapHorizontal, link: "/transactions", title: "Transactions" },
    {
      icon: mdiAccountGroupOutline,
      link: "/provisioners",
      title: "Provisioners",
    },
  ];

  /**
   * Whether an element takes typed text.
   *
   * @param {EventTarget | null} target
   */
  const isField = (target) => {
    const element = /** @type {HTMLElement | null} */ (target);

    return Boolean(
      element?.isContentEditable ||
      element?.matches?.(
        "textarea, select, input:not([type=checkbox]):not([type=radio]):not([type=button]):not([type=submit])",
      ),
    );
  };

  /**
   * "/" puts the cursor in the search, unless something is typed in a
   * field: then it is the character typed.
   *
   * @param {KeyboardEvent} event
   */
  function handleKeydown(event) {
    if (
      event.key !== "/" ||
      event.altKey ||
      event.ctrlKey ||
      event.metaKey ||
      event.isComposing ||
      event.defaultPrevented ||
      isField(event.target)
    ) {
      return;
    }

    event.preventDefault();
    searchField?.focus();
  }

  // A search that found nothing replaces the page below until it is closed.
  /** @type {{onSearchMiss:(miss:boolean)=>void}} */
  let { onSearchMiss } = $props();
  $effect(() => onSearchMiss(!!notificationData));

  /**
   * The query of the search page a search that found nothing is opening,
   * until that navigation lands.
   *
   * @type {string | null}
   */
  let opening = null;

  /**
   * A search that found nothing: its notice, and the search page's address
   * in place of the page searched from, so that a reload or a shared link
   * searches again. From one search to the next, the page searched from
   * stays the one before.
   *
   * @param {SearchMiss} miss
   */
  function showMiss(miss) {
    const shown = searchQueryOf(page.url);

    notificationData = miss;

    if (shown !== miss.query) {
      opening = miss.query;
      // A later navigation cancels it, as closing the notice first does.
      goto(searchPagePath(miss.query), {
        replaceState: shown !== null,
        reset: false,
        state: {
          searchedInApp: shown === null || !!page.state?.searchedInApp,
        },
      }).catch(() => {});
    }
  }

  /**
   * Closes a search's notice: back to the page searched from, or to the
   * home page when the search page was the first one opened. Closed before
   * the search page's address comes, it stays on the page, in its place,
   * which cancels the search page's navigation.
   */
  function closeMiss() {
    if (searchQueryOf(page.url) !== null) {
      if (page.state?.searchedInApp) {
        history.back();
      } else {
        goto("/", { replaceState: true });
      }

      return;
    }

    notificationData = null;

    if (opening !== null) {
      opening = null;
      goto(page.url.href, {
        replaceState: true,
        reset: false,
        state: page.state,
      }).catch(() => {});
    }
  }

  afterNavigate(({ to }) => {
    const query = searchQueryOf(to?.url);

    opening = null;

    if (query === null) {
      notificationData = null;
      // A search still in flight was for the page left behind.
      searchField?.cancel();
    } else if (query && notificationData?.query !== query) {
      // The search page, reloaded or reached through the history.
      searchField?.search(query);
    }
  });

  const { nodeInfo } = $derived($appStore);
  const known = $derived(isConnected(nodeInfo));
  const connected = $derived(known && $nodeAnswers);

  const current = $derived(
    currentPage(
      page.url.pathname,
      navigation.map(({ link }) => link),
      resolve("/").replace(/\/$/, ""),
    ),
  );
</script>

<svelte:window
  onfocusin={(event) => (typing = isField(event.target))}
  onfocusout={() => {
    typing = false;
  }}
  onkeydown={handleKeydown}
/>

<nav class="dusk-navbar" class:dusk-navbar--typing={typing}>
  <!-- Override body's viewport preload so non-home routes don't fetch the map on sight. -->
  <AppAnchor
    aria-label="Dusk Explorer, home"
    className="nav-brand"
    data-sveltekit-preload-code="hover"
    href="/"
  >
    <!-- The Dusk wordmark, a thin line and the app's name, as the wallet's. -->
    <svg
      aria-hidden="true"
      class="nav-wordmark"
      viewBox={DUSK_WORDMARK_VIEW_BOX}
    >
      <path d={DUSK_WORDMARK_GLYPH} fill-rule="evenodd" />
      <path d={DUSK_WORDMARK_LETTERS} />
    </svg>
    <span aria-hidden="true" class="nav-divider"></span>
    <span class="nav-app-label">Explorer</span>
  </AppAnchor>

  <nav class="nav-pages" aria-label="Explorer pages">
    {#each navigation as { title, icon, link } (link)}
      <AppAnchor
        href={link}
        data-sveltekit-preload-code={link === "/" ? "hover" : undefined}
        aria-current={current === link ? "page" : undefined}
        className="nav-link"
      >
        <Icon aria-hidden="true" className="nav-icon" path={icon} /><span
          >{title}</span
        >
      </AppAnchor>
    {/each}
  </nav>
  <div class="nav-search">
    <SearchField bind:this={searchField} onInvalid={showMiss} />

    {#if notificationData}
      <SearchNotification
        data={notificationData}
        onClose={closeMiss}
        onSuggest={(query) => {
          notificationData = null;
          searchField.search(query);
        }}
        className="nav-notice"
      />
    {/if}
  </div>

  <!-- The network, and a dot that says whether its node answers. -->
  <span
    class="nav-network"
    data-tooltip-id={known && !connected ? "main-tooltip" : undefined}
    data-tooltip-text={known && !connected
      ? "The node isn't answering"
      : undefined}
  >
    <span
      aria-hidden="true"
      class="nav-network-dot"
      class:nav-network-dot--online={connected}
    ></span>
    {networkLabel(nodeInfo)}
    {#if known && !connected}
      <span class="sr-only">, not answering</span>
    {/if}
  </span>
</nav>
