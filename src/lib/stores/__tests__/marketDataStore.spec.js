import { afterAll, afterEach, beforeEach, expect, it, vi } from "vitest";
import { get } from "svelte/store";

import { rejectAfter, resolveAfter } from "@duskit/ui/promise";
import { duskAPI } from "#lib/services/index.js";

/**
 * We don't import from "..", because we don't want
 * marketDataStore to be imported and start running
 */
import appStore from "../appStore";

const { fakeMarketDataA, settleTime } = vi.hoisted(() => ({
  fakeMarketDataA: { data: "A" },
  settleTime: 1000,
}));

vi.mock("svelte/store", async (importOriginal) => {
  /** @type {import("svelte/store")} */
  const original = await importOriginal();

  return {
    ...original,
    get: vi.fn((store) => original.get(store)),
  };
});

vi.mock("#lib/services/index.js", async (importOriginal) => ({
  .../** @type {import("#lib/services/index.js")} */ (await importOriginal()),
  duskAPI: {
    getMarketData: vi.fn(async () => resolveAfter(settleTime, fakeMarketDataA)),
  },
}));

/**
 * The store as a page gets it, fresh, with what the node said of its
 * network: mainnet unless told otherwise.
 *
 * @param {Partial<NodeInfo>} [nodeInfo]
 * @returns {Promise<MarketDataStore>}
 */
async function importStore(nodeInfo = { chain_id: 1 }) {
  const { default: freshAppStore } = await import("../appStore");

  freshAppStore.setNodeInfo({ ...get(freshAppStore).nodeInfo, ...nodeInfo });

  return (await import("../marketDataStore")).default;
}

const interval = get(appStore).marketDataFetchInterval;
const empty = { data: null, error: null, isLoading: false, lastUpdate: null };
const advance = vi.advanceTimersByTimeAsync;
const read = vi.mocked(duskAPI.getMarketData);
const key = "market-data";
const error = new Error("offline");
/** @param {number} age */
function cache(age) {
  const entry = { data: "C", lastUpdate: new Date(Date.now() - age) };
  localStorage.setItem(key, JSON.stringify(entry));
  return entry;
}

beforeEach(() => {
  vi.useFakeTimers();
  vi.resetModules();
  vi.clearAllTimers();
  read.mockClear();
  localStorage.clear();
});
afterEach(() => {
  vi.useRealTimers();
  vi.restoreAllMocks();
});
afterAll(() => {
  vi.doUnmock("#lib/services/index.js");
  vi.doUnmock("svelte/store");
});

it.each([true, false])(
  "polls until an error and persists new data (second succeeds: %s)",
  async (success) => {
    const store = await importStore();
    const next = /** @type {any} */ ({ data: "B" });
    read.mockImplementationOnce(() =>
      success ? resolveAfter(settleTime, next) : rejectAfter(settleTime, error),
    );
    expect(read).toHaveBeenCalledOnce();
    expect(get(store)).toStrictEqual({ ...empty, isLoading: true });
    await advance(settleTime);
    const saved = { data: fakeMarketDataA, lastUpdate: new Date() };
    const first = { ...empty, ...saved };
    expect(get(store)).toStrictEqual(first);
    expect(localStorage.getItem(key)).toBe(JSON.stringify(saved));
    await advance(interval);
    expect(read).toHaveBeenCalledTimes(2);
    expect(get(store)).toStrictEqual({ ...first, isLoading: true });
    await advance(settleTime);
    if (success) {
      expect(get(store)).toStrictEqual({
        ...empty,
        data: next,
        lastUpdate: new Date(),
      });
      await advance(interval + settleTime);
      expect(read).toHaveBeenCalledTimes(3);
      expect(get(store)).toStrictEqual({ ...first, lastUpdate: new Date() });
    } else {
      expect(get(store)).toStrictEqual({ ...first, error });
      await advance(interval * 10);
      expect(read).toHaveBeenCalledTimes(2);
    }
  },
);

