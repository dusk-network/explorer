import { writable } from "svelte/store";
import { browser } from "$app/env";

const maxWidthMediaQuery = globalThis.window?.matchMedia("(max-width: 1024px)");
const env = import.meta.env;
/** @type {AppStoreContent} */
const initialState = {
  darkMode:
    browser && window.matchMedia("(prefers-color-scheme: dark)").matches,
  blocksListEntries: Number(env.VITE_BLOCKS_LIST_ENTRIES) || 100,
  chainInfoEntries: Number(env.VITE_CHAIN_INFO_ENTRIES) || 15,
  fetchInterval: Number(env.VITE_REFETCH_INTERVAL) || 10000,
  hasTouchSupport:
    !!globalThis.window &&
    ("ontouchstart" in window || navigator.maxTouchPoints > 0),
  isSmallScreen: maxWidthMediaQuery?.matches ?? false,
  marketDataFetchInterval:
    Number(env.VITE_MARKET_DATA_REFETCH_INTERVAL) || 120000,
  nodeInfo: {
    bootstrapping_nodes: [],
    chain_id: undefined,
    kadcast_address: "",
    version: "",
    version_build: "",
  },
  provisionersFetchInterval: Number(
    env.VITE_PROVISIONERS_REFETCH_INTERVAL || 30000,
  ),
  transactionsListEntries: Number(env.VITE_TRANSACTIONS_LIST_ENTRIES || 25),
};
const { subscribe, update } = writable(initialState);
maxWidthMediaQuery?.addEventListener("change", ({ matches }) =>
  update((state) => ({ ...state, isSmallScreen: matches })),
);
/** @type {AppStore} */
export default {
  subscribe,
  setNodeInfo: (nodeInfo) => update((state) => ({ ...state, nodeInfo })),
};
