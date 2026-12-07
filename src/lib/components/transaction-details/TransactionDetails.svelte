<svelte:options immutable={true} />

<script>
  import { mdiAlertCircleOutline, mdiCheck, mdiChevronDown } from "@mdi/js";

  import { Anchor, CopyButton, Icon, Switch } from "@duskit/components";
  import { createValueFormatter } from "#lib/dusk/value/index.js";
  import {
    createFiatFormatter,
    formatDuskExact,
    luxToDusk,
  } from "#lib/dusk/currency/index.js";
  import { formatDateTime } from "#lib/dusk/date/index.js";
  import { formatJson } from "#lib/dusk/json/index.js";
  import { hexToText } from "#lib/dusk/string/index.js";
  import {
    AppAnchor,
    DataCard,
    FullValue,
    ListItem,
    StaleDataNotice,
    TransactionIcon,
  } from "#lib/components/index.js";
  import { PrimaryName } from "#lib/containers/index.js";
  import { summarizeTransaction, visibilityOf } from "#lib/chain-info/index.js";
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

  /** @type {Transaction} */
  export let data;

  /** @type {Error | null}*/
  export let error;

  /** @type {Boolean} */
  export let loading;

  /** @type {MarketData | null} */
  export let market;

  const formatter = createValueFormatter("en");
  const fiatFormatter = createFiatFormatter("en", "usd");

  /** @type {boolean} */
  let isPayloadToggled = false;

  /** @type {boolean} */
  let isMemoHex = false;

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
      : `${formatDuskExact(lux)} DUSK (${fiatFormatter(usd)})`;
  };

  $: usdPrice = market?.currentPrice.usd;

  // The card shows the details only once there is data.
  $: ({ amount, from, to } = data
    ? summarizeTransaction(data)
    : { amount: null, from: null, to: null });
  $: memoText = data ? hexToText(data.memo) : null;
  $: failed = !!data?.txerror;
  $: visibility = data ? visibilityOf(data) : null;
  $: chainId = $appStore.nodeInfo.chain_id;
  $: contractName = data?.contract
    ? describeCall(data.contract, data.method, chainId).then(({ name }) => name)
    : Promise.resolve(null);

  /** What a transaction that calls no contract is, by its method. */
  const plainKinds = new Map([
    ["blob", "Data blob"],
    ["deploy", "Contract deployed"],
    ["transfer", "Transfer"],
  ]);

  // What it is, as every detail page heads: a call's plain words, as
  // "Stake", else "Call to" the function it ran; a transfer to an account
  // the network's labels name says whom, as "Transfer to BSC bridge".
  $: kindOf = !data
    ? Promise.resolve("")
    : data.contract
      ? describeCall(data.contract, data.method, chainId).then(
          ({ label }) => label ?? `Call to ${data.method}`,
          () => `Call to ${data.method}`,
        )
      : Promise.resolve(
          `${plainKinds.get(data.method) ?? data.method}${toLabel ? ` to ${toLabel}` : ""}`,
        );

  // Its key fact: the DUSK it moves, or would have moved, exactly: the
  // value sent, or a call's deposit to its contract.
  $: movedLux =
    amount && amount.kind !== "shielded" && amount.lux > 0 ? amount.lux : 0;

  // Who a deposit to DuskEVM pays, from its call data, and the DuskEVM
  // transaction that paid it: asked of DuskEVM's explorer on this page only.
  $: duskEvmRecipient = data ? bridgeDepositRecipient(data, chainId) : null;
  $: duskEvmArrival = duskEvmRecipient
    ? findDepositArrival(data, duskEvmRecipient, chainId).catch(() => null)
    : Promise.resolve(null);
  $: fromLabel =
    from?.kind === "account" ? labelOf(chainId, from.address) : null;
  $: toLabel = to?.kind === "account" ? labelOf(chainId, to.address) : null;
</script>

