<script>
  import {
    mdiArrowBottomLeft,
    mdiArrowTopRight,
    mdiCodeBraces,
    mdiEyeOffOutline,
    mdiLayersOutline,
    mdiSwapHorizontal,
    mdiSync,
  } from "@mdi/js";

  import { Icon } from "@duskit/components";
  import { transactionKind } from "#lib/contracts/index.js";
  import { appStore } from "#lib/stores/index.js";
  /** @type {{transaction:Transaction, direction?:"in" | "out" | "self"}} */
  let { transaction, direction } = $props();

  /**
   * The icon of each kind of transaction: what it did, never who it was
   * with, as in the web wallet's History.
   *
   * @type {Record<import("#lib/contracts/transactionKind.js").TransactionKind, string>}
   */
  const ICONS = {
    bridge: mdiSwapHorizontal,
    call: mdiCodeBraces,
    shielded: mdiEyeOffOutline,
    staking: mdiLayersOutline,
    transfer: mdiArrowTopRight,
  };

  const kind = $derived(
    transactionKind(transaction, $appStore.nodeInfo.chain_id),
  );
  const path = $derived(
    kind === "transfer" && direction === "in"
      ? mdiArrowBottomLeft
      : kind === "transfer" && direction === "self"
        ? mdiSync
        : ICONS[kind],
  );
</script>

<span aria-hidden="true" class="row-icon"><Icon {path} /></span>
