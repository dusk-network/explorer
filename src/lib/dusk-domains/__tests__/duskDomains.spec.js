import { afterEach, describe, expect, it, vi } from "vitest";
import { networks } from "@dusk-network/networks";
import { decodeBase58 } from "@dusk-network/primitives";
import { PINNED_RELEASES as releases } from "@duskdomains/sdk/releases";

import { apiNodeInfo, hostProvisioners } from "#lib/mock-data/index.js";

vi.mock("@duskdomains/sdk/lens-reader", () => ({ createLensReader: vi.fn() }));

const primary = { primary: { spelling: "tdi.dusk" } };
const PRIMARY_FAILED = "The primary name could not be looked up.";
const found = {
  name: "tdi.dusk",
  url: "https://testnet.dusk.domains/name/tdi.dusk",
};
const account = hostProvisioners[0].key;
const accountBytes = Array.from(decodeBase58(account) ?? []);

/**
 * An `aggregate` reply as Multicall for Dusk writes it (rkyv 0.7), every
 * call answered: the results' bytes, one 16-byte slot each, then the root.
 *
 * @param {Uint8Array[]} results
 */
function aggregateReply(results) {
  const slots = Math.ceil(results.reduce((n, r) => n + r.length, 0) / 4) * 4;
  const root = Math.ceil((slots + 16 * results.length) / 8) * 8;
  const out = new Uint8Array(root + 16);
  const view = new DataView(out.buffer);
  let at = 0;

  results.forEach((result, i) => {
    out.set(result, at);
    view.setInt32(slots + 16 * i + 4, at - (slots + 16 * i + 4), true);
    view.setUint32(slots + 16 * i + 8, result.length, true);
    at += result.length;
  });
  view.setInt32(root + 8, slots - (root + 8), true);
  view.setUint32(root + 12, results.length, true);

  return out;
}

/**
 * How many calls an `aggregate` envelope carries: its root's length field.
 *
 * @param {BodyInit | null | undefined} body
 */
function countCalls(body) {
  const u8 = new Uint8Array(/** @type {Uint8Array} */ (body));

  return new DataView(u8.buffer, u8.byteOffset).getUint32(u8.length - 4, true);
}

/**
 * Fresh module state on a node of the given chain, with a mocked lens reader.
 *
 * @param {number | undefined} chainId
 */
async function setup(chainId) {
  vi.resetModules();

  const { appStore } = await import("#lib/stores/index.js");
  const { createLensReader } = await import("@duskdomains/sdk/lens-reader");
  const reader = { resolve: vi.fn(), verifyPrimary: vi.fn() };
  const createReader = vi
    .mocked(createLensReader)
    .mockReset()
    .mockResolvedValue(/** @type {any} */ (reader));

  appStore.setNodeInfo({ ...apiNodeInfo, chain_id: chainId });

  return { createReader, reader, ...(await import("..")) };
}

/**
 * A name as the lens resolves it: its lifecycle and its records.
 *
 * @param {string} status
 * @param {number[] | null} key Its `moonlight_address` record
 */
const resolved = (status, key) => ({
  height: 7n,
  records: [key && { key: "moonlight_address", value: key }, null],
  status,
  value: status === "Absent" ? "Absent" : { Local: {} },
});

afterEach(() => {
  vi.unstubAllEnvs();
});

