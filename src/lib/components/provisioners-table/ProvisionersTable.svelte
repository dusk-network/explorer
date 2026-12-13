<svelte:options immutable={true} />

<script>
  import { formatContractId } from "@dusk-network/networks/format";

  import {
    Table,
    TableBody,
    TableCell,
    TableHead,
    TableRow,
  } from "#lib/components/table/index.js";
  import {
    AppAnchor,
    AppCopyButton,
    RowAmount,
  } from "#lib/components/index.js";
  import { formatDusk, formatDuskExact } from "#lib/dusk/currency/index.js";
  import { makeClassName } from "@duskit/string";
  import { shortId } from "#lib/dusk/string/index.js";
  import {
    compareValues,
    createValueFormatter,
  } from "#lib/dusk/value/index.js";
  import { labelOf } from "#lib/network/index.js";
  import { appStore } from "#lib/stores/index.js";

  import "./ProvisionersTable.css";

  /** @type {string | undefined} */
  export let className = undefined;

  /** @type {EnrichedProvisioner[]} */
  export let data;

  const numberFormatter = createValueFormatter("en");

  /** @typedef {(a: EnrichedProvisioner, b: EnrichedProvisioner) => number} Order */

  /** @param {EnrichedProvisioner} p */
  const slashes = (p) => (p.faults ?? 0) + (p.hard_faults ?? 0);

  /** @type {Order} */
  const byStake = (a, b) => compareValues(a.amount, b.amount);

  /**
   * Each column's header, and the order a click on it sorts by, ascending.
   *
   * @type {[string, Order][]}
   */
  const headers = [
    ["#", byStake],
    ["Staking account", (a, b) => a.key.localeCompare(b.key)],
    ["Owner", (a, b) => a.ownerAddress.localeCompare(b.ownerAddress)],
    ["Stake (DUSK)", byStake],
    ["Rewards (DUSK)", (a, b) => compareValues(a.reward, b.reward)],
    ["Slashes (soft/hard)", (a, b) => slashes(a) - slashes(b)],
  ];

  let sort = { descending: true, order: byStake }; // highest stake first

  /**
   * Descending first; the other way round when it sorts by that already.
   *
   * @param {Order} order
   */
  function toggleSort(order) {
    sort = {
      descending: sort.order !== order || !sort.descending,
      order,
    };
  }

  $: chainId = $appStore.nodeInfo.chain_id;
  $: classes = makeClassName(["provisioners-table", className]);

  $: sortedData = data.toSorted((a, b) =>
    sort.descending ? -sort.order(a, b) : sort.order(a, b),
  );
</script>

<Table className={classes}>
  <TableHead>
    <TableRow>
      {#each headers as [label, order] (label)}
        <TableCell type="th">
          <button
            type="button"
            class="provisioners-table__header-button"
            on:click={() => toggleSort(order)}
          >
            <span>{label}</span>
            {#if sort.order === order}
              <span class="provisioners-table__header-sort-indicator">
                {sort.descending ? "↓" : "↑"}
              </span>
            {/if}
          </button>
        </TableCell>
      {/each}
    </TableRow>
  </TableHead>

  <TableBody>
    {#each sortedData as provisioner (provisioner.key)}
      <TableRow>
        <TableCell
          ><span class="provisioners-table__rank"
            >{provisioner.rank || "—"}</span
          ></TableCell
        >

        <TableCell>
          <div class="provisioners-table__staking-address-wrapper">
            <AppAnchor
              className="provisioners-table__address chain-link"
              href="/accounts/?key={provisioner.key}"
              >{shortId(provisioner.key)}</AppAnchor
            >
            <AppCopyButton name="staking account" rawValue={provisioner.key} />
          </div>
        </TableCell>

        <TableCell>
          {#if provisioner.hasSeparateOwner}
            {@const ownerLabel = labelOf(chainId, provisioner.ownerAddress)}
            <span
              class="provisioners-table__owner"
              class:provisioners-table__address={!ownerLabel}
              data-tooltip-id="provisioners-tooltip"
              data-tooltip-text="Owner: {provisioner.ownerAddress}"
              >{ownerLabel ??
                (provisioner.ownerType === "Account"
                  ? shortId(provisioner.ownerAddress)
                  : `Contract ${shortId(formatContractId(provisioner.ownerAddress))}`)}</span
            >
          {:else}
            <span class="provisioners-table__muted">—</span>
          {/if}
        </TableCell>

        <TableCell align="right">
          <RowAmount lux={provisioner.amount} />
          <span class="row-line provisioners-table__stake-line">
            {#if provisioner.locked_amt}
              <span title="{formatDuskExact(provisioner.locked_amt)} DUSK"
                >{formatDusk(provisioner.locked_amt)} inactive</span
              >
            {/if}
            {#if provisioner.locked_amt && provisioner.eligibility}
              <span aria-hidden="true">·</span>
            {/if}
            {#if provisioner.eligibility}
              <span
                >eligible from block {numberFormatter(
                  provisioner.eligibility,
                )}</span
              >
            {/if}
          </span>
        </TableCell>

        <TableCell align="right">
          <RowAmount lux={provisioner.reward} />
        </TableCell>

        <TableCell align="right">
          <span class:provisioners-table__muted={!slashes(provisioner)}
            >{numberFormatter(provisioner.faults)}/{numberFormatter(
              provisioner.hard_faults,
            )}</span
          >
        </TableCell>
      </TableRow>
    {/each}
  </TableBody>
</Table>
