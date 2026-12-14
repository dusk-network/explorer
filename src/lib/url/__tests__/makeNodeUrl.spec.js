import { afterEach, describe, expect, it, vi } from "vitest";

import { makeNodeUrl } from "..";

afterEach(async () => {
  vi.unstubAllGlobals();
  vi.unstubAllEnvs();
});

describe("makeNodeUrl", () => {
  const localhostString = window.location.hostname;

  it("defaults to the local host", () => {
    vi.stubEnv("VITE_NODE_URL", "");

    expect(makeNodeUrl().hostname).toBe(localhostString);
  });

  it.each(["", "/testing"])("uses a local base path %s", (path) => {
    vi.stubEnv("VITE_NODE_URL", "");
    vi.stubEnv("VITE_RUSK_PATH", path);
    expect(makeNodeUrl().hostname).toBe(localhostString);
    expect(makeNodeUrl().pathname).toBe(path || "/");
  });
  for (const app of ["explorer", "apps"]) {
    it.each(["", "testnet.", "devnet."])(
      `routes ${app}.%sdusk.network to its own node`,
      (network) => {
        vi.stubGlobal("location", {
          hostname: `${app}.${network}dusk.network`,
          protocol: "https:",
        });
        expect(makeNodeUrl("/on").href).toBe(
          `https://${network}nodes.dusk.network/on`,
        );
      },
    );
  }
});
