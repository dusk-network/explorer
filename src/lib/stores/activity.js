import { onMount } from "svelte";
import { get } from "svelte/store";
import { createFollowingDataStore } from "#lib/dusk/svelte-stores/index.js";
import { appStore, chainHeadStore } from "#lib/stores/index.js";
/** Follow a list while its page is mounted. Retry keeps the requested page size.
 * @param {(amount:number)=>Promise<unknown>} read
 * @param {"chainInfoEntries"|"blocksListEntries"|"transactionsListEntries"} size
 */
export default function activity(read, size) {
  const source = createFollowingDataStore(read, chainHeadStore);
  const step = get(appStore)[size];
  let amount = step;
  const retry = () => source.start(amount);
  onMount(() => {
    retry();
    return source.stop;
  });
  return {
    subscribe: source.subscribe,
    retry,
    more() {
      amount += step;
      retry();
    },
    get amount() {
      return amount;
    },
  };
}
