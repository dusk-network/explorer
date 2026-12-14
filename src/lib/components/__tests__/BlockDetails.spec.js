import { words, valueOf } from "#lib/dusk/test-helpers/rows.js";
import { afterEach, describe, expect, it } from "vitest";
import { cleanup, render } from "@testing-library/svelte";

import { gqlBlock } from "#lib/mock-data/index.js";
import { transformBlock } from "#lib/chain-info/index.js";

import { BlockDetails } from "..";

describe("Block Details", () => {
  const data = transformBlock(gqlBlock.block);

  afterEach(cleanup);

  it("rounds average gas price to 0.01 LUX", () => {
    const { container } = render(BlockDetails, {
      data: {
        ...data,
        transactions: {
          ...data.transactions,
          stats: { ...data.transactions.stats, averageGasPrice: 1.23456789 },
        },
      },
      error: null,
      loading: false,
      payload: "",
    });

    expect(valueOf(container, /average gas price/i)).toBe("1.23 LUX");
  });

  it("shows height, UTC time and transaction count", () => {
    const { container } = render(BlockDetails, {
      data,
      error: null,
      loading: false,
      payload: "",
    });

    // What people read, screenshot and share: never the height alone.
    expect(words(container.querySelector(".block-summary-text"))).toBe(
      "Block 495,868",
    );
    // The tests run in UTC: block 495,868 was made at 1713298022.
    expect(words(container.querySelector(".block-summary-meta"))).toBe(
      "16 Apr 2024, 8:07:02 PM UTC · 2 transactions",
    );
  });
});
