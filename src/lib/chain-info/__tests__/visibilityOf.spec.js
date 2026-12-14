import { describe, expect, it } from "vitest";

import {
  transaction as transfer,
  stake as STAKE_CONTRACT,
} from "#lib/mock-data/transactions.js";
import { saidOf } from "#lib/dusk/test-helpers/rows.js";
import { visibilityOf } from "..";
/*
 * Who sees what of a transaction, as its type's tooltip and its page say:
 * never a public part called hidden, or a hidden one public.
 */
describe("visibilityOf", () => {
  const shielded = { ...transfer, txtype: "Phoenix" };

  it("explains public transfers", () => {
    const { isPublic, label, seen } = visibilityOf(transfer);

    expect([isPublic, label]).toStrictEqual([true, "Public"]);
    expect(saidOf(seen)).toStrictEqual({
      hidden: "",
      public: expect.stringMatching(/sender.*receiver.*amount/i),
    });
  });

  it("distinguishes shielded calls from transfers", () => {
    const shieldedTransfer = visibilityOf(shielded);
    const withDeposit = visibilityOf({
      ...shielded,
      contract: STAKE_CONTRACT,
      deposit: 1_000_000_000_000,
    });
    const withoutDeposit = visibilityOf({
      ...shielded,
      contract: STAKE_CONTRACT,
      deposit: 0,
    });

    for (const { isPublic, label } of [
      shieldedTransfer,
      withDeposit,
      withoutDeposit,
    ]) {
      expect([isPublic, label]).toStrictEqual([false, "Shielded"]);
    }

    // A transfer: its sender, receiver and amount hidden, nothing public.
    expect(saidOf(shieldedTransfer.seen)).toStrictEqual({
      hidden: expect.stringMatching(/sender.*receiver.*amount/i),
      public: "",
    });

    // A call: its sender hidden, the contract it calls public, and the DUSK
    // it sends that contract when it sends some.
    for (const { seen } of [withDeposit, withoutDeposit]) {
      const said = saidOf(seen);

      expect(said.hidden).toMatch(/sender/i);
      expect(said.hidden).not.toMatch(/contract|DUSK/i);
      expect(said.public).toMatch(/contract/i);
    }
    expect(saidOf(withDeposit.seen).public).toMatch(/DUSK/);
    expect(withoutDeposit.seen).not.toMatch(/DUSK/);
  });
});
