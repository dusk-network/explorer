<script>
  import { mdiAlertCircleOutline, mdiCheck } from "@mdi/js";

  import { createDataStore } from "@duskit/svelte-stores";
  import { Anchor, Icon, Switch } from "@duskit/components";
  import { formatNumber } from "#lib/dusk/value/index.js";
  import { formatDuskExact, luxToDusk } from "#lib/dusk/currency/index.js";
  import { formatDateTime } from "#lib/dusk/date/index.js";
  import { formatJson } from "#lib/dusk/json/index.js";
  import { hexToText } from "#lib/dusk/string/index.js";
  import {
    AppAnchor,
    AppCopyButton,
    DataCard,
    FullValue,
    DetailList,
    StaleDataNotice,
    TransactionIcon,
  } from "#lib/components/index.js";
  import { PrimaryName } from "#lib/containers/index.js";
  import {
    plainTypes,
    summarizeTransaction,
    visibilityOf,
  } from "#lib/chain-info/index.js";
  import {
    bridgeDepositRecipient,
    describeCall,
    findDepositArrival,
  } from "#lib/contracts/index.js";
  import {
    duskEvmAddressUrl,
    duskEvmTransactionUrl,
    labelOf,
  } from "#lib/network/index.js";
  import { appStore } from "#lib/stores/index.js";

  import "./TransactionDetails.css";

  /** @type {LoadState & {data:Transaction|null, market:MarketData|null}} */
  let { data, market, ...load } = $props();
  let isMemoHex = $state(false);

  const fiatFormatter = new Intl.NumberFormat("en", {
    currency: "usd",
    style: "currency",
  });

  /**
   * An amount in DUSK, every decimal of it, with its value in dollars when
   * the price is known, on mainnet only, and it is a cent or more: "0 DUSK",
   * not "0 DUSK ($0.00)". The price is an argument, so that an amount shown
   * before the price came gets its dollars when it comes.
   *
   * @param {NodeInteger} lux
   * @param {number | undefined} price A DUSK's price in dollars
   */
  const toDuskAndUsd = (lux, price) => {
    const usd = price === undefined ? 0 : luxToDusk(Number(lux)) * price;

    return usd < 0.01
      ? `${formatDuskExact(lux)} DUSK`
      : `${formatDuskExact(lux)} DUSK (${fiatFormatter.format(usd)})`;
  };

  const chainId = $derived($appStore.nodeInfo.chain_id);
  const call = $derived(
    data?.contract
      ? describeCall(data.contract, data.method, chainId).catch(() => null)
      : null,
  );
  const recipient = $derived(data && bridgeDepositRecipient(data, chainId));
  // A reset invalidates late replies from the previous transaction.
  const payment = createDataStore(findDepositArrival);
  const arrival = $derived($payment.data);
  $effect(() => {
    if (!data || !recipient) return;
    payment.getData(data, recipient, chainId);
    return payment.reset;
  });
</script>

<DataCard
  {...load}
  {data}
  className="transaction-details detail-page"
  title="Transaction"
  variant="detail"
