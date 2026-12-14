<script>
  import { plainTypes } from "#lib/chain-info/index.js";
  import { describeCall } from "#lib/contracts/index.js";
  import { appStore } from "#lib/stores/index.js";

  /** @type {{data:Transaction, direction?:"in" | "out" | "self", nameContract?:boolean}} */
  let { data, direction, nameContract = true } = $props();

  /** @type {Record<"in" | "out" | "self", string>} */
  const directionWords = {
    in: "Received",
    out: "Sent",
    self: "Sent to itself",
  };

  const transferDirection = $derived(
    !data.contract && data.method === "transfer" ? direction : undefined,
  );

  // What the transaction did and the function a call ran, as main gives
  // them: a call's plain words, as "Claim rewards · withdraw", unless the
  // words already say it; else the contract's name, or "Contract call", and
  // the function, or the function alone where the row names the contract.
  const callLabel = $derived(
    data.contract
      ? describeCall(data.contract, data.method, $appStore.nodeInfo.chain_id)
          .then(
            ({ label, name }) =>
              label ?? (nameContract ? (name ?? "Contract call") : null) ?? "",
          )
          .catch(() => (nameContract ? "Contract call" : ""))
      : Promise.resolve(plainTypes.get(data.method) ?? data.method),
  );
</script>

{#if transferDirection}
  {directionWords[transferDirection]}
{:else}
  {#await callLabel then text}
    {#if text}
      {text}
    {/if}
    {#if data.contract && data.method && data.method.toLowerCase() !== text.toLowerCase()}
      {#if text}<span aria-hidden="true">·</span>{/if}
      <code class="tx-function">{data.method}</code>
    {:else if !text && data.contract}
      Contract call
    {/if}
  {/await}
{/if}
