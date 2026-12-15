<script>
  import { Button, Card } from "@duskit/ui";
  import { mdiClose } from "@mdi/js";

  import { shortId } from "#lib/dusk/string/index.js";
  import "./SearchNotification.css";

  /** @type {{data:SearchMiss,className?:string,onClose:()=>void,onSuggest:(query:string)=>void}} */
  let { data, className, onClose, onSuggest } = $props();

  // A whole ID or address, short as every Dusk app shortens one: the search
  // field keeps it whole.
  const shownQuery = $derived(
    /^[0-9a-z]{24,}$/i.test(data.query) ? shortId(data.query) : data.query,
  );
</script>

<Card className={["search-notification", className]}>
  {#snippet header()}
    <div class="miss-header">
      <span class="miss-title"
        >Nothing found for <span class="miss-query">{shownQuery}</span></span
      >
      <Button
        aria-label="Close"
        className="miss-close"
        onclick={onClose}
        icon={{ path: mdiClose, position: "after" }}
        variant="tertiary"
      />
    </div>
  {/snippet}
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
        onclick={() => data.suggestion && onSuggest(data.suggestion)}
        size="small"
        text="Search {data.suggestion}"
        variant="secondary"
      />
    {/if}
  </div>
</Card>