>
  {#if data}
    {@const tx = data}
    {@const { amount, from, to } = summarizeTransaction(tx)}
    {@const failed = !!tx.txerror}
    {@const memoText = hexToText(tx.memo)}
    {@const visibility = visibilityOf(tx)}
    {@const movedLux =
      amount.kind !== "shielded" && amount.lux > 0 ? amount.lux : 0}
    {@const toLabel =
      to?.kind === "account" ? labelOf(chainId, to.address) : null}
    {@const kindOf = call
      ? call.then((result) => result?.label ?? `Call to ${tx.method}`)
      : Promise.resolve(
          `${plainTypes.get(tx.method) ?? tx.method}${toLabel ? ` to ${toLabel}` : ""}`,
        )}

    <!-- Who sent how much to whom, whether it went through, and when. -->
    <div class="tx-summary detail-summary">
      <TransactionIcon transaction={data} />
      <p class="tx-summary-lines summary-lines">
        <!--
        What it did; a transfer to an account the network's labels name says
        whom, as "Transfer to BSC bridge". Who with, how much and the fee are
        the rows.
      -->
        <span class="tx-summary-text summary-text"
          >{#await kindOf then kind}{movedLux
              ? `${kind} of `
              : kind}{#if movedLux}<span class:tx-unsent={failed}
                >{`${formatDuskExact(movedLux)} DUSK`}</span
              >{/if}{/await}</span
        >
        <span class="tx-summary-meta summary-meta">
          <span
            class="tx-outcome"
            class:tx-outcome--completed={!data.txerror}
            class:tx-outcome--failed={!!data.txerror}
            data-tooltip-id={data.txerror ? "main-tooltip" : undefined}
            data-tooltip-text={data.txerror || undefined}
            ><Icon
              path={data.txerror ? mdiAlertCircleOutline : mdiCheck}
            />{data.txerror ? "Failed" : "Completed"}</span
          >
          <span aria-hidden="true">·</span>
          <span class="tx-time">{formatDateTime(data.date)}</span>
        </span>
      </p>
    </div>

    {#snippet party(/** @type {string|undefined} */ address)}
      {#if address}
        {@const label = labelOf(chainId, address)}
        <span class="tx-value">
          {#if label}<span class="tx-label">{label}</span>{:else}<PrimaryName
              {address}
            />{/if}
          <AppAnchor
            className="tx-list-anchor chain-link"
            href="/accounts/?key={address}"
            ><FullValue value={address} /></AppAnchor
          >
        </span>
      {:else}<span class="tx-hidden">Shielded</span>{/if}
    {/snippet}
    {@const sender = from?.kind === "account" ? from.address : undefined}
    {@const receiver = to?.kind === "account" ? to.address : undefined}
    {#snippet source()}{@render party(sender)}{/snippet}
    {#snippet destination()}{@render party(receiver)}{/snippet}

    {#snippet evm(
      /** @type {string} */ value,
      /** @type {string|null} */ href,
      /** @type {string} */ after,
    )}
      <span class="tx-value tx-evm">
        {#if href}<Anchor
            aria-label="{value} on the DuskEVM explorer"
            className="tx-evm-address chain-link"
            data-tooltip-id="main-tooltip"
            data-tooltip-text="Open on the DuskEVM explorer"
            {href}
            ><FullValue evm {value} /><span
              aria-hidden="true"
              class="tx-evm-site">↗</span
            ></Anchor
          >{:else}<span class="tx-evm-address"><FullValue evm {value} /></span
          >{/if}{after}
      </span>
    {/snippet}
    {#snippet depositTo()}{#if recipient}{@render evm(
          recipient,
          duskEvmAddressUrl(recipient, chainId),
          " on DuskEVM",
        )}{/if}{/snippet}
    {#snippet paidBy()}{#if arrival}{@render evm(
          arrival,
          duskEvmTransactionUrl(arrival, chainId),
          "",
        )}{/if}{/snippet}

    {#snippet contract()}
      <span class="tx-value tx-contract">
        {#await call then result}
          {#if result?.name}<span class="tx-contract-name">{result.name}</span
            >{/if}
        {/await}
        <span class="tx-contract-id"
          ><FullValue value={tx.contract ?? ""} /></span
        >
      </span>
    {/snippet}

    {#snippet sent(/** @type {NodeInteger} */ lux)}
      {@const text = toDuskAndUsd(lux, market?.currentPrice.usd)}
      {#if failed && lux}<span class="tx-unsent">{text}</span><span
          class="sr-only">, nothing sent</span
        >{:else}{text}{/if}
      <StaleDataNotice />
    {/snippet}
    {#snippet value()}
      {#if amount.kind === "shielded"}<span class="tx-hidden">Shielded</span
        >{:else}{@render sent(amount.lux)}{/if}
    {/snippet}
    {#snippet deposit()}{@render sent(tx.deposit ?? 0)}{/snippet}
    {#snippet method()}<code class="tx-function">{tx.method}</code>{/snippet}
    {#snippet visible()}<span class="tx-visibility-label"
        >{visibility.label}</span
      >{/snippet}
    {#snippet memo()}
      <span class="tx-memo"
        >{memoText === null || isMemoHex ? tx.memo : memoText}</span
      >
      {#if memoText !== null}
        <span class="tx-memo-toggle"
          ><span aria-hidden="true">Hex</span><Switch
            aria-label="Show memo as hex"
            bind:checked={isMemoHex}
          /></span
        >
      {/if}
    {/snippet}
    {#snippet block()}<AppAnchor
        className="tx-block-link chain-link"
        href="/blocks/block?id={tx.blockhash}"
        >{formatNumber(tx.blockheight)}</AppAnchor
      >{/snippet}
    <DetailList
      rows={[
        { term: "ID", raw: tx.txid, copy: "transaction ID" },
        from &&
          from.kind !== "contract" && {
            term: "From",
            value: source,
            raw: sender,
            copy: sender ? "sender's account" : undefined,
          },
        !!recipient && {
          term: "To",
          raw: recipient,
          copy: "DuskEVM address",
          value: depositTo,
        },
        !!arrival && {
          term: "DuskEVM transaction",
          raw: arrival,
          copy: "DuskEVM transaction",
          value: paidBy,
        },
        to &&
          to.kind !== "contract" && {
            term: "To",
            raw: receiver,
            value: destination,
            copy: receiver ? "receiver's account" : undefined,
          },
        !!tx.contract && {
          term: "Contract",
          raw: tx.contract,
          copy: "contract ID",
          value: contract,
        },
        { term: "Amount", value },
        amount.kind === "value" &&
          !!amount.lux &&
          !!tx.deposit && {
            term: "Deposit",
            value: deposit,
            help: "The DUSK the transfer also sent to the contract it called",
          },
        { term: "Fee", value: `${formatDuskExact(tx.feepaid)} DUSK` },
        !!tx.contract && { term: "Method", wide: true, value: method },
        { term: "Visibility", value: visible, help: visibility.seen },
        !!tx.memo && { term: "Memo", value: memo },
        { term: "Block", value: block },
      ]}
    />

    {#snippet blobs()}
      <ul class="tx-blob-hashes">
        {#each tx.blobHashes as hash (hash)}
          <li class="tx-blob-hash">
            <FullValue value={hash} /><AppCopyButton
              name="blob hash"
              rawValue={hash}
              variant="secondary"
            />
          </li>
        {/each}
      </ul>
    {/snippet}
    {#snippet failure()}<code class="tx-error">{tx.txerror}</code>{/snippet}
    <DetailList
      technical
      rows={[
        {
          term: "Gas used",
          value: `${formatNumber(tx.gasspent)} of ${formatNumber(tx.gaslimit)}`,
          help: "The gas the transaction used, of the most it could use. Only the gas used is paid for",
        },
        {
          term: "Gas price",
          value: `${formatNumber(tx.gasprice)} LUX`,
          help: "The transaction gas price, in LUX (1 DUSK = 1,000,000,000 LUX)",
        },
        tx.txtype.toLowerCase() === "moonlight" &&
          !!tx.nonce && {
            term: "Nonce",
            value: tx.nonce,
            help: "The number of transactions sent from this account",
          },
        !!tx.payload && {
          term: "Payload",
          payload: () => formatJson(tx.payload),
        },
        !!tx.blobHashes.length && {
          term: "Blob hashes",
          wide: true,
          value: blobs,
        },
        failed && { term: "Error", wide: true, value: failure },
      ]}
    />
  {/if}
</DataCard>