describe("resolveDuskName", () => {
  it("reuses the pinned network reader", async () => {
    vi.stubEnv("VITE_NODE_URL", "https://testnet.nodes.dusk.network");

    const { createReader, reader, resolveDuskName } = await setup(2);

    reader.resolve.mockResolvedValue(resolved("Active", accountBytes));

    await expect(resolveDuskName(" TDI.dusk ")).resolves.toBe(account);
    await expect(resolveDuskName("tdi.dusk")).resolves.toBe(account);
    expect(reader.resolve).toHaveBeenCalledWith(
      "tdi.dusk",
      expect.arrayContaining(["moonlight_address"]),
    );
    expect(createReader).toHaveBeenCalledOnce();
    expect(createReader).toHaveBeenCalledWith(releases.testnet, {
      artifactBaseUrl: "https://testnet.dusk.domains/",
      fetch: expect.any(Function),
      nodeUrl: "https://testnet.nodes.dusk.network/",
    });
  });

  const unregistered = "This name is not registered.";
  const expired = "This name has expired.";
  const noAddress = "This name has no public address.";

  it.each([
    ["not registered", "Absent", null, unregistered],
    ["in grace", "Grace", null, expired],
    ["released", "Released", null, expired],
    ["expired", "Expired", null, expired],
    ["with no address", "Active", null, noAddress],
    ["with a short address", "Active", accountBytes.slice(1), noAddress],
    [
      "with an address that isn't a key",
      "Active",
      [...accountBytes.slice(0, 95), accountBytes[95] ^ 1],
      noAddress,
    ],
  ])("rejects a name %s", async (_, status, record, message) => {
    const { reader, resolveDuskName } = await setup(1);

    reader.resolve.mockResolvedValue(resolved(status, record));

    await expect(resolveDuskName("tdi.dusk")).rejects.toThrow(message);
  });

  it("rejects invalid names and retries failed readers", async () => {
    const { createReader, reader, resolveDuskName } = await setup(1);

    await expect(resolveDuskName("bad_name.dusk")).rejects.toThrow(
      "This is not a valid .dusk name. Names use a–z, 0–9 and hyphens, and don't start or end with a hyphen.",
    );
    await expect(resolveDuskName("tdi")).rejects.toThrow(
      /^This is not a valid \.dusk name\.$/,
    );
    expect(createReader).not.toHaveBeenCalled();

    const failed = "The name could not be looked up. Please try again.";

    createReader.mockRejectedValueOnce(new Error("offline"));
    await expect(resolveDuskName("tdi.dusk")).rejects.toThrow(failed);

    reader.resolve.mockRejectedValueOnce(new Error("HTTP 500"));
    await expect(resolveDuskName("tdi.dusk")).rejects.toThrow(failed);
    expect(createReader).toHaveBeenCalledTimes(2);
  });
});

