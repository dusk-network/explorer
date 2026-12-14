<script>
  import { Anchor } from "@duskit/components";
  import { shortId } from "#lib/dusk/string/index.js";
  import { formatNumber } from "#lib/dusk/value/index.js";
  import {
    AppCopyButton,
    DuskAmount,
    DuskName,
    FullValue,
    DetailList,
  } from "#lib/components/index.js";
  import { getPrimaryName, getSearchedName } from "#lib/dusk-domains/index.js";
  import { formatDusk, formatDuskExact } from "#lib/dusk/currency/index.js";
  import { formatDateTime } from "#lib/dusk/date/index.js";
  import { labelOf } from "#lib/network/index.js";
  import { appStore } from "#lib/stores/index.js";

  import "./AccountOverview.css";

  /** @type {{
   * accountAddress:string, errorFetchingAccountStatus:boolean, accountBalance?:NodeInteger,
   * stake?:AccountStake|null, errorFetchingStake?: boolean, stakedDusk?: bigint|null,
   * tip?:{date:Date,height:number}|null, searchedName?:string|null
   * }} */
  let {
    accountAddress,
    errorFetchingAccountStatus,
    accountBalance,
    stake,
    errorFetchingStake = false,
    stakedDusk,
    tip,
    searchedName = null,
  } = $props();

  /** Blocks come every 10 seconds, on mainnet and testnet alike. */
  const BLOCK_MS = 10_000;

  /**
   * When a block comes, or came, as the last block and the block time
   * tell.
   *
   * @param {number} height
   * @param {{ date: Date, height: number }} last
   */
  const estimateDate = (height, last) =>
    new Date(last.date.getTime() + (height - last.height) * BLOCK_MS);

  // An account with a stake is a provisioner.
  const isProvisioner = $derived(!!(stake && (stake.active || stake.inactive)));
  const kindWord = $derived(isProvisioner ? "Provisioner" : "Account");

  // As lists show addresses: the first and last six characters.
  const shortAddress = $derived(shortId(accountAddress));

  // What the network's labels call the account, before any primary name.
  const label = $derived(labelOf($appStore.nodeInfo.chain_id, accountAddress));

  // The `.dusk` name the heading gives: the one searched for, or else, for
  // an account the labels don't name, its primary name.
  const { headingName, primaryNameShown } = $derived.by(() => {
    // Read the label and address synchronously so late network information
    // re-evaluates the heading and each request stays on its original account.
    const address = accountAddress;
    const labelled = !!label;
    const searched = getSearchedName(searchedName, address).catch(() => null);
    const primary = searched.then((name) =>
      name || !labelled ? getPrimaryName(address).catch(() => null) : null,
    );
    return {
      headingName: searched.then((name) => name ?? primary),
      primaryNameShown: searched.then((name) => (name ? primary : null)),
    };
  });
  const holdings = $derived([
    {
      label: "Public balance",
      failed: errorFetchingAccountStatus,
      lux: accountBalance,
    },
    {
      label: "Native stake",
      failed: errorFetchingStake,
      lux:
        stake === undefined
          ? undefined
          : (stake?.active ?? 0n) + (stake?.inactive ?? 0n),
      sozu: stakedDusk,
    },
    {
      label: "Stake rewards",
      failed: errorFetchingStake,
      lux: stake === undefined ? undefined : (stake?.reward ?? 0n),
    },
  ]);
</script>

<!--
  Whose page it is: its name, or its address short, then the address in full.
  Then what it holds, with its stake with Sozu if any beside its own, and for
  a provisioner, its stake.
-->
<section class="account-overview">
  <!-- As the line above a transaction's or a block's summary. -->
  <p class="account-kind">
    <span aria-hidden="true" class="ledger-bracket">[</span>{kindWord}<span
      aria-hidden="true"
      class="ledger-bracket">]</span
    >
  </p>
  <!--
    The heading holds its name, or what it is and its address, as every
    detail page heads: "Provisioner 271zWx…F9MFrk". Its link sits beside it.
  -->
  <div class="account-title">
    <h1 class="account-header">
      {#await headingName}
        {`${kindWord} `}<span class="account-address">{shortAddress}</span>
      {:then name}
        {#if name}
          {name.name}
        {:else if label}
          {label}
        {:else}
          {`${kindWord} `}<span class="account-address">{shortAddress}</span>
        {/if}
      {/await}
    </h1>
    {#await headingName then name}
      {#if name}
        <Anchor
          aria-label="Open {name.name} on Dusk Domains"
          className="primary-name__site"
          data-tooltip-id="main-tooltip"
          data-tooltip-text="Open on Dusk Domains"
          href={name.url}>↗</Anchor
        >
      {/if}
    {/await}
  </div>
  {#await primaryNameShown then primary}
    {#if primary}
      <p class="account-searched-name">
        Primary name: <DuskName name={primary} />
      </p>
    {/if}
  {/await}
  <div class="account-address-row">
    <FullValue value={accountAddress} />
    <AppCopyButton
      name="account"
      rawValue={accountAddress}
      variant="secondary"
    />
  </div>

  <div class="account-details">
    <!-- Each holding keeps its own loading and failure state. -->
    {#each holdings as { label, failed, lux, sozu } (label)}
      <div class="holding">
        <p class="holding-label">{label}</p>
        <div class="holding-value">
          {#if failed}<p>N/A</p>{:else if lux !== undefined}<DuskAmount
              className="account-balance"
              {lux}
            />{:else}<p class="account-loading">Loading…</p>{/if}
          {#if sozu}
            <p class="account-sozu">
              Also staked with Sozu: <span
                class="account-sozu-amount"
                title="{formatDuskExact(sozu)} stDUSK"
                >{formatDusk(sozu)} stDUSK</span
              >
            </p>
          {/if}
        </div>
      </div>
    {/each}
  </div>

  {#if stake && isProvisioner}
    {@const { active, inactive, faults, hardFaults } = stake}
    {#snippet eligibility()}{#if tip}
        <span title="Block {formatNumber(stake.eligibility)}"
          >{stake.eligibility > tip.height ? "From about" : "Since about"}
          {formatDateTime(estimateDate(stake.eligibility, tip), {
            seconds: false,
            // A day for a past one; a coming one keeps its hour.
            time: stake.eligibility > tip.height,
          })}</span
        >
      {:else}
        From block {formatNumber(stake.eligibility)}
      {/if}{/snippet}
    {#snippet activeStake()}<span title="{formatDuskExact(active)} DUSK"
        >{formatDusk(active)} DUSK</span
      >{/snippet}
    {#snippet inactiveStake()}<span title="{formatDuskExact(inactive)} DUSK"
        >{formatDusk(inactive)} DUSK</span
      >{/snippet}
    <DetailList
      className="account-stake detail-rows"
      rows={[
        { term: "Active stake", value: activeStake },
        { term: "Inactive stake", value: inactiveStake },
        {
          term: "Eligibility",
          value: eligibility,
          help: "When the stake takes part in consensus and starts to earn rewards",
        },
        {
          term: "Slashes",
          value: `${faults} soft, ${hardFaults} hard`,
          help: "Soft slashes for missed duties, hard slashes for faults",
        },
      ]}
    />
  {/if}

  <p class="account-note">Shielded funds aren't shown.</p>
</section>
