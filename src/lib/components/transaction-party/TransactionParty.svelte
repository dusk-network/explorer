<script>
  import {
    formatContractId,
    formatEvmAddress,
  } from "@dusk-network/networks/format";

  import { AppAnchor } from "#lib/components/index.js";
  import {
    bridgeDepositRecipient,
    describeCall,
  } from "#lib/contracts/index.js";
  import { Anchor } from "@duskit/components";
  import { shortId } from "#lib/dusk/string/index.js";
  import { duskEvmAddressUrl, labelOf } from "#lib/network/index.js";
  import { appStore } from "#lib/stores/index.js";

  import "./TransactionParty.css";
  /** @type {{party:import("#lib/chain-info/summarizeTransaction.js").TransactionParty | null, narrow?:boolean, names?:PrimaryNames, contractWord?:boolean, transaction?:Transaction}} */
  let {
    party,
    narrow = false,
    names,
    contractWord = true,
    transaction,
  } = $props();

  const chainId = $derived($appStore.nodeInfo.chain_id);

  const size = $derived(narrow ? 4 : 6);
  const duskEvmRecipient = $derived(
    party?.kind === "contract" && transaction
      ? bridgeDepositRecipient(transaction, chainId)
      : null,
  );
</script>

{#if party?.kind === "account"}
  {@const { address } = party}
  <!-- Network labels take precedence over verified primary names. -->
  {@const name = labelOf(chainId, address) ?? names?.get(address)?.name}
  <AppAnchor
    className={`row-party row-party--${name ? "named" : "account"} chain-link`}
    data-tooltip-id={name ? "main-tooltip" : undefined}
    data-tooltip-text={name ? `${name} · ${shortId(address)}` : undefined}
    href="/accounts/?key={address}">{name ?? shortId(address, size)}</AppAnchor
  >
{:else if party?.kind === "contract" && duskEvmRecipient}
  {@const href = duskEvmAddressUrl(duskEvmRecipient, chainId)}
  {@const short = formatEvmAddress(duskEvmRecipient, { short: true })}
  <span
    class="row-party row-party--evm"
    data-tooltip-id="main-tooltip"
    data-tooltip-text="{duskEvmRecipient} on DuskEVM"
    >{#if href}<Anchor
        aria-label="{duskEvmRecipient} on the DuskEVM explorer"
        className="row-party__evm-address chain-link"
        {href}>{short}</Anchor
      >{:else}<span class="row-party__evm-address">{short}</span>{/if}
    <span>on DuskEVM</span></span
  >
{:else if party?.kind === "contract"}
  {@const id = shortId(formatContractId(party.id), size)}
  {#snippet unnamed()}
    {#if contractWord}Contract {id}{:else}<span class="row-party__contract-id"
        >{id}</span
      >{/if}
  {/snippet}
  <span
    class="row-party row-party--contract"
    data-tooltip-id="main-tooltip"
    data-tooltip-text="Contract {party.id}"
  >
    {#await describeCall(party.id, "", chainId)}
      {@render unnamed()}
    {:then call}
      {#if call.name}{call.name}{:else}{@render unnamed()}{/if}
    {/await}
  </span>
{:else}
  <span class="row-party row-party--hidden">{party ? "Shielded" : "—"}</span>
{/if}
