<svelte:options immutable={true} />

<script>
  import { mdiCubeOutline } from "@mdi/js";

  import {
    AppAnchor,
    RelativeTime,
    RowAmount,
    TransactionParty,
  } from "#lib/components/index.js";
  import { Icon } from "@duskit/components";
  import { createValueFormatter } from "#lib/dusk/value/index.js";
  import { formatFee } from "#lib/dusk/currency/index.js";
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
  <div class="row-lines">
    <AppAnchor
      aria-label="Block {formatter(data.header.height)}"
      className="block-row__link row-height chain-link"
      href={`/blocks/block?id=${data.header.hash}`}
      >{formatter(data.header.height)}</AppAnchor
    >
    <span class="row-line">
      <RelativeTime date={data.header.date} />
      {#if data.header.generator}<span aria-hidden="true">·</span>
        by
        <TransactionParty
          narrow
          party={{ address: data.header.generator, kind: "account" }}
        />{/if}
    </span>
  </div>
  <div class="block-row__end row-lines">
    <RowAmount lux={data.header.reward} unit />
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
