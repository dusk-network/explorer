import { describe, expect, it } from "vitest";

import { STAKE_CONTRACT, TRANSFER_CONTRACT } from "#lib/network/index.js";
import {
  transaction as transfer,
  bridge,
  portal,
  pool,
} from "#lib/mock-data/transactions.js";
import { transactionKind } from "..";

describe("transactionKind", () => {
  // As the networks' files in @dusk-network/networks have them.
  const hub =
    "bae85f8c24730a5a19fbe3d3bd58248ac8c302b62fe414a8c640d8c0ed286b9e";
  /** @type {[string, string, number|undefined, string][]} */
  const kinds = [
    [bridge, "depositETHToWithValue", 2, "bridge"],
    [portal, "proveWithdrawalTransaction", 2, "bridge"],
    [bridge, "depositETHToWithValue", 1, "call"],
    [bridge, "depositETHToWithValue", undefined, "call"],
    [STAKE_CONTRACT, "stake", undefined, "staking"],
    [pool, "sozu_stake", 1, "staking"],
    [hub, "stake_activate", 2, "staking"],
    [pool, "sozu_stake", 2, "call"],
    [TRANSFER_CONTRACT, "convert", 2, "call"],
  ];
  it.each(kinds)(
    "classifies %s.%s on %s",
    (contract, method, chain, expected) => {
      expect(
        transactionKind({ ...transfer, contract, method, to: null }, chain),
      ).toBe(expected);
    },
  );
  it("distinguishes public and shielded transfers", () => {
    expect(transactionKind(transfer, 2)).toBe("transfer");
    expect(transactionKind({ ...transfer, txtype: "Phoenix" }, 2)).toBe(
      "shielded",
    );
  });
  it.each(["blob", "deploy"])("treats %s as a call", (method) =>
    expect(transactionKind({ ...transfer, method }, 2)).toBe("call"),
  );
});
