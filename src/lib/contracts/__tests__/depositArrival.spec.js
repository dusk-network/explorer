import {
  deposit,
  recipient,
  arrival,
  payment,
} from "#lib/mock-data/transactions.js";
import { describe, expect, it, vi } from "vitest";
import { parseJsonExact } from "@dusk-network/primitives";
import { encodeDepositArgs } from "@dusk-network/protocols/duskevm";

import { findDepositArrival } from "..";

describe("findDepositArrival", () => {
  /**
   * A deposit to DuskEVM on testnet, in a block of 06:39:09 UTC, as the
   * explorer reads it from the node: its amount past 2^53 LUX as the
   * digits the node wrote.
   *
   * @param {bigint} lux
   */
  const depositOf = (lux) => ({
    ...deposit,
    deposit: /** @type {NodeInteger} */ (parseJsonExact(String(lux))),
    payload: {
      call: {
        fn_args: Buffer.from(
          encodeDepositArgs({
            amountLux: lux,
            minGasLimit: 200_000,
            to: recipient,
          }),
        ).toString("base64"),
      },
    },
  });
  /** @param {object|null} next @param {string} [wei] */
  const explorer = (next, wei) => vi.fn(async () => payment(next, wei));
  it("links a payment only if the page reaches the deposit", async () => {
    // A year later.
    const now = deposit.date.getTime() + 365 * 86_400_000;
    const last = explorer(null);

    await expect(
      findDepositArrival(deposit, recipient, 2, { fetch: last, now }),
    ).resolves.toBe(arrival);
    expect(last).toHaveBeenCalledOnce();

    // A first page that doesn't reach back to the deposit links nothing.
    const more = explorer({ block_number: 1, index: 0, items_count: 50 });

    await expect(
      findDepositArrival(deposit, recipient, 2, { fetch: more, now }),
    ).resolves.toBeNull();
    expect(more).toHaveBeenCalledOnce();
  });

  it("matches payments above the safe LUX range", async () => {
    // 10,000,000 DUSK: past Number.MAX_SAFE_INTEGER LUX.
    const lux = 10_000_000n * 1_000_000_000n;
    const fetch = explorer(null, String(lux * 1_000_000_000n));

    await expect(
      findDepositArrival(depositOf(lux), recipient, 2, { fetch }),
    ).resolves.toBe(arrival);
  });
});
