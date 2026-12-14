import { bridge, portal, pool, relayer } from "#lib/mock-data/transactions.js";
import { describe, expect, it } from "vitest";
import { networks } from "@dusk-network/networks";

import { STAKE_CONTRACT, TRANSFER_CONTRACT } from "#lib/network/index.js";

import { describeCall } from "..";

describe("describeCall", () => {
  const duskDomainsStore =
    "33bd9ec8c70425f1a60c8a9e2fc860f15b822a3fcd2cf72b02b515a926de2b50";
  const unknown =
    "72883945ac1aa032000000000000000000000000000000000000000000000000";

  // Pin network-specific labels independently of network.display.labels below.
  /** @type {[string,string,number|undefined,string|null,string|null][]} */
  const cases = [
    [TRANSFER_CONTRACT, "convert", undefined, "Transfer contract", null],
    [STAKE_CONTRACT, "stake", undefined, "Stake contract", "Stake"],
    [STAKE_CONTRACT, "unstake", undefined, "Stake contract", "Unstake"],
    [STAKE_CONTRACT, "withdraw", undefined, "Stake contract", "Claim rewards"],
    [STAKE_CONTRACT, "toString", undefined, "Stake contract", null],
    [unknown, "register", undefined, null, null],
    [
      duskDomainsStore,
      "issue_reserved",
      1,
      "Dusk Domains",
      "Reserved name issued",
    ],
    [duskDomainsStore, "commit", 1, "Dusk Domains", null],
    [duskDomainsStore, "mutate_records", 1, "Dusk Domains", "Records changed"],
    [duskDomainsStore, "replace_records", 1, "Dusk Domains", "Records changed"],
    [
      bridge,
      "depositETHToWithValue",
      2,
      "DuskEVM bridge",
      "Deposit to DuskEVM",
    ],
    [
      portal,
      "proveWithdrawalTransaction",
      2,
      "DuskEVM bridge portal",
      "Prove withdrawal",
    ],
    [bridge, "depositETHToWithValue", 1, null, null],
    [bridge, "depositETHToWithValue", undefined, null, null],
    [pool, "sozu_stake", 1, "Sozu pool", "Liquid stake"],
    [pool, "stake_activate", 1, "Sozu pool", null],
    [pool, "sozu_stake", 2, null, null],
    [
      "2e4b8b46390c860282b765641fa94037812601bf777164d7b7f801a262206046",
      "submit",
      2,
      "DuskEVM transaction router",
      null,
    ],
    [
      "179f68303f0eb935660d52a52c2f104709d8b3b1d6f6525689d4d599695840c9",
      "registerBlobTxMeta",
      2,
      "DuskEVM transaction metadata",
      null,
    ],
    [relayer, "", 2, "Sozu relayer", null],
  ];
  it.each(cases)(
    "%s.%s on chain %s",
    async (id, method, chain, name, label) => {
      await expect(describeCall(id, method, chain)).resolves.toEqual({
        label,
        name,
      });
    },
  );
  it.each([2, 3, undefined])("omits mainnet names on %s", async (chain) => {
    await expect(
      describeCall(duskDomainsStore, "issue_reserved", chain),
    ).resolves.toEqual({ label: null, name: null });
  });
  it("uses each network’s contract labels", async () => {
    for (const network of Object.values(networks)) {
      const contracts = Object.entries(network.display.labels).filter(([id]) =>
        /^[0-9a-f]{64}$/.test(id),
      );

      expect(contracts.length).toBeGreaterThan(1);

      for (const [id, label] of contracts) {
        await expect(
          describeCall(id, "", network.chainId),
        ).resolves.toMatchObject({ name: label });
      }
    }
  });
});
