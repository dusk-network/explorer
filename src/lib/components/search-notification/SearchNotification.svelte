<script>
  import { Button, Card } from "@duskit/components";
  import { mdiClose } from "@mdi/js";

  import { makeClassName } from "@duskit/string";
  import { shortId } from "#lib/dusk/string/index.js";
  import "./SearchNotification.css";

  /** @type {{data:SearchMiss,className?:string,onClose:()=>void,onSuggest:(query:string)=>void}} */
  let { data, className, onClose, onSuggest } = $props();
  const classes = $derived(makeClassName(["search-notification", className]));

  // A whole ID or address, short as every Dusk app shortens one: the search
  // field keeps it whole.
  const shownQuery = $derived(
    /^[0-9a-z]{24,}$/i.test(data.query) ? shortId(data.query) : data.query,
  );
</script>

<Card className={classes}>
  <div slot="header" class="miss-header">
    <span class="miss-title"
      >Nothing found for <span class="miss-query">{shownQuery}</span></span
    >
    <Button
      aria-label="Close"
      className="miss-close"
      on:click={onClose}
      icon={{ path: mdiClose, position: "after" }}
      variant="tertiary"
    />
  </div>
  <div aria-live="polite" class="miss-body">
    <!-- No empty line before a suggestion: it would take the body's gap. -->
    {#if data.res.message}
      <span class="miss-content">
        {data.res.message}
      </span>
    {/if}
    {#if data.suggestion}
      <Button
        className="miss-suggestion"
        on:click={() => data.suggestion && onSuggest(data.suggestion)}
        size="small"
        text="Search {data.suggestion}"
        variant="secondary"
      />
    {/if}
  </div>
</Card>
