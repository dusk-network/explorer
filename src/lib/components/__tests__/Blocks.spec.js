import { afterEach, describe, expect, it } from "vitest";
import { act, cleanup, render } from "@testing-library/svelte";

import { gqlBlock, gqlBlocks } from "#lib/mock-data/index.js";
import { transformBlock } from "#lib/chain-info/index.js";
import figure from "#lib/dusk/test-helpers/figure.js";

import { ActivityCard, Blocks } from "..";

/*
 * A table of blocks: the figures each row gives, whatever its words.
 */
describe("Blocks Table", () => {
  afterEach(cleanup);

  it("shows exact reward, fees and gas utilization", () => {
    // Two transactions, 580,718 gas of 5,000,000,000, and 580,718 LUX in fees.
    const busy = transformBlock(gqlBlock.block);
    const empty = transformBlock(gqlBlocks.blocks[0]);
    const { container } = render(Blocks, {
      props: { data: [busy, empty] },
    });
    const [busyRow, emptyRow] = container.querySelectorAll("tbody tr");
    const [full, fees] = busyRow.querySelectorAll(".block__line");

    // The unit is the reward column's; its cells give the number.
    expect(container.querySelectorAll("thead th")[3]).toHaveTextContent(
      /^Reward \(DUSK\)$/,
    );
    for (const row of [busyRow, emptyRow]) {
      expect(row.querySelector(".row-amount")).toHaveTextContent(/^16$/);
      expect(row.querySelector(".row-amount [title]")).toHaveAttribute(
        "title",
        "16 DUSK",
      );
    }
    expect(full).toHaveTextContent(/^0\.01%/);
    expect(full).toHaveAttribute(
      "title",
      expect.stringMatching(
        new RegExp(`^${figure("580,718")}\\D+${figure("5,000,000,000")}\\D*$`),
      ),
    );
    expect(fees).toHaveTextContent(/^\+ ?0\.00058 fees$/);
    expect(fees).toHaveAttribute("title", "0.000580718 DUSK");
    expect(emptyRow.querySelectorAll(".block__line")).toHaveLength(0);
  });
  const block = transformBlock(gqlBlock.block);
  it("switches between scoped table headers and linked phone rows", async () => {
    const { container } = render(ActivityCard, {
      blocks: [block],
      error: null,
      loading: false,
    });
    for (const width of [1440, 768, 390, 1440]) {
      await act(() => {
        window.dispatchEvent(
          new CustomEvent("DuskMediaQueryMatchesChange", {
            detail: { media: "(max-width: 1024px)", matches: width <= 1024 },
          }),
        );
      });
      expect(container.querySelectorAll("th[scope=col]")).toHaveLength(
        width === 1440 ? 4 : 0,
      );
      expect(container.querySelectorAll(".block-row")).toHaveLength(
        width === 1440 ? 0 : 1,
      );
      expect(container.querySelector("a[href*='block?id=']")).toHaveAttribute(
        "href",
        `/some-base-path/blocks/block?id=${block.header.hash}`,
      );
    }
  });

  /**
   * The lines under the reward that give a figure in DUSK.
   *
   * @param {HTMLElement} container
   */
  const feesOf = (container) =>
    Array.from(container.querySelectorAll(".block-row__end .row-line"))
      .map((line) => line.textContent?.replace(/\s+/g, " ").trim())
      .filter((line) => line?.includes("DUSK"));

  it("links the generator and shows mobile reward and fees", async () => {
    const { container, rerender } = render(Blocks, {
      data: [block],
      mobile: true,
    });

    expect(container.querySelector(".row-amount")).toHaveTextContent(
      /^16 DUSK$/,
    );
    expect(container.querySelector(".row-amount [title]")).toHaveAttribute(
      "title",
      "16 DUSK",
    );
    // Two transactions, which paid 580,718 LUX in fees.
    expect(feesOf(container)).toStrictEqual([
      expect.stringMatching(/^\+ ?0\.00058 DUSK\b/),
    ]);
    expect(container.querySelector(".row-party")).toHaveAttribute(
      "href",
      `/some-base-path/accounts/?key=${block.header.generator}`,
    );

    // No fees, and the home page's short row: no fee line.
    await rerender({
      data: [{ ...block, header: { ...block.header, feespaid: 0 } }],
    });

    expect(feesOf(container)).toStrictEqual([]);

    await rerender({ brief: true, data: [block], mobile: true });

    expect(feesOf(container)).toStrictEqual([]);
  });
});
