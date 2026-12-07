<svelte:options immutable={true} />

<script>
  import { mdiCubeOutline } from "@mdi/js";

  import {
    AppAnchor,
    RelativeTime,
    TransactionParty,
  } from "#lib/components/index.js";
  import { Icon } from "@duskit/components";
  import { createValueFormatter } from "#lib/dusk/value/index.js";
  import {
    formatDusk,
    formatDuskExact,
    formatFee,
  } from "#lib/dusk/currency/index.js";
  import { formatDateTime } from "#lib/dusk/date/index.js";
  import "./BlocksList.css";

  /** @type {Block} */
  export let data;

  /**
   * Whether the row is the home page's short one. On the blocks page a row
   * also says the fees the block took, if any.
   */
  export let brief = false;

  const formatter = createValueFormatter("en");

  $: count = data.transactions.data.length;
</script>

<!--
  A block as a row of the web wallet's History on a phone: its height, when
  and by whom, its reward and how many transactions it holds. The height is
  the link to the block, and the whole row opens it; the generator opens its
  account.
-->
<div class="block-row">
  <span aria-hidden="true" class="row-icon"><Icon path={mdiCubeOutline} /></span
  >
  <div class="block-row__main">
    <AppAnchor
      aria-label="Block {formatter(data.header.height)}"
      className="block-row__link chain-link"
      href={`/blocks/block?id=${data.header.hash}`}
      >{formatter(data.header.height)}</AppAnchor
    >
    <span class="row-line">
      <RelativeTime
        autoRefresh
        className="block-row__time"
        data-tooltip-id="main-tooltip"
        data-tooltip-text={formatDateTime(data.header.date)}
        date={data.header.date}
      />
      {#if data.header.generator}<span aria-hidden="true">·</span>
        by
        <TransactionParty
          narrow
          party={{ address: data.header.generator, kind: "account" }}
        />{/if}
    </span>
  </div>
  <div class="block-row__end">
    <span class="row-amount"
      ><span title="{formatDuskExact(data.header.reward)} DUSK"
        >{formatDusk(data.header.reward)}</span
      >
      <span class="row-unit">DUSK</span></span
    >
    <span class="row-line"
      >{formatter(count)}
      {count === 1 ? "transaction" : "transactions"}</span
    >
    {#if !brief && data.header.feespaid > 0}
      <span class="row-line">+ {formatFee(data.header.feespaid)} DUSK fees</span
      >
    {/if}
  </div>
</div>
