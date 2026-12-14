import { afterAll, beforeEach, describe, expect, it, vi } from "vitest";
import { get } from "svelte/store";
import { apiNodeInfo } from "#lib/mock-data/index.js";

describe("appStore", () => {
  const initialNodeInfo = {
    bootstrapping_nodes: [],
    chain_id: undefined,
    kadcast_address: "",
    version: "",
    version_build: "",
  };
  const originalTouchStart = window.ontouchstart;
  const originalMaxTouchPoints = navigator.maxTouchPoints;

  delete window.ontouchstart;

  Object.defineProperty(navigator, "maxTouchPoints", {
    value: 0,
    writable: true,
  });

  beforeEach(() => {
    vi.resetModules();
  });

  afterAll(() => {
    window.ontouchstart = originalTouchStart;

    Object.defineProperty(navigator, "maxTouchPoints", {
      value: originalMaxTouchPoints,
      writable: false,
    });
  });

  it("exposes read-only app settings", async () => {
    const { appStore } = await import("..");
    const { env } = import.meta;

    expect(appStore).toHaveProperty("subscribe", expect.any(Function));
    expect(appStore).not.toHaveProperty("set");
    expect(get(appStore)).toStrictEqual({
      blocksListEntries: Number(env.VITE_BLOCKS_LIST_ENTRIES),
      chainInfoEntries: Number(env.VITE_CHAIN_INFO_ENTRIES),
      darkMode: false,
      fetchInterval: Number(env.VITE_REFETCH_INTERVAL),
      hasTouchSupport: false,
      isSmallScreen: false,
      marketDataFetchInterval: Number(env.VITE_MARKET_DATA_REFETCH_INTERVAL),
      nodeInfo: initialNodeInfo,
      provisionersFetchInterval: Number(env.VITE_PROVISIONERS_REFETCH_INTERVAL),
      transactionsListEntries: Number(env.VITE_TRANSACTIONS_LIST_ENTRIES),
    });
  });

  it("falls back to the default polling intervals and page sizes", async () => {
    for (const key of [
      "REFETCH_INTERVAL",
      "MARKET_DATA_REFETCH_INTERVAL",
      "PROVISIONERS_REFETCH_INTERVAL",
      "BLOCKS_LIST_ENTRIES",
      "CHAIN_INFO_ENTRIES",
      "TRANSACTIONS_LIST_ENTRIES",
    ])
      vi.stubEnv("VITE_" + key, "");
    const { appStore } = await import("..");
    expect(get(appStore)).toMatchObject({
      fetchInterval: 10000,
      marketDataFetchInterval: 120000,
      provisionersFetchInterval: 30000,
      blocksListEntries: 100,
      chainInfoEntries: 15,
      transactionsListEntries: 25,
    });
    vi.unstubAllEnvs();
  });
  it("updates node information", async () => {
    const { appStore } = await import("..");

    expect(get(appStore).nodeInfo).toStrictEqual(initialNodeInfo);

    appStore.setNodeInfo(apiNodeInfo);
    expect(get(appStore).nodeInfo).toStrictEqual(apiNodeInfo);
  });
});
