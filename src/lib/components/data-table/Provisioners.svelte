<script>
  import { formatContractId } from "@dusk-network/app-core/format";
  import {
    AppAnchor,
    AppCopyButton,
    DetailList,
    RowAmount,
  } from "#lib/components/index.js";
  import { formatDusk, formatDuskExact } from "#lib/dusk/currency/index.js";
  import { shortId } from "#lib/dusk/string/index.js";
  import { compareValues, formatNumber } from "#lib/dusk/value/index.js";
  import { labelOf } from "#lib/network/index.js";
  import { appStore } from "#lib/stores/index.js";
  import DataTable from "./DataTable.svelte";
  import "./Provisioners.css";

  /** @type {{data:EnrichedProvisioner[],mobile:boolean}} */
  let { data, mobile } = $props();

  /** @param {EnrichedProvisioner} p */
  const slashes = (p) => (p.faults ?? 0) + (p.hard_faults ?? 0);
  /** @typedef {(a:EnrichedProvisioner,b:EnrichedProvisioner) => number} Order */
  /** @type {Order} */
  const byStake = (a, b) => compareValues(a.amount, b.amount);
  /** @type {[string,Order][]} */
  const headers = [
    ["#", byStake],
    ["Staking account", (a, b) => a.key.localeCompare(b.key)],
    ["Owner", (a, b) => a.ownerAddress.localeCompare(b.ownerAddress)],
    ["Stake (DUSK)", byStake],
    ["Rewards (DUSK)", (a, b) => compareValues(a.reward, b.reward)],
    ["Slashes (soft/hard)", (a, b) => slashes(a) - slashes(b)],
  ];
  let order = $state(byStake);
  let descending = $state(true);
  const sorted = $derived(
    mobile
      ? data
      : data.toSorted((a, b) => (descending ? -order(a, b) : order(a, b))),
  );
</script>

<DataTable
  data={sorted}
  {mobile}
  className="provisioners-table"
  columns={headers.map(([label]) => label)}
  right={3}
  key={(p) => p.key}
>
  {#snippet header(label, i)}
    {@const next = headers[i][1]}
    <button
      type="button"
      class="sort-button"
      onclick={() => {
        descending = order !== next || !descending;
        order = next;
      }}
    >
      <span>{label}</span>
      {#if order === next}<span class="sort-arrow"
          >{descending ? "↓" : "↑"}</span
        >{/if}
    </button>
  {/snippet}
  {#snippet row(/** @type {EnrichedProvisioner} */ p)}
    {@const {
      key,
      rank,
      ownerAddress,
      amount,
      reward,
      locked_amt,
      eligibility,
    } = p}
    {#snippet staking()}
      {#if mobile && rank}<span class="stake-rank">#{rank}</span>{/if}
      <AppAnchor
        className="staking-address chain-link"
        href="/accounts/?key={key}">{shortId(key)}</AppAnchor
      >
      <AppCopyButton name="staking account" rawValue={key} />
    {/snippet}
    {#snippet owner()}
      {@const label = labelOf($appStore.nodeInfo.chain_id, ownerAddress)}
      {@const account = p.ownerType === "Account"}
      {#if mobile && account}
        <AppAnchor
          className={label ? "chain-link" : "staking-address chain-link"}
          href="/accounts/?key={ownerAddress}"
          >{label ?? shortId(ownerAddress)}</AppAnchor
        >
      {:else}
        <span
          class:staking-address={!label}
          class:provisioner-owner={!mobile}
          data-tooltip-id={mobile ? undefined : "provisioners-tooltip"}
          data-tooltip-text="Owner: {ownerAddress}"
        >
          {label ??
            (account
              ? shortId(ownerAddress)
              : `Contract ${shortId(formatContractId(ownerAddress))}`)}
        </span>
      {/if}
    {/snippet}
    {#snippet inactive()}
      {#if locked_amt}
        <span
          class:stake-muted={mobile}
          title="{formatDuskExact(locked_amt)} DUSK"
          >{mobile ? "+ " : ""}{formatDusk(locked_amt)} inactive</span
        >
      {/if}
    {/snippet}
    {#if mobile}
      {#snippet stake()}
        <span
          ><span title="{formatDuskExact(amount)} DUSK"
            >{formatDusk(amount)} DUSK</span
          >
          {@render inactive()}</span
        >
      {/snippet}
      {#snippet rewards()}
        <span title="{formatDuskExact(reward)} DUSK"
          >{formatDusk(reward)} DUSK</span
        >
      {/snippet}
      <DetailList
        className="provisioners-list detail-list"
        rows={[
          { term: "Provisioner", value: staking },
          {
            term: "Stake",
            value: stake,
            help: "Active stake takes part in consensus. Inactive stake doesn't.",
          },
          {
            term: "Reward",
            value: rewards,
            help: "The rewards not yet claimed",
          },
          {
            term: "Slashes",
            value: `${p.faults} soft, ${p.hard_faults} hard`,
            help: "Soft slashes for missed duties, hard slashes for faults",
          },
          p.hasSeparateOwner && {
            term: "Owner",
            value: owner,
            help: "The key that owns the stake, when it isn't the staking key",
          },
        ]}
      />
    {:else}
      <td><span class="provisioner-rank">{rank || "—"}</span></td>
      <td
        ><div class="stake-key">
          {@render staking()}
        </div></td
      >
      <td
        >{#if p.hasSeparateOwner}{@render owner()}{:else}<span
            class="provisioner-muted">—</span
          >{/if}</td
      >
      <td class="align-right">
        <RowAmount lux={amount} />
        <span class="row-line stake-note">
          {@render inactive()}
          {#if locked_amt && eligibility}<span aria-hidden="true">·</span>{/if}
          {#if eligibility}<span
              >eligible from block {formatNumber(eligibility)}</span
            >{/if}
        </span>
      </td>
      <td class="align-right"><RowAmount lux={reward} /></td>
      <td class="align-right"
        ><span class:provisioner-muted={!slashes(p)}
          >{formatNumber(p.faults)}/{formatNumber(p.hard_faults)}</span
        ></td
      >
    {/if}
  {/snippet}
</DataTable>
