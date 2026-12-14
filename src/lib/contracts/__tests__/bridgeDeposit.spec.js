import { deposit } from "#lib/mock-data/transactions.js";
import { describe, expect, it } from "vitest";

import { bridgeDepositRecipient } from "..";

describe("bridgeDepositRecipient", () => {
  it("preserves the recipient checksum", () => {
    expect(bridgeDepositRecipient(deposit, 2)).toBe(
      "0x5A3d8e1B7c2f4A6b9e0D1C3f5A7b9C2D4e6F8a01",
    );
  });

  it.each([undefined, 1])("ignores deposits on network %s", (id) =>
    expect(bridgeDepositRecipient(deposit, id)).toBeNull(),
  );
  it.each([
    { deposit: 400_000_000 },
    { amount: 1 },
    { payload: { call: { fn_args: "not base64!" } } },
  ])("rejects mismatched deposit %j", (changes) =>
    expect(bridgeDepositRecipient({ ...deposit, ...changes }, 2)).toBeNull(),
  );
});
