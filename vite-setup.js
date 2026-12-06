/**
 * @see https://github.com/davipon/svelte-component-test-recipes
 */

import * as matchers from "@testing-library/jest-dom/matchers";
import { expect, vi } from "vitest";

import { MediaQueryList, MediaQueryListEvent } from "./src/lib/dusk/mocks";

/*
 * Mocking deprecated `atob` and `btoa` functions in Node.
 * Vitest get stuck otherwise.
 */
vi.spyOn(global, "atob").mockImplementation((data) =>
  Buffer.from(data, "base64").toString("binary"),
);
vi.spyOn(global, "btoa").mockImplementation((data) =>
  Buffer.from(data, "binary").toString("base64"),
);

// Adding missing bits in JSDOM

// One that never reports a size: jsdom lays nothing out.
global.ResizeObserver = class {
  disconnect() {}
  observe() {}
  unobserve() {}
};
global.MediaQueryListEvent = MediaQueryListEvent;
global.MediaQueryList = MediaQueryList;

// Add custom jest matchers
expect.extend(matchers);

// Mock SvelteKit runtime module $app/env
vi.mock("$app/env", () => ({
  browser: false,
  building: false,
  dev: true,
  version: "any",
}));

// Mock app paths
vi.mock("$app/paths", async (importOriginal) => ({
  ...(await importOriginal()),
  resolve: (path = "/") =>
    `/some-base-path${path.startsWith("/") ? path : `/${path}`}`,
}));

// Mock SvelteKit runtime module $app/navigation
vi.mock("$app/navigation", () => ({
  afterNavigate: () => {},
  beforeNavigate: () => {},
  disableScrollHandling: () => {},
  goto: () => Promise.resolve(),
  invalidate: () => Promise.resolve(),
  invalidateAll: () => Promise.resolve(),
  preloadCode: () => Promise.resolve(),
  preloadData: () => Promise.resolve(),
}));

// Mock SvelteKit runtime module $app/state
vi.mock("$app/state", () => ({
  navigating: {
    complete: null,
    delta: null,
    from: null,
    to: null,
    type: null,
    willUnload: null,
  },
  page: {
    data: {},
    error: null,
    form: undefined,
    params: {},
    route: {
      id: null,
    },
    state: {},
    status: 200,
    url: new URL("http://localhost"),
  },
  updated: {
    check: async () => false,
    current: false,
  },
}));

// Define matchMedia property
Object.defineProperty(window, "matchMedia", {
  value: (query) => new MediaQueryList(query, false),
  writable: true,
});

/*
 * No socket reaches a node in tests: each one closes as it opens, as one
 * to a node without a websocket would, unless a test gives its own.
 */
class ClosedWebSocket extends EventTarget {
  static CONNECTING = 0;
  static OPEN = 1;
  static CLOSING = 2;
  static CLOSED = 3;

  binaryType = "blob";
  readyState = 0;

  /** @param {string | URL} url */
  constructor(url) {
    super();
    this.url = String(url);
    queueMicrotask(() => {
      this.readyState = 3;
      this.dispatchEvent(new Event("close"));
    });
  }

  close() {
    this.readyState = 3;
  }

  send() {}
}

vi.stubGlobal("WebSocket", ClosedWebSocket);
