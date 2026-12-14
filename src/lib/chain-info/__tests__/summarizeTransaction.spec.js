import { describe, expect, it } from "vitest";

import { transaction as transfer, stake } from "#lib/mock-data/transactions.js";
import { accountsOf, summarizeTransaction } from "..";
describe("summarizeTransaction", () => {
  const from = { address: transfer.from, kind: "account" };
  const to = { address: transfer.to, kind: "account" };
  const contract = { id: stake, kind: "contract" };
  const hidden = { kind: "shielded" };
  const shielded = {
    amount: undefined,
    from: undefined,
    to: undefined,
    txtype: "Phoenix",
  };
  const self = { to: null };
  const call = { contract: stake, amount: 0, to: undefined };
  const value = { kind: "value", lux: transfer.amount };
  const zero = { kind: "value", lux: 0 };
  // The node omits the receiver of a self-transfer. A call with no
  // value goes to its contract, even if a receiver was supplied.
  it.each([
    [{}, from, to, value],
    [self, from, from, value],
    [{ ...self, amount: 0 }, from, from, zero],
    [{ ...self, contract: stake, deposit: 5 }, from, from, value],
    [{ ...call, ...self }, from, contract, zero],
    [
      { ...call, deposit: 1e12 },
      from,
      contract,
      { kind: "deposit", lux: 1e12 },
    ],
    [{ ...call, deposit: 0 }, from, contract, zero],
    [
      { ...call, to: transfer.to, deposit: 7, method: "stake" },
      from,
      contract,
      { kind: "deposit", lux: 7 },
    ],
    [{ ...self, amount: 0, method: "deploy" }, from, null, zero],
    [shielded, hidden, hidden, hidden],
    [
      { ...shielded, contract: stake, deposit: 5 },
      hidden,
      contract,
      { kind: "deposit", lux: 5 },
    ],
  ])("summarizes %j", (overrides, from, to, amount) => {
    expect(summarizeTransaction({ ...transfer, ...overrides })).toStrictEqual({
      from,
      to,
      amount,
    });
  });
  it("deduplicates visible accounts", () => {
    const back = { ...transfer, from: transfer.to ?? "", to: transfer.from };

    expect(accountsOf([transfer, back])).toStrictEqual([
      transfer.from,
      transfer.to,
    ]);
  });

  it("omits receivers replaced by contracts", () => {
    const call = { ...transfer, amount: 0, contract: stake, deposit: 7 };

    expect(accountsOf([call])).toStrictEqual([transfer.from]);
  });
});
