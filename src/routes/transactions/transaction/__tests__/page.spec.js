import { saysPending, saysConfirmed } from "#lib/dusk/test-helpers/pending.js";
import { afterAll, afterEach, describe, expect, it, vi } from "vitest";
import { cleanup, render } from "@testing-library/svelte";

import TransactionPage from "../+page.svelte";

const { id } = vi.hoisted(() => ({ id: "ab".repeat(32) }));

vi.mock("$app/state", async (importOriginal) => ({
  .../** @type {object} */ (await importOriginal()),
  page: {
    url: new URL(`http://localhost/transactions/transaction/?id=${id}`),
  },
}));

/*
 * A transaction the node holds in its mempool, not yet in a block.
 */
describe("Transaction page", () => {
  afterEach(() => {
    cleanup();
    vi.unstubAllGlobals();
  });

  afterAll(() => {
    vi.doUnmock("$app/state");
  });

  it("shows a pending banner without details", async () => {
    // No block has it, the mempool does.
    const fetch = vi
      .fn()
      .mockResolvedValueOnce(Response.json({ tx: null }))
      .mockResolvedValueOnce(Response.json({ mempoolTx: true }));

    vi.stubGlobal("fetch", fetch);

    const { container } = render(TransactionPage);

    await vi.waitFor(() =>
      expect(
        container.querySelector(".dusk-banner--variant--info"),
      ).not.toBeNull(),
    );

    const banner = /** @type {Element} */ (
      container.querySelector(".dusk-banner--variant--info")?.cloneNode(true)
    );

    const title = banner.querySelector(".dusk-banner__title");

    // Its state, in words: being processed.
    expect(saysPending(title?.textContent ?? "")).toBe(true);
    title?.remove();

    // And the node's words under it: waiting for a block, never confirmed.
    const body = banner.textContent?.replace(/\s+/g, " ").trim() ?? "";

    expect(body).toMatch(/\w/);
    expect(saysPending(body)).toBe(true);
    expect(saysConfirmed(body)).toBe(false);
    expect(container.querySelector(".tx-outcome")).toBeNull();
    expect(String(fetch.mock.calls[0][1]?.body)).toContain(id);
    expect(fetch).toHaveBeenCalledTimes(2);
  });
});
