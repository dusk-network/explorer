<script>
  import { Icon, Switch } from "@duskit/components";
  import { mdiInformationOutline, mdiChevronDown } from "@mdi/js";
  import { AppCopyButton, FullValue } from "#lib/components/index.js";

  /** @typedef {{
   * term: string, value?: string | number | bigint | Children,
   * help?: string, wide?: boolean, copy?: string, raw?: string,
   * payload?: () => string, toggle?: string
   * }} Field */
  /** @type {{rows: (Field | false | null | undefined)[], className?: string, technical?: boolean}} */
  let { rows, className = "detail-rows", technical = false } = $props();
  const id = $props.id();
  let expanded = $state(false);
</script>

{#snippet list()}
  <dl class={className}>
    {#each rows as row, i (`${i}-${row && row.term}`)}
      {#if row}
        {@const { term, help, copy, raw, value, payload, toggle } = row}
        {@const wide = !!(row.wide || copy || payload)}
        {@const helpId = `${id}-${i}`}
        <dt class="detail-term" class:wide>
          <div class="term-label">
            {#if help}
              <button
                aria-describedby={helpId}
                aria-label="About {term.toLowerCase()}"
                class="detail-help"
                data-tooltip-id="main-tooltip"
                data-tooltip-place="top"
                data-tooltip-text={help}
                type="button"
              >
                <Icon path={mdiInformationOutline} size="default" />
                <span hidden id={helpId}>{help}</span>
              </button>
            {/if}
            {#if payload}
              <span class="detail-switch"
                >{term}<Switch
                  aria-label="Show {toggle ?? term.toLowerCase()}"
                  bind:checked={expanded}
                /></span
              >
            {:else}{term}{/if}
          </div>
        </dt>
        <dd class="detail-value" class:wide>
          {#if payload}
            {#if expanded}<pre class="detail-payload">{payload()}</pre>{/if}
          {:else if typeof value === "function"}
            {@render value()}
          {:else if raw}
            <FullValue value={raw} />
          {:else}{value}{/if}
          {#if copy && raw}<AppCopyButton
              name={copy}
              rawValue={raw}
              variant="secondary"
            />{/if}
        </dd>
      {/if}
    {/each}
  </dl>
{/snippet}

{#if technical}
  <details class="detail-technical">
    <summary class="technical-summary"
      >Details<Icon
        className="technical-chevron"
        path={mdiChevronDown}
      /></summary
    >
    {@render list()}
  </details>
{:else}
  {@render list()}
{/if}
