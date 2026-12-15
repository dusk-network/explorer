import { createDataStore } from "@duskit/ui/svelte-stores";

/**
 * A data store read again each time the chain has a new newest block,
 * rather than on a timer: once on `start`, then once for each new block
 * `head` gives, one read at a time, a block that comes during a read making
 * one more read after it. A read that fails stops it, until it is started
 * again, as a retry does.
 *
 * @param {(...args: any) => Promise<any>} dataRetriever
 * @param {import("svelte/store").Readable<{ head: { hash: string } | null }>} head
 * @returns {ReturnType<typeof import("@duskit/ui/svelte-stores").createPollingDataStore<(...args: any) => Promise<any>>>}
 */
const createFollowingDataStore = (dataRetriever, head) => {
  const dataStore = createDataStore(dataRetriever);

  /** @type {(()=>void)|undefined} */
  let unsubscribe;
  let run = 0;
  function stop() {
    run++;
    unsubscribe?.();
    unsubscribe = undefined;
  }

  /** @type {(...args: Parameters<dataRetriever>)=>void} */
  function start(...args) {
    stop();
    const mine = run;
    let busy = false;
    let again = false;
    async function read() {
      if (busy) {
        again = true;
        return;
      }
      busy = true;
      do {
        again = false;
        const { error } = await dataStore.getData(...args);
        if (mine !== run) return;
        if (error !== null) return stop();
      } while (again);
      busy = false;
    }

    // The synchronous first emission is already covered by the initial read.
    /** @type {string|undefined} */
    let seen;
    let starting = true;
    unsubscribe = head.subscribe(({ head }) => {
      if (!head || head.hash === seen || mine !== run) return;
      seen = head.hash;
      if (!starting) read();
    });
    starting = false;
    read();
  }
  return {
    start,
    stop,
    subscribe: dataStore.subscribe,
    reset() {
      stop();
      dataStore.reset();
    },
  };
};
export default createFollowingDataStore;
