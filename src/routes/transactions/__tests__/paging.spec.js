import { paging } from "#lib/dusk/test-helpers/paging.js";
import { afterAll, afterEach, describe, expect, it, vi } from "vitest";
import { cleanup, render } from "@testing-library/svelte";

import { createFakeNode } from "#lib/mock-data/fakeNode.js";

import Transactions from "../+page.svelte";

// No new block comes while the list is read.
vi.mock("#lib/stores/index.js", async (importOriginal) => {
  /** @type {import("#lib/stores/index.js")} */
  const original = await importOriginal();
  const { writable } = await import("svelte/store");

  return {
    ...original,
    chainHeadStore: writable({ error: null, head: null }),
  };
});

vi.mock("#lib/dusk-domains/index.js", async (importOriginal) => ({
  .../** @type {object} */ (await importOriginal()),
  getPrimaryNames: vi.fn().mockResolvedValue(new Map()),
}));

describe("Transactions page, a page at a time", () => {
  afterEach(() => {
    cleanup();
    vi.unstubAllGlobals();
  });

  afterAll(() => {
    vi.doUnmock("#lib/stores/index.js");
    vi.doUnmock("#lib/dusk-domains/index.js");
  });

  it("pages past the first 25 without gaps or duplicates", async () => {
    // A transaction in every third block of the last 300.
    const tip = 1_000_000;
    const node = createFakeNode({
      tip,
      transactions: Array.from({ length: 100 }, (_, n) => tip - n * 3),
    });

    vi.stubGlobal("fetch", node.fetch);

    const { container } = render(Transactions);
    const { shown, more } = paging(container);
    const newestFirst = async (/** @type {number} */ count) => {
      const answer = await node.fetch("https://node/on/graphql/query", {
        body: `query { transactions(last: ${count}) { id } }`,
        method: "POST",
      });

      return (await answer.json()).transactions.map(
        (/** @type {{ id: string }} */ t) => t.id,
      );
    };
    const reads = () =>
      node
        .requests("/on/graphql/query")
        .filter(
          (r) =>
            r.fields.includes("transactions") || r.fields.includes("blockTxs"),
        );

    await vi.waitFor(() => expect(shown()).toHaveLength(15), { timeout: 5000 });
    expect(
      reads().map((r) => r.body.match(/transactions\(last: \d+\)/)?.[0]),
    ).toStrictEqual(["transactions(last: 25)"]);

    // Past the 25 read, the ones under them.
    await more(30);
    await more(45);
    await more(60);

    // One read of the latest, then of older blocks only, which brought
    // enough for the next page too: none read twice.
    expect(reads().map((r) => r.fields)).toStrictEqual([
      ["transactions"],
      ["blockTxs"],
    ]);
    expect(shown()).toStrictEqual(await newestFirst(60));
  }, 15000);
});
