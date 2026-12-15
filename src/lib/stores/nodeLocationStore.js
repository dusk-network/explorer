import { createDataStore } from "@duskit/ui/svelte-stores";
import { duskAPI } from "#lib/services/index.js";

const locationsDataStore = createDataStore(duskAPI.getNodeLocations);
locationsDataStore.getData();

/** @type {NodeLocationStore} */
export default {
  subscribe: locationsDataStore.subscribe,
};
