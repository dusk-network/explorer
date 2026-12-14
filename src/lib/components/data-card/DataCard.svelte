<script>
  import { mdiAlertCircleOutline, mdiChevronRight } from "@mdi/js";

  import { AppAnchor } from "#lib/components/index.js";
  import { Button, Icon, Throbber } from "@duskit/components";
  import { makeClassName } from "@duskit/string";

  import "./DataCard.css";

  /** @type {LoadState & {
   * data: unknown, title: string, headerLink?: {href:string,label:string},
   * className?: string, emptyText?:string, variant?:"page"|"section"|"detail",
   * children: Children, footer?:Children
   * }} */
  let {
    data,
    title,
    error,
    loading,
    retry,
    headerLink,
    className,
    emptyText = "Nothing to show.",
    variant = "page",
    children,
    footer,
  } = $props();

  const classes = $derived(
    makeClassName(["data-card", `data-card--${variant}`, className]),
  );
  const hasEmptyData = $derived(Array.isArray(data) && data.length === 0);
  // What its first load waits for, as its title names it.
  const loadingWords = $derived(
    `Loading ${variant === "detail" ? "the " : ""}${title.toLowerCase()}…`,
  );
</script>

<!--
  On the page itself, with no box around it: not a Duskit Card, whose surface,
  padding and rounding it would all take back.
-->
<div class={classes}>
  <header class="card-header">
    <!--
      A page's title as written. A section's head, or the line above a
      detail page's summary, in the ledger's type between brackets that are
      drawn, not read.
    -->
    <svelte:element
      this={variant === "section" ? "h2" : "h1"}
      class="card-title"
      >{#if variant === "page"}{title}{:else}<span
          aria-hidden="true"
          class="ledger-bracket">[</span
        >{title}<span aria-hidden="true" class="ledger-bracket">]</span
        >{/if}</svelte:element
    >
    {#if headerLink}
      <AppAnchor className="card-link chain-link" href={headerLink.href}
        >{headerLink.label}<Icon
          aria-hidden="true"
          path={mdiChevronRight}
          size="small"
        /></AppAnchor
      >
    {/if}
  </header>
  {#if loading && !data}
    <!-- What it waits for, with the throbber, from the first moment. -->
    <p class="card-loading">
      <Throbber aria-hidden="true" size={40} />
      <span>{loadingWords}</span>
    </p>
  {:else if error || hasEmptyData}
    <!-- A load that failed, and how to try again; or that there is nothing yet. -->
    <div class="alert" class:alert--error={!!error}>
      {#if error}
        <p class="alert__title">
          <Icon path={mdiAlertCircleOutline} />Couldn't load
        </p>
        {#if error.message}
          <p class="alert__error-message">{error.message}</p>
        {/if}
        <Button
          on:click={() => retry?.()}
          size="small"
          text="Try again"
          variant="secondary"
        />
      {:else}
        <p class="alert__title">{emptyText}</p>
      {/if}
    </div>
  {:else if data}
    <div class="card-content">
      {@render children()}
    </div>
    {#if footer}
      <footer class="card-footer">
        {@render footer()}
      </footer>
    {/if}
  {/if}
</div>