describe("getPrimaryName", () => {
  it.each([
    [1, "https://dusk.domains/name/tdi.dusk"],
    [2, "https://testnet.dusk.domains/name/tdi.dusk"],
  ])("links verified names on chain %i", async (chainId, url) => {
    const { reader, getPrimaryName } = await setup(chainId);

    reader.verifyPrimary.mockResolvedValue(primary);

    await expect(getPrimaryName(account)).resolves.toStrictEqual({
      name: "tdi.dusk",
      url,
    });
    expect(reader.verifyPrimary).toHaveBeenCalledWith(decodeBase58(account));
  });

  it("requires a verified primary", async () => {
    const { reader, getPrimaryName } = await setup(2);

    reader.verifyPrimary.mockResolvedValue(null);

    await expect(getPrimaryName(account)).resolves.toBeNull();
    await expect(getPrimaryName("abc")).resolves.toBeNull();
    expect(reader.verifyPrimary).toHaveBeenCalledOnce();
  });

  it("caches successes and retries failures", async () => {
    vi.useFakeTimers({ toFake: ["Date"] });

    const { reader, getPrimaryName } = await setup(2);

    reader.verifyPrimary
      .mockRejectedValueOnce(new Error("offline"))
      .mockResolvedValue(primary);

    // A failed lookup says so, whatever failed.
    await expect(getPrimaryName(account)).rejects.toThrow(PRIMARY_FAILED);
    await expect(getPrimaryName(account)).resolves.toStrictEqual(found);
    await expect(getPrimaryName(account)).resolves.toStrictEqual(found);
    expect(reader.verifyPrimary).toHaveBeenCalledTimes(2);

    vi.advanceTimersByTime(3_600_000);

    await expect(getPrimaryName(account)).resolves.toStrictEqual(found);
    expect(reader.verifyPrimary).toHaveBeenCalledTimes(2);

    vi.useRealTimers();
  });

  it("retries gas refusals outside the batch", async () => {
    const { createReader, getPrimaryName } = await setup(2);
    const refused = Object.assign(new Error("Lens refused: GasBudget"), {
      reason: "refused",
      refusal: { cause: null, code: "GasBudget" },
    });
    const batched = {
      resolve: vi.fn(),
      verifyPrimary: vi.fn().mockRejectedValue(refused),
    };
    const direct = {
      resolve: vi.fn(),
      verifyPrimary: vi.fn().mockResolvedValue(primary),
    };

    createReader
      .mockResolvedValueOnce(/** @type {any} */ (batched))
      .mockResolvedValueOnce(/** @type {any} */ (direct));

    await expect(getPrimaryName(account)).resolves.toStrictEqual(found);
    expect(batched.verifyPrimary).toHaveBeenCalledOnce();
    expect(direct.verifyPrimary).toHaveBeenCalledExactlyOnceWith(
      decodeBase58(account),
    );
    // The batched reader reads through Multicall for Dusk, the direct one not.
    expect(createReader.mock.calls[0][1]).toHaveProperty("fetch");
    expect(createReader.mock.calls[1][1]).not.toHaveProperty("fetch");
  });

  it("propagates other failures without retry", async () => {
    const { createReader, reader, getPrimaryName, getPrimaryNames } =
      await setup(2);
    const other = hostProvisioners[1].key;

    reader.verifyPrimary
      .mockRejectedValueOnce(
        Object.assign(new Error("Lens evidence does not check"), {
          reason: "evidence",
        }),
      )
      .mockRejectedValueOnce(
        Object.assign(new Error("Lens refused: InvalidEndpoint"), {
          reason: "refused",
          refusal: { cause: null, code: "InvalidEndpoint" },
        }),
      );

    await expect(getPrimaryName(account)).rejects.toThrow(PRIMARY_FAILED);
    await expect(getPrimaryNames([other])).resolves.toStrictEqual(new Map());
    expect(reader.verifyPrimary).toHaveBeenCalledTimes(2);
    expect(createReader).toHaveBeenCalledOnce();

    // Nor is a failure kept: the next lookup reads again.
    reader.verifyPrimary.mockResolvedValue(null);

    await expect(getPrimaryNames([account, other])).resolves.toStrictEqual(
      new Map([
        [account, null],
        [other, null],
      ]),
    );
  });

  it("checks the network before layout loads", async () => {
    const { reader, getPrimaryName } = await setup(undefined);
    const { duskAPI } = await import("#lib/services/index.js");

    vi.spyOn(duskAPI, "getNodeInfo").mockResolvedValue(apiNodeInfo);
    reader.verifyPrimary.mockResolvedValue(primary);

    await expect(getPrimaryName(account)).resolves.toStrictEqual(found);
  });
});

/** Send both lens methods through the SDK transport and let the node
 * answer only the aggregate. @param {(i:number)=>string} nameAt */
