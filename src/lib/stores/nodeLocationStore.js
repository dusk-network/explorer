import { createDataStore } from "@duskit/ui/svelte-stores";
import { duskAPI } from "#lib/services/index.js";

const locationsDataStore = createDataStore(duskAPI.getNodeLocations);
let started = false;

/** @type {NodeLocationStore} */
export default {
  subscribe(run, invalidate) {
    if (!started) {
      started = true;
      locationsDataStore.getData();
    }

    return locationsDataStore.subscribe(run, invalidate);
  },
};
