import { derived, get } from "svelte/store";

import { createPollingDataStore } from "@duskit/ui/svelte-stores";

import { isMainnet } from "#lib/network/index.js";
import { duskAPI } from "#lib/services/index.js";

import appStore from "./appStore";

const storeKey = "market-data";

/**
 * @param {"reading" | "storing"} action
 * @param {unknown} err
 */
const logStoreError = (action, err) =>
  console.error(`Error while ${action} market data: %s`, err);

/** @type {MarketDataStoreContent} */
const empty = { data: null, error: null, isLoading: false, lastUpdate: null };
const interval = get(appStore).marketDataFetchInterval;
const poll = createPollingDataStore(duskAPI.getMarketData, interval);
function load() {
  try {
    const raw = localStorage.getItem(storeKey);
    if (raw) {
      const { data, lastUpdate } = JSON.parse(raw);
      return { ...empty, data, lastUpdate: new Date(lastUpdate) };
    }
  } catch (error) {
    logStoreError("reading", error);
  }
  return empty;
}
const cached = typeof window === "undefined" ? empty : load();
/** @type {MarketDataStoreContent} */
let current = cached;
const marketDataStore = derived(
  poll,
  ({ data, error, isLoading }) => {
    if (data && data !== current.data) {
      const saved = { data, lastUpdate: new Date() };
      try {
        localStorage.setItem(storeKey, JSON.stringify(saved));
      } catch (err) {
        logStoreError("storing", err);
      }
      current = { ...saved, error: null, isLoading };
    } else {
      current = { ...current, error: error ?? current.error, isLoading };
    }
    return current;
  },
  cached,
);
function isDataStale() {
  const { error, isLoading, lastUpdate } = get(marketDataStore);

  return (
    !!lastUpdate &&
    (error !== null || (!isLoading && Date.now() > +lastUpdate + interval))
  );
}

/**
 * Test DUSK has no value: the store asks for market data, and gives what
 * it has, only once the node says it is on mainnet.
 */
const shownMarketData = derived(
  [marketDataStore, appStore],
  ([market, app]) => (isMainnet(app.nodeInfo) ? market : empty),
  empty,
);
let started = false;
appStore.subscribe(({ nodeInfo }) => {
  if (started || !isMainnet(nodeInfo)) return;
  started = true;
  const { lastUpdate } = cached;
  if (!lastUpdate || isDataStale()) poll.start();
  else setTimeout(poll.start, +lastUpdate + interval - Date.now());
});
/** @type {MarketDataStore} */
export default {
  isDataStale,
  subscribe: shownMarketData.subscribe,
};
