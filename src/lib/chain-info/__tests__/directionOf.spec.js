import { describe, expect, it } from "vitest";

import {
  transaction as transfer,
  sender,
  receiver,
} from "#lib/mock-data/transactions.js";
import { directionOf, amountSign, summarizeTransaction } from "..";
describe("directionOf", () => {
  const summary = summarizeTransaction(transfer);
  it("identifies transfers relative to an account", () => {
    expect(directionOf(summary, sender)).toBe("out");
    expect(directionOf(summary, receiver)).toBe("in");
    // The node leaves the receiver out when it is the sender.
    expect(
      directionOf(summarizeTransaction({ ...transfer, to: null }), sender),
    ).toBe("self");
  });

  it("omits direction for unrelated accounts", () => {
    expect(directionOf(summary, undefined)).toBeUndefined();
    expect(directionOf(summary, "someone else")).toBeUndefined();
  });
});

it.each(
  /** @type {const} */ ([
    ["in", 1, false, "+"],
    ["out", 1, false, "−"],
    ["self", 1, false, ""],
    [undefined, 1, false, ""],
    ["out", 0, false, ""],
    ["in", 1, true, ""],
  ]),
)("signs %s amount %i (failed %s)", (direction, lux, failed, sign) =>
  expect(amountSign(direction, lux, failed)).toBe(sign),
);
