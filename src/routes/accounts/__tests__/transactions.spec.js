import "#lib/dusk/test-helpers/account.js";
import { sent, received, key } from "#lib/dusk/test-helpers/transfers.js";
import { paging } from "#lib/dusk/test-helpers/paging.js";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { cleanup, render } from "@testing-library/svelte";

import { createFakeNode } from "#lib/mock-data/fakeNode.js";

import AccountPage from "../+page.svelte";

describe("Account page, its transactions", () => {
  const newestFirst = [...sent, ...received]
    .sort((a, b) => b.height - a.height)
    .map((entry) => entry.origin);

  /** @type {ReturnType<typeof createFakeNode>} */
  let node;

  beforeEach(() => {
    node = createFakeNode({
      history: new Map([[key, { received, sent }]]),
      tip: 4_736_000,
    });
    vi.stubGlobal("fetch", node.fetch);
  });

  afterEach(() => {
    cleanup();
    vi.unstubAllGlobals();
  });

  /** The IDs of the transactions the node was asked for, request by request. */
  const asked = () =>
    node
      .requests("tx")
      .map((request) =>
        [...request.body.matchAll(/tx\(hash: "([0-9a-f]{64})"\)/g)].map(
          ([, id]) => id,
        ),
      );

  it("pages newest first on demand", async () => {
    const { container } = render(AccountPage);
    const { shown, showMore, more } = paging(container);
    await vi.waitFor(() => expect(shown()).toHaveLength(15), { timeout: 5000 });

    // One read of the history, and only the first page's transactions.
    expect(shown()).toStrictEqual(newestFirst.slice(0, 15));
    expect(node.requests("moonlightHistory")).toHaveLength(1);
    expect(node.requests("fullMoonlightHistory")).toHaveLength(0);
    expect(asked()).toStrictEqual([newestFirst.slice(0, 25)]);

    // Past the first page, the next one.
    await more(30);
    expect(asked()).toHaveLength(2);

    await more(45);
    await more(58);

    // All of them, newest first, each once, and how many once all are there.
    expect(shown()).toStrictEqual(newestFirst);
    expect(asked().flat()).toStrictEqual(newestFirst);
    expect(node.requests("moonlightHistory")).toHaveLength(1);
    // With all of them there, how many, and no more to ask for.
    expect(container.querySelector(".card-footer")).toHaveTextContent(
      /^58 of 58$/,
    );
    expect(showMore()).toBeNull();
  }, 15000);
});
