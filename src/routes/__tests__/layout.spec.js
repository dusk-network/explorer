import { afterAll, afterEach, describe, expect, it, vi } from "vitest";
import { cleanup, render } from "@testing-library/svelte";
import { get } from "svelte/store";

import { apiNodeInfo, apiMarketData } from "#lib/mock-data/index.js";
import { duskAPI } from "#lib/services/index.js";
import { appStore } from "#lib/stores/index.js";

import MainLayout from "../+layout.svelte";

import "#lib/dusk/test-helpers/tooltip.js";

/*
 * Every page of a test network warns, at its top, that its DUSK has no
 * value.
 */
describe("Main layout", () => {
  const getNodeInfo = vi.spyOn(duskAPI, "getNodeInfo");

  afterEach(() => {
    cleanup();
    getNodeInfo.mockClear();
    appStore.setNodeInfo({ ...apiNodeInfo, chain_id: undefined });
  });

  afterAll(() => {
    getNodeInfo.mockRestore();
    vi.unstubAllGlobals();
  });

  /** @param {number} chainId The network the node says it is on */
  const renderOn = async (chainId) => {
    getNodeInfo.mockResolvedValue({ ...apiNodeInfo, chain_id: chainId });

    const rendered = render(MainLayout);

    await vi.waitFor(() =>
      expect(get(appStore).nodeInfo.chain_id).toBe(chainId),
    );

    return rendered;
  };

  it("preloads the map on hover for both home links", async () => {
    const { getAllByRole } = await renderOn(2);
    const links = getAllByRole("link", { name: /home/i });

    expect(links).toHaveLength(2);
    for (const link of links) {
      expect(link).toHaveAttribute("data-sveltekit-preload-code", "hover");
    }
  });

  it("keeps home-only map modules out of shared barrels", async () => {
    const [components, containers, stores] = await Promise.all([
      import("#lib/components/index.js"),
      import("#lib/containers/index.js"),
      import("#lib/stores/index.js"),
    ]);

    expect("WorldMap" in components).toBe(false);
    expect("StatisticsPanel" in containers).toBe(false);
    expect("nodeLocationStore" in stores).toBe(false);
  });

  it("warns in the header on test networks only", async () => {
    // Mainnet starts market polling as soon as the network is known.
    vi.stubGlobal("fetch", async () => Response.json(apiMarketData));
    // Before the node says which network it is on: no warning yet.
    const answer = Promise.withResolvers();

    getNodeInfo.mockReturnValueOnce(/** @type {any} */ (answer.promise));

    const before = render(MainLayout);

    await vi.waitFor(() => expect(getNodeInfo).toHaveBeenCalledOnce());

    expect(before.queryByRole("note")).toBeNull();

    answer.resolve({ ...apiNodeInfo, chain_id: 2 });

    await vi.waitFor(() =>
      expect(before.queryByRole("note")).toHaveTextContent(/no value/i),
    );
    cleanup();
    appStore.setNodeInfo({ ...apiNodeInfo, chain_id: undefined });

    // Testnet, a devnet and a local node.
    for (const chainId of [2, 3, 0]) {
      const { container, getByRole } = await renderOn(chainId);
      const note = getByRole("note");

      expect(note).toHaveTextContent(/no value/i);
      expect(container.querySelector("header")?.contains(note)).toBe(true);
      cleanup();
    }

    const { queryByRole } = await renderOn(1);

    expect(queryByRole("note")).toBeNull();
  });
});
