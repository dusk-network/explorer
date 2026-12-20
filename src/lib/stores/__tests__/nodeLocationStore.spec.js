import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

describe("nodeLocationStore", () => {
  beforeEach(() => {
    vi.resetModules();
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("defers fetching peer locations until the first subscriber attaches", async () => {
    const { duskAPI } = await import("#lib/services/index.js");
    const spy = vi.spyOn(duskAPI, "getNodeLocations").mockResolvedValue([]);

    const { default: nodeLocationStore } =
      await import("../nodeLocationStore.js");

    expect(spy).not.toHaveBeenCalled();

    const first = nodeLocationStore.subscribe(() => {});
    const second = nodeLocationStore.subscribe(() => {});

    expect(spy).toHaveBeenCalledTimes(1);

    first();
    second();
  });
});
