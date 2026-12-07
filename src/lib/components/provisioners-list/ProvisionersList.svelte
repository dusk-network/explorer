<svelte:options immutable={true} />

<script>
  import { formatContractId } from "@dusk-network/networks/format";

  import { CopyButton } from "@duskit/components";
  import { formatDusk, formatDuskExact } from "#lib/dusk/currency/index.js";
  import { makeClassName } from "@duskit/string";
  import { shortId } from "#lib/dusk/string/index.js";
  import { AppAnchor, DetailList, ListItem } from "#lib/components/index.js";
  import { labelOf } from "#lib/network/index.js";
  import { appStore } from "#lib/stores/index.js";

  import "./ProvisionersList.css";

  /** @type {EnrichedProvisioner} */
  export let data;

  $: ownerLabel = labelOf($appStore.nodeInfo.chain_id, data.ownerAddress);
</script>

<DetailList className="provisioners-list">
  <ListItem>
    <svelte:fragment slot="term">Provisioner</svelte:fragment>
    <svelte:fragment slot="definition">
      {#if data.rank}
        <span class="provisioners-list__rank">#{data.rank}</span>
      {/if}
      <AppAnchor
        className="provisioners-list__staking-address chain-link"
        href="/accounts/?key={data.key}">{shortId(data.key)}</AppAnchor
      >
      <CopyButton
        data-tooltip-id="main-tooltip"
        data-tooltip-text="Copy to clipboard"
        name="staking account"
        rawValue={data.key}
      />
    </svelte:fragment>
  </ListItem>

  <ListItem
    tooltipText="Active stake takes part in consensus. Inactive stake doesn't."
  >
    <svelte:fragment slot="term">Stake</svelte:fragment>
    <svelte:fragment slot="definition">
      <span>
        <span title="{formatDuskExact(data.amount)} DUSK"
          >{formatDusk(data.amount)} DUSK</span
        >
        {#if data.locked_amt}
          <span
            class="provisioners-list__muted"
            title="{formatDuskExact(data.locked_amt)} DUSK"
            >+ {formatDusk(data.locked_amt)} inactive</span
          >
        {/if}
      </span>
    </svelte:fragment>
  </ListItem>

  <ListItem tooltipText="The rewards not yet claimed">
    <svelte:fragment slot="term">Reward</svelte:fragment>
    <svelte:fragment slot="definition">
      <span title="{formatDuskExact(data.reward)} DUSK"
        >{formatDusk(data.reward)} DUSK</span
      >
    </svelte:fragment>
  </ListItem>

  <ListItem
    tooltipText="Soft slashes for missed duties, hard slashes for faults"
  >
    <svelte:fragment slot="term">Slashes</svelte:fragment>
    <svelte:fragment slot="definition">
      {data.faults} soft, {data.hard_faults} hard
    </svelte:fragment>
  </ListItem>

  {#if data.hasSeparateOwner}
    <ListItem
      tooltipText="The key that owns the stake, when it isn't the staking key"
    >
      <svelte:fragment slot="term">Owner</svelte:fragment>
      <svelte:fragment slot="definition">
        {#if data.ownerType === "Account"}
          <AppAnchor
            className={makeClassName([
              !ownerLabel && "provisioners-list__staking-address",
              "chain-link",
            ])}
            href="/accounts/?key={data.ownerAddress}"
            >{ownerLabel ?? shortId(data.ownerAddress)}</AppAnchor
          >
        {:else}
          <span class:provisioners-list__staking-address={!ownerLabel}
            >{ownerLabel ??
              `Contract ${shortId(formatContractId(data.ownerAddress))}`}</span
          >
        {/if}
      </svelte:fragment>
    </ListItem>
  {/if}
</DetailList>
