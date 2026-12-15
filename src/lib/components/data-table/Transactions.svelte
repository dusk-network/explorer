<script>
  import {
    AppAnchor,
    AppCopyButton,
    RelativeTime,
    RowAmount,
    TransactionIcon,
    TransactionParty,
    TransactionType,
  } from "#lib/components/index.js";
  import {
    amountSign,
    directionOf,
    summarizeTransaction,
  } from "#lib/chain-info/index.js";
  import { formatDuskExact, formatFee } from "#lib/dusk/currency/index.js";
  import { shortId } from "#lib/dusk/string/index.js";
  import DataTable from "./DataTable.svelte";
  import "./Transactions.css";

  /** @type {{data: Transaction[], account?:string, mobile?:boolean, brief?:boolean, names?:PrimaryNames}} */
  let { data, account, mobile = false, brief = false, names } = $props();
  const columns = $derived([
    "Transaction",
    "ID",
    ...(brief ? [] : ["Time", "Fee (DUSK)"]),
    "Amount (DUSK)",
  ]);
</script>

<DataTable
  {data}
  {mobile}
  {columns}
  right={brief ? 2 : 3}
  className={brief
    ? "transactions-table transactions-table--compact"
    : "transactions-table"}
>
  {#snippet row(/** @type {Transaction} */ transaction)}
    {@const summary = summarizeTransaction(transaction)}
    {@const { amount, from, to } = summary}
    {@const { date, feepaid, txid, txerror } = transaction}
    {@const failed = !!txerror}
    {@const direction = directionOf(summary, account)}
    {@const href = `/transactions/transaction?id=${txid}`}
    {#snippet identity()}
      <TransactionIcon {direction} {transaction} />
      <div class={mobile ? "tx-row-main" : "row-lines"}>
        <span class="tx-parties">
          <span class="tx-party">
            <span class="sr-only">From</span>
            <TransactionParty
              {names}
              narrow={mobile}
              contractWord={!mobile}
              party={from}
            />
          </span>
          {#if to}
            <span class="tx-to">
              <span aria-hidden="true" class="tx-arrow">→</span>
              <span class="tx-party">
                <span class="sr-only">To</span>
                <TransactionParty
                  {names}
                  narrow={mobile}
                  contractWord={!mobile}
                  party={to}
                  {transaction}
                />
              </span>
            </span>
          {/if}
        </span>
        <span class="row-line tx-line">
          {#if failed}
            <span
              class="row-failed"
              data-tooltip-id={mobile ? undefined : "main-tooltip"}
              data-tooltip-text={mobile ? undefined : txerror}>Failed</span
            >
            <span aria-hidden="true">·</span>
          {/if}
          <TransactionType
            data={transaction}
            {direction}
            nameContract={to?.kind !== "contract"}
          />
        </span>
      </div>
    {/snippet}
    {#snippet value()}
      {#if amount.kind === "shielded"}
        <span class="row-amount row-amount--muted">Shielded</span>
      {:else}
        <RowAmount
          lux={amount.lux}
          muted={failed || amount.lux === 0}
          sign={amountSign(direction, amount.lux, failed)}
          unit={mobile}
          unsent={failed && Number(amount.lux) > 0}
        />
      {/if}
      {#if mobile || brief}
        <span class="row-line tx-row-time"><RelativeTime {date} /></span>
      {/if}
    {/snippet}
    {#if mobile}
      <div class="tx-row">
        {@render identity()}
        <div class="row-lines tx-row-end">{@render value()}</div>
        <AppAnchor className="tx-row-link" {href}
          ><span class="sr-only">Transaction {shortId(txid)}</span></AppAnchor
        >
      </div>
    {:else}
      <td><div class="row-main">{@render identity()}</div></td>
      <td>
        <div class="tx-id">
          <AppAnchor className="tx-link chain-link" {href}
            >{shortId(txid)}</AppAnchor
          >
          {#if !brief}<AppCopyButton
              name="transaction ID"
              rawValue={txid}
            />{/if}
        </div>
      </td>
      {#if !brief}
        <td><span class="tx-row-time"><RelativeTime {date} /></span></td>
        <td class="align-right"
          ><span class="tx-fee"
            ><span title="{formatDuskExact(feepaid)} DUSK"
              >{formatFee(feepaid)}</span
            ></span
          ></td
        >
      {/if}
      <td class="align-right">{@render value()}</td>
    {/if}
  {/snippet}
</DataTable>