it("hides cached data and skips polling off mainnet", async () => {
  cache(0);
  const store = await importStore({ chain_id: 2 });
  await advance(3 * interval);
  expect(read).not.toHaveBeenCalled();
  expect(get(store)).toStrictEqual(empty);
});
it("waits for the node to identify mainnet", async () => {
  const store = await importStore({});
  await advance(interval);
  expect(read).not.toHaveBeenCalled();
  expect(get(store)).toStrictEqual(empty);
  await importStore();
  expect(read).toHaveBeenCalledOnce();
  await advance(settleTime);
  expect(get(store)).toStrictEqual({
    ...empty,
    data: fakeMarketDataA,
    lastUpdate: new Date(),
  });
});

it("checks age only for a settled read, and treats errors with saved data as stale", async () => {
  const store = await importStore();
  const fresh = { ...empty, data: fakeMarketDataA, lastUpdate: new Date() };
  const old = { ...fresh, lastUpdate: new Date(Date.now() - interval - 1) };
  const failed = { ...fresh, error };
  for (const [snapshot, stale] of [
    [empty, false],
    [{ ...empty, isLoading: true }, false],
    [{ ...fresh, isLoading: true }, false],
    [{ ...old, isLoading: true }, false],
    [failed, true],
    [{ ...failed, isLoading: true }, true],
    [{ ...failed, lastUpdate: null }, false],
    [fresh, false],
    [old, true],
    [{ ...fresh, lastUpdate: new Date(Date.now() - interval) }, false],
  ]) {
    vi.mocked(get).mockReturnValueOnce(snapshot);
    expect(store.isDataStale()).toBe(stale);
  }
});

it.each([0, interval / 2, interval + 1])(
  "uses cached data aged %i ms and waits only until due",
  async (age) => {
    const saved = cache(age);
    const store = await importStore();
    if (age < interval) {
      expect(get(store)).toStrictEqual({ ...empty, ...saved });
      expect(read).not.toHaveBeenCalled();
      await advance(interval - age - 1);
      expect(read).not.toHaveBeenCalled();
      await advance(1);
    }
    expect(read).toHaveBeenCalledOnce();
    await advance(settleTime + interval);
    expect(read).toHaveBeenCalledTimes(2);
  },
);

it("logs a corrupt cache and starts normally", async () => {
  localStorage.setItem(key, "{");
  const log = vi.spyOn(console, "error").mockImplementation(() => {});
  const store = await importStore();
  expect(log).toHaveBeenCalledOnce();
  expect(get(store)).toStrictEqual({ ...empty, isLoading: true });
});

it("never saves a failed read", async () => {
  read.mockImplementationOnce(() => rejectAfter(settleTime, error));
  const store = await importStore();
  await advance(settleTime);
  expect(get(store)).toStrictEqual({ ...empty, error });
  expect(localStorage.getItem(key)).toBeNull();
});

it("logs failed writes and continues polling", async () => {
  const log = vi.spyOn(console, "error").mockImplementation(() => {});
  const write = vi
    .spyOn(Storage.prototype, "setItem")
    .mockImplementation(() => {
      throw error;
    });
  const store = await importStore();
  await advance(settleTime);
  get(store); // The derived store persists when a subscriber reads it.
  expect(write).toHaveBeenCalledOnce();
  expect(localStorage.getItem(key)).toBeNull();
  expect(get(store)).toStrictEqual({
    ...empty,
    data: fakeMarketDataA,
    lastUpdate: new Date(),
  });
  expect(log).toHaveBeenCalledOnce();
  await advance(interval);
  expect(read).toHaveBeenCalledTimes(2);
});

it("round-trips the saved price and timestamp through a fresh store", async () => {
  const store = await importStore();
  await advance(settleTime);
  const saved = { data: fakeMarketDataA, lastUpdate: new Date() };
  expect(get(store)).toStrictEqual({ ...empty, ...saved });
  expect(localStorage.getItem(key)).toBe(JSON.stringify(saved));
  vi.resetModules();
  expect(get(await importStore())).toStrictEqual({ ...empty, ...saved });
});