<!-- An amount; one a failure would have sent is struck through: it didn't move. -->
{#snippet sentAmount(
  /** @type {string} */ text,
  /** @type {NodeInteger} */ lux,
)}
  {#if failed && lux}<span class="transaction-details__unsent">{text}</span
    ><span class="sr-only">, nothing sent</span>{:else}{text}{/if}
{/snippet}

<!-- A DuskEVM address or transaction, which opens on DuskEVM's own explorer. -->
{#snippet onDuskEvm(
  /** @type {string} */ value,
  /** @type {string | null} */ href,
)}
  {#if href}<Anchor
      aria-label="{value} on the DuskEVM explorer"
      className="transaction-details__evm-address chain-link"
      data-tooltip-id="main-tooltip"
      data-tooltip-text="Open on the DuskEVM explorer"
      {href}
      ><FullValue evm {value} /><span
        aria-hidden="true"
        class="transaction-details__evm-site">↗</span
      ></Anchor
    >{:else}<span class="transaction-details__evm-address"
      ><FullValue evm {value} /></span
    >{/if}
{/snippet}

<DataCard
  on:retry
  {data}
  {error}
  {loading}
  className="transaction-details detail-page"
  title="Transaction"
  variant="detail"
>
  <!-- Who sent how much to whom, whether it went through, and when. -->
  <div class="transaction-details__summary detail-summary">
    <TransactionIcon transaction={data} />
    <p class="transaction-details__summary-lines detail-summary__lines">
      <!--
        What it did; a transfer to an account the network's labels name says
        whom, as "Transfer to BSC bridge". Who with, how much and the fee are
        the rows.
      -->
      <span class="transaction-details__summary-text detail-summary__text"
        >{#await kindOf then kind}{movedLux
            ? `${kind} of `
            : kind}{#if movedLux}<span
              class:transaction-details__unsent={failed}
              >{`${formatDuskExact(movedLux)} DUSK`}</span
            >{/if}{/await}</span
      >
      <span class="transaction-details__summary-meta detail-summary__meta">
        <span
          class="transaction-details__outcome"
          class:transaction-details__outcome--completed={!data.txerror}
          class:transaction-details__outcome--failed={!!data.txerror}
          data-tooltip-id={data.txerror ? "main-tooltip" : undefined}
          data-tooltip-text={data.txerror || undefined}
          ><Icon
            path={data.txerror ? mdiAlertCircleOutline : mdiCheck}
          />{data.txerror ? "Failed" : "Completed"}</span
        >
        <span aria-hidden="true">·</span>
        <span class="transaction-details__time"
          >{formatDateTime(data.date)}</span
        >
      </span>
    </p>
  </div>

  <dl class="transaction-details__list detail-rows">
    <!-- TRANSACTION ID: this page's own, to copy -->
    <ListItem wide>
      <svelte:fragment slot="term">ID</svelte:fragment>
      <svelte:fragment slot="definition">
        <span class="transaction-details__value">
          <FullValue value={data.txid} />
        </span>
        <CopyButton
          data-tooltip-id="main-tooltip"
          data-tooltip-text="Copy to clipboard"
          name="transaction ID"
          rawValue={data.txid}
          variant="secondary"
        />
      </svelte:fragment>
    </ListItem>

    {#if from}
      <ListItem wide={from.kind === "account"}>
        <svelte:fragment slot="term">From</svelte:fragment>
        <svelte:fragment slot="definition">
          {#if from.kind === "account"}
            <span class="transaction-details__value">
              {#if fromLabel}
                <span class="transaction-details__label">{fromLabel}</span>
              {:else}
                <PrimaryName
                  address={from.address}
                  href="/accounts/?key={from.address}"
                />
              {/if}
              <AppAnchor
                className="transaction-details__list-anchor chain-link"
                href="/accounts/?key={from.address}"
                ><FullValue value={from.address} /></AppAnchor
              >
            </span>
            <CopyButton
              data-tooltip-id="main-tooltip"
              data-tooltip-text="Copy to clipboard"
              name="sender's account"
              rawValue={from.address}
              variant="secondary"
            />
          {:else}
            <span class="transaction-details__hidden">Shielded</span>
          {/if}
        </svelte:fragment>
      </ListItem>
    {/if}

    <!-- TO: a deposit's DuskEVM address, then the transaction that paid it -->
    {#if duskEvmRecipient}
      <ListItem wide>
        <svelte:fragment slot="term">To</svelte:fragment>
        <svelte:fragment slot="definition">
          <span class="transaction-details__value transaction-details__evm"
            >{@render onDuskEvm(
              duskEvmRecipient,
              duskEvmAddressUrl(duskEvmRecipient, chainId),
            )} on DuskEVM</span
          >
          <CopyButton
            data-tooltip-id="main-tooltip"
            data-tooltip-text="Copy to clipboard"
            name="DuskEVM address"
            rawValue={duskEvmRecipient}
            variant="secondary"
          />
        </svelte:fragment>
      </ListItem>
    {/if}
    {#await duskEvmArrival then hash}
      {#if hash}
        <ListItem wide>
          <svelte:fragment slot="term">DuskEVM transaction</svelte:fragment>
          <svelte:fragment slot="definition">
            <span class="transaction-details__value transaction-details__evm"
              >{@render onDuskEvm(
                hash,
                duskEvmTransactionUrl(hash, chainId),
              )}</span
            >
            <CopyButton
              data-tooltip-id="main-tooltip"
              data-tooltip-text="Copy to clipboard"
              name="DuskEVM transaction"
              rawValue={hash}
              variant="secondary"
            />
          </svelte:fragment>
        </ListItem>
      {/if}
    {/await}
    {#if to?.kind === "account"}
      <ListItem wide>
        <svelte:fragment slot="term">To</svelte:fragment>
        <svelte:fragment slot="definition">
          <span class="transaction-details__value">
            {#if toLabel}
              <span class="transaction-details__label">{toLabel}</span>
            {:else}
              <PrimaryName
                address={to.address}
                href="/accounts/?key={to.address}"
              />
            {/if}
            <AppAnchor
              className="transaction-details__list-anchor chain-link"
              href="/accounts/?key={to.address}"
              ><FullValue value={to.address} /></AppAnchor
            >
          </span>
          <CopyButton
            data-tooltip-id="main-tooltip"
            data-tooltip-text="Copy to clipboard"
            name="receiver's account"
            rawValue={to.address}
            variant="secondary"
          />
        </svelte:fragment>
      </ListItem>
    {:else if to?.kind === "shielded"}
      <ListItem>
        <svelte:fragment slot="term">To</svelte:fragment>
        <span class="transaction-details__hidden" slot="definition"
          >Shielded</span
        >
      </ListItem>
    {/if}

    {#if data.contract}
      <ListItem wide>
        <svelte:fragment slot="term">Contract</svelte:fragment>
        <svelte:fragment slot="definition">
          <span
            class="transaction-details__value transaction-details__contract"
          >
            {#await contractName then name}
              {#if name}
                <span class="transaction-details__contract-name">{name}</span>
              {/if}
            {/await}
            <span class="transaction-details__contract-id"
              ><FullValue value={data.contract} /></span
            >
          </span>
          <CopyButton
            data-tooltip-id="main-tooltip"
            data-tooltip-text="Copy to clipboard"
            name="contract ID"
            rawValue={data.contract}
            variant="secondary"
          />
        </svelte:fragment>
      </ListItem>
    {/if}

    <ListItem>
      <svelte:fragment slot="term">Amount</svelte:fragment>
      <svelte:fragment slot="definition">
        {#if amount?.kind === "shielded"}
          <span class="transaction-details__hidden">Shielded</span>
        {:else if amount}
          {@render sentAmount(toDuskAndUsd(amount.lux, usdPrice), amount.lux)}
          <StaleDataNotice />
        {/if}
      </svelte:fragment>
    </ListItem>

    <!-- DEPOSIT, when a transfer also sends DUSK to a contract -->
    {#if amount?.kind === "value" && amount.lux && data.deposit}
      <ListItem
        tooltipText="The DUSK the transfer also sent to the contract it called"
      >
        <svelte:fragment slot="term">Deposit</svelte:fragment>
        <svelte:fragment slot="definition">
          {@render sentAmount(
            toDuskAndUsd(data.deposit, usdPrice),
            data.deposit,
          )}
          <StaleDataNotice />
        </svelte:fragment>
      </ListItem>
    {/if}

    <ListItem>
      <svelte:fragment slot="term">Fee</svelte:fragment>
      <svelte:fragment slot="definition">
        {formatDuskExact(data.feepaid)} DUSK
      </svelte:fragment>
    </ListItem>

    <!-- METHOD: the name of the contract's function the call ran -->
    {#if data.contract}
      <ListItem wide>
        <svelte:fragment slot="term">Method</svelte:fragment>
        <code class="transaction-details__function" slot="definition"
          >{data.method}</code
        >
      </ListItem>
    {/if}

    <!-- VISIBILITY: public or shielded; what that shows everyone, on hover -->
    {#if visibility}
      <ListItem tooltipText={visibility.seen}>
        <svelte:fragment slot="term">Visibility</svelte:fragment>
        <span class="transaction-details__visibility" slot="definition"
          ><span class="transaction-details__visibility-label"
            >{visibility.label}</span
          >
        </span>
      </ListItem>
    {/if}

    {#if data.memo}
      <ListItem>
        <svelte:fragment slot="term">Memo</svelte:fragment>
        <svelte:fragment slot="definition">
          <span class="transaction-details__memo"
            >{memoText === null || isMemoHex ? data.memo : memoText}</span
          >
          {#if memoText !== null}
            <span class="transaction-details__memo-toggle">
              <span aria-hidden="true">Hex</span>
              <Switch aria-label="Show memo as hex" bind:checked={isMemoHex} />
            </span>
          {/if}
        </svelte:fragment>
      </ListItem>
    {/if}

    <ListItem>
      <svelte:fragment slot="term">Block</svelte:fragment>
      <svelte:fragment slot="definition">
        <AppAnchor
          className="transaction-details__block-link chain-link"
          href="/blocks/block?id={data.blockhash}"
          >{formatter(data.blockheight)}</AppAnchor
        ></svelte:fragment
      >
    </ListItem>
  </dl>

  <!-- Gas, the nonce and the payload, for those who want them. -->
  <details class="transaction-details__technical detail-technical">
    <summary
      class="transaction-details__technical-summary detail-technical__summary"
      >Details<Icon
        className="detail-technical__chevron"
        path={mdiChevronDown}
      /></summary
    >
    <dl class="transaction-details__list detail-rows">
      <!-- GAS USED, OF THE TRANSACTION'S LIMIT -->
      <ListItem
        tooltipText="The gas the transaction used, of the most it could use. Only the gas used is paid for"
      >
        <svelte:fragment slot="term">Gas used</svelte:fragment>
        <svelte:fragment slot="definition"
          >{formatter(data.gasspent)} of {formatter(
            data.gaslimit,
          )}</svelte:fragment
        >
      </ListItem>

      <ListItem
        tooltipText="The transaction gas price, in LUX (1 DUSK = 1,000,000,000 LUX)"
      >
        <svelte:fragment slot="term">Gas price</svelte:fragment>
        <svelte:fragment slot="definition"
          >{formatter(data.gasprice)} LUX</svelte:fragment
        >
      </ListItem>

      {#if data.txtype.toLowerCase() === "moonlight" && data.nonce}
        <ListItem
          tooltipText="The number of transactions sent from this account"
        >
          <svelte:fragment slot="term">Nonce</svelte:fragment>
          <svelte:fragment slot="definition">{data.nonce}</svelte:fragment>
        </ListItem>
      {/if}

      {#if data.payload}
        <ListItem wide>
          <svelte:fragment slot="term">
            <span class="transaction-details__switch-wrapper detail-switch">
              Payload
              <Switch
                aria-label="Show payload"
                className="transaction-details__payload-switch"
                bind:checked={isPayloadToggled}
              />
            </span>
          </svelte:fragment>

          <svelte:fragment slot="definition">
            {#if isPayloadToggled}
              <pre
                class="transaction-details__payload detail-payload">{formatJson(
                  data.payload,
                )}</pre>
            {/if}
          </svelte:fragment>
        </ListItem>
      {/if}

      {#if data.blobHashes.length}
        <ListItem wide>
          <svelte:fragment slot="term">Blob hashes</svelte:fragment>
          <svelte:fragment slot="definition">
            <ul class="transaction-details__blob-hashes">
              {#each data.blobHashes as blobHash (blobHash)}
                <li class="transaction-details__blob-hash">
                  <FullValue value={blobHash} />
                  <CopyButton
                    data-tooltip-id="main-tooltip"
                    data-tooltip-text="Copy to clipboard"
                    name="blob hash"
                    rawValue={blobHash}
                    variant="secondary"
                  />
                </li>
              {/each}
            </ul>
          </svelte:fragment>
        </ListItem>
      {/if}

      {#if data.txerror}
        <ListItem wide>
          <svelte:fragment slot="term">Error</svelte:fragment>
          <code class="transaction-details__error" slot="definition"
            >{data.txerror}</code
          >
        </ListItem>
      {/if}
    </dl>
  </details>
</DataCard>
