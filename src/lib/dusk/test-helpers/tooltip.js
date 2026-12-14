import { vi } from "vitest";
// The tooltip watches what it points at, which jsdom can't.
vi.stubGlobal(
  "IntersectionObserver",
  class {
    disconnect() {}
    observe() {}
    takeRecords() {
      return [];
    }
    unobserve() {}
  },
);
