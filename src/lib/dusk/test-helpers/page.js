import { fromStore, writable } from "svelte/store";

// URL changes must reach mounted components, including same-route navigation.
const current = writable(new URL("http://localhost/"));
const reactive = fromStore(current);
export const page = {
  state: {},
  get url() {
    return reactive.current;
  },
};
/** @param {string} path */
export const openPage = (path) =>
  current.set(new URL(path, "http://localhost/"));