async function batch(nameAt) {
  const sdk = await setup(2);
  const lens = releases.testnet.lens.contractId;
  const fetchSpy = vi
    .spyOn(globalThis, "fetch")
    .mockImplementation(async (url, init) => {
      if (!String(url).endsWith("/aggregate"))
        return new Response("Not in the test", { status: 500 });
      const names = Array.from({ length: countCalls(init?.body) }, (_, i) =>
        new TextEncoder().encode(nameAt(i)),
      );
      return new Response(aggregateReply(names));
    });
  sdk.createReader.mockImplementation(async (_, options) => {
    const read = (/** @type {string} */ fn, body = new Uint8Array(1)) =>
      /** @type {typeof fetch} */ (options.fetch)(
        `https://testnet.nodes.dusk.network/on/contracts:${lens}/${fn}`,
        {
          body,
          headers: { "Content-Type": "application/octet-stream" },
          method: "POST",
        },
      );
    return /** @type {any} */ ({
      resolve: () =>
        read("resolve").then(() => resolved("Active", accountBytes)),
      verifyPrimary: async (/** @type {Uint8Array} */ endpoint) => {
        const response = await read("reverse", new Uint8Array(endpoint));
        const spelling = await response.text();
        return spelling ? { primary: { spelling } } : null;
      },
    });
  });
  return { ...sdk, fetchSpy };
}
describe("getPrimaryNames", () => {
  const { multicall } = networks.testnet.contracts;
  const accounts = hostProvisioners.slice(0, 5).map(({ key }) => key);

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("batches distinct accounts once per session", async () => {
    vi.stubEnv("VITE_NODE_URL", "https://testnet.nodes.dusk.network");

    const { getPrimaryNames, fetchSpy } = await batch((i) =>
      i % 2 ? "" : `name${i}.dusk`,
    );
    const names = await getPrimaryNames([...accounts, accounts[0], null]);

    expect(fetchSpy).toHaveBeenCalledOnce();
    expect(String(fetchSpy.mock.calls[0][0])).toBe(
      `https://testnet.nodes.dusk.network/on/contracts:${multicall}/aggregate`,
    );
    expect(countCalls(fetchSpy.mock.calls[0][1]?.body)).toBe(5);
    expect([...names]).toStrictEqual(
      accounts.map((address, i) => [
        address,
        i % 2
          ? null
          : {
              name: `name${i}.dusk`,
              url: `https://testnet.dusk.domains/name/name${i}.dusk`,
            },
      ]),
    );

    // The same accounts again: the names are kept for the session.
    await getPrimaryNames(accounts);

    expect(fetchSpy).toHaveBeenCalledOnce();
  });
});

describe("getSearchedName", () => {
  const other = hostProvisioners[1].key;

  it("verifies the searched alias against the account", async () => {
    const { reader, getSearchedName } = await setup(2);

    reader.resolve.mockResolvedValue(resolved("Active", accountBytes));
    reader.verifyPrimary.mockResolvedValue(primary);

    await expect(
      getSearchedName("Domains.dusk ", account),
    ).resolves.toStrictEqual({
      name: "domains.dusk",
      url: `${releases.testnet.site}/name/domains.dusk`,
    });
    expect(reader.resolve).toHaveBeenCalledWith(
      "domains.dusk",
      expect.arrayContaining(["moonlight_address"]),
    );
    await expect(getSearchedName("TDI.dusk", account)).resolves.toBeNull();
    await expect(getSearchedName("domains.dusk", other)).resolves.toBeNull();
  });

  it("batches forward and reverse lookups", async () => {
    vi.stubEnv("VITE_NODE_URL", "https://testnet.nodes.dusk.network");

    const { getPrimaryName, getSearchedName, fetchSpy } = await batch(() => "");
    // A page that already showed a name has its reader. A read alone in its
    // task goes as it is, which the node here doesn't answer.
    await expect(getPrimaryName(hostProvisioners[1].key)).rejects.toThrow(
      PRIMARY_FAILED,
    );
    fetchSpy.mockClear();

    await expect(
      getSearchedName("domains.dusk", account),
    ).resolves.toMatchObject({ name: "domains.dusk" });
    expect(fetchSpy).toHaveBeenCalledOnce();
    expect(countCalls(fetchSpy.mock.calls[0][1]?.body)).toBe(2);
    fetchSpy.mockRestore();
  });

  it("omits invalid or unresolved aliases", async () => {
    const { reader, getSearchedName } = await setup(2);

    reader.resolve.mockRejectedValue(new Error("offline"));
    reader.verifyPrimary.mockResolvedValue(null);

    await expect(getSearchedName(null, account)).resolves.toBeNull();
    await expect(getSearchedName("domains", account)).resolves.toBeNull();
    await expect(getSearchedName("domains.dusk", account)).resolves.toBeNull();
  });
});

it("skips unsupported networks", async () => {
  const { createReader, getPrimaryName, resolveDuskName } = await setup(3);

  await expect(resolveDuskName("tdi.dusk")).rejects.toThrow();
  await expect(getPrimaryName(account)).resolves.toBeNull();
  expect(createReader).not.toHaveBeenCalled();
});
