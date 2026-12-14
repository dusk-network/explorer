<svelte:options immutable={true} />

<script>
  import { shortId } from "#lib/dusk/string/index.js";
  import {
    amountSign,
    directionOf,
    summarizeTransaction,
  } from "#lib/chain-info/index.js";
  import {
    AppAnchor,
    RelativeTime,
    RowAmount,
    TransactionIcon,
    TransactionParty,
    TransactionType,
  } from "#lib/components/index.js";

  import "./TransactionsList.css";

  /** @type {Transaction}*/
  export let data;

  /**
   * The verified primary names of the listed accounts, looked up together.
   *
   * @type {Map<string, { name: string, url: string } | null>}
   */
  export let names = new Map();

  /**
   * The account whose page lists the transactions: each then says which
   * way it went for it, by its icon and its amount's sign.
   *
   * @type {string | undefined}
   */
  export let account = undefined;

  $: ({ amount, from, to } = summarizeTransaction(data));
  $: failed = !!data.txerror;
  $: direction = directionOf(data, account);
</script>

<!--
  A row of the web wallet's History on a phone: who sent to whom and what it
  did, the amount and when. The whole row opens the transaction; the names
  open their accounts.
-->
<div class="transaction-row">
  <TransactionIcon {direction} transaction={data} />
  <div class="transaction-row__main">
    <span class="transaction-row__parties">
      <span class="transaction-row__party">
        <span class="sr-only">From</span>
        <TransactionParty contractWord={false} {names} narrow party={from} />
      </span>
      {#if to}
        <!-- The arrow goes with the receiver, onto the next line if need be. -->
        <span class="transaction-row__to">
          <span aria-hidden="true" class="transaction-row__arrow">→</span>
          <span class="transaction-row__party">
            <span class="sr-only">To</span>
            <TransactionParty
              contractWord={false}
              {names}
              narrow
              party={to}
              transaction={data}
            />
          </span>
        </span>
      {/if}
    </span>
    <span class="row-line transaction-row__line"
      >{#if failed}<span class="row-failed transaction-row__failed">Failed</span
        >
        <span aria-hidden="true">·</span>
      {/if}
      <TransactionType
        {data}
        {direction}
        nameContract={to?.kind !== "contract"}
      /></span
    >
  </div>
  <div class="transaction-row__end">
    {#if amount.kind === "shielded"}
      <span class="row-amount row-amount--muted">Shielded</span>
    {:else}
      <RowAmount
        lux={amount.lux}
        muted={failed || amount.lux === 0}
        sign={amountSign(direction, amount.lux, failed)}
        unit
        unsent={failed && amount.lux > 0}
      />
    {/if}
    <span class="row-line transaction-row__time">
      <RelativeTime date={data.date} />
    </span>
  </div>
  <AppAnchor
    className="transaction-row__link"
    href={`/transactions/transaction?id=${data.txid}`}
    ><span class="sr-only">Transaction {shortId(data.txid)}</span></AppAnchor
  >
</div>
