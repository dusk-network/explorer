import cached from "#lib/dusk/cached.js";
import { networkFor } from "@dusk-network/networks";
import {
  createDuskNames,
  lensReadGas,
  nameProblem,
  normalizeDuskName,
} from "@dusk-network/protocols/domains";
import { get } from "svelte/store";

import { duskAPI } from "#lib/services/index.js";
import { appStore } from "#lib/stores/index.js";
import { makeNodeUrl } from "#lib/url/index.js";

/** @typedef {import("@duskdomains/sdk/releases").PinnedRelease} Release */

/** @typedef {{ name: string, url: string }} PrimaryName */

/** @typedef {import("@duskdomains/sdk/lens-reader").LensReader} LensReader */

/** @typedef {import("@dusk-network/protocols/domains").DuskNameResult} DuskNameResult */

/**
 * The lens reader of each network, whose reads in one task go through
 * Multicall for Dusk, and one reading one query at a time, for a lookup the
 * lens refused for want of gas in a batch.
 *
 * @type {Record<"batched" | "direct", Map<string, Promise<LensReader>>>}
 */
const readers = { batched: new Map(), direct: new Map() };

/**
 * Verified primary names, kept for the session; a failed lookup isn't kept.
 *
 * @type {Map<string, Promise<PrimaryName | null>>}
 */
const primaryNames = new Map();

/**
 * The lookups of each network, which keep a name's answer for a minute.
 *
 * @type {Map<string, import("@dusk-network/protocols/domains").DuskNames>}
 */
const lookups = new Map();

/**
 * The reply a lens read is planned for in a multicall until one is seen:
 * twice the largest seen on testnet (784 bytes for a verified name).
 */
const LENS_REPLY_ESTIMATE = 1536;

/** What can be wrong with a name's labels, which the message spells out. */
const LABEL_PROBLEMS = ["characters", "hyphen", "length"];

const LOOKUP_FAILED = "The name could not be looked up. Please try again.";

/**
 * @param {unknown} cause
 * @returns {never}
 */
const lookupFailed = (cause) => {
  throw new Error(LOOKUP_FAILED, { cause });
};

/**
 * The pinned Dusk Domains release for the network of the explorer's node.
 * There is none off mainnet and testnet.
 *
 * @returns {Promise<Release | undefined>}
 */
async function getRelease() {
  const chainId =
    get(appStore).nodeInfo.chain_id ?? (await duskAPI.getNodeInfo()).chain_id;
  const { releaseFor } = await import("@duskdomains/sdk/releases");

  return typeof chainId === "number" ? releaseFor(chainId) : undefined;
}

/**
 * A lens reader for the network, querying the explorer's node. Only the lens
 * driver loads, from the Dusk Domains site, and it must match the pinned
 * hashes. A reader that fails to load is dropped, so the next lookup retries.
 *
 * The batched reader sends the lens reads made in one task as one Multicall
 * for Dusk query, at most 32 of them, each with the gas cap the SDK gives it,
 * and checks every reply as a read sent alone; a read alone in its task goes
 * as it is. The direct reader sends each read as its own query.
 *
 * @param {Release} release
 * @param {"batched" | "direct"} [kind]
 * @returns {Promise<LensReader>}
 */
function getReader(release, kind = "batched") {
  return cached(readers[kind], release.network, () => {
    const nodeUrl = makeNodeUrl("/").href;
    const isLens = (/** @type {string} */ contractId) =>
      contractId === release.lens.contractId;

    return Promise.all([
      import("@duskdomains/sdk/lens-reader"),
      kind === "batched" ? import("@hdauven/dusk-multicall") : null,
    ]).then(([{ createLensReader }, batching]) =>
      createLensReader(release, {
        artifactBaseUrl: release.artifactBaseUrl,
        nodeUrl,
        ...(batching
          ? {
              fetch: batching.createMulticallFetch({
                gasFor: (contractId, fnName) =>
                  isLens(contractId) ? lensReadGas(fnName) : 0n,
                multicallId:
                  networkFor(release.chainId)?.contracts.multicall ?? null,
                nodeUrl,
                replyEstimate: (contractId, fnName) =>
                  isLens(contractId) && lensReadGas(fnName) > 0n
                    ? LENS_REPLY_ESTIMATE
                    : undefined,
              }),
            }
          : {}),
      }),
    );
  });
}

/**
 * A lens reader that loads with its first read, as `getReader` loads one.
 *
 * @param {Release} release
 * @param {"batched" | "direct"} kind
 * @returns {import("@dusk-network/protocols/domains").DuskNamesReader}
 */
const loadingReader = (release, kind) => ({
  resolve: (name, recordKeys) =>
    getReader(release, kind).then((reader) => reader.resolve(name, recordKeys)),
  verifyPrimary: (endpoint) =>
    getReader(release, kind).then((reader) => reader.verifyPrimary(endpoint)),
});

/**
 * The network's lookups: through the batched reader, and again alone
 * through the direct one for a read the lens refused for want of gas in
 * the batch. Any other failure stays a failure.
 *
 * @param {Release} release
 */
function lookupsOf(release) {
  let found = lookups.get(release.network);

  if (!found) {
    found = createDuskNames({
      alone: loadingReader(release, "direct"),
      reader: loadingReader(release, "batched"),
    });
    lookups.set(release.network, found);
  }

  return found;
}

/**
 * Why a name gave no account, in words for the person who searched it.
 *
 * @param {DuskNameResult} result
 * @param {string} query
 */
function problemWith(result, query) {
  if (result.ok) {
    return "This name has no public address.";
  }

  switch (result.reason) {
    case "invalid_name":
      return LABEL_PROBLEMS.includes(nameProblem(query) ?? "")
        ? "This is not a valid .dusk name. Names use a–z, 0–9 and hyphens, and don't start or end with a hyphen."
        : "This is not a valid .dusk name.";
    case "not_registered":
      // A released name was registered once: it expired.
      return result.rawStatus === "Released"
        ? "This name has expired."
        : "This name is not registered.";
    case "expired":
      return "This name has expired.";
    case "no_account":
      return "This name has no public address.";
    default:
      return LOOKUP_FAILED;
  }
}

/**
 * Resolves a `.dusk` name to the Moonlight account in its
 * `moonlight_address` record. Rejects with a message for the user
 * when there is no such account or the lookup fails.
 *
 * @param {string} query
 * @returns {Promise<string>} The account in Base58
 */
export async function resolveDuskName(query) {
  const release = await getRelease().catch(lookupFailed);

  if (!release) {
    throw new Error(
      "Dusk Domains names are only available on mainnet and testnet.",
    );
  }

  const result = await lookupsOf(release).resolveName(query);

  if (result.ok && result.account) {
    return result.account;
  }

  throw new Error(problemWith(result, query));
}

/**
 * The verified primary name of a Moonlight account and its page on the
 * Dusk Domains site, or `null` if the account has none. An account is
 * looked up once a session; a failed lookup isn't kept.
 *
 * @param {string} address
 * @returns {Promise<PrimaryName | null>}
 */
export async function getPrimaryName(address) {
  const release = await getRelease();

  if (!release) {
    return null;
  }

  return cached(primaryNames, `${release.network}:${address}`, () =>
    lookUpPrimaryName(release, address),
  );
}

/**
 * The verified primary names of many accounts, as a list shows them. Each
 * account is looked up once a session, and the lookups start together, so
 * one Multicall for Dusk query carries up to 32 of them. An account whose
 * lookup failed is left out.
 *
 * @param {Array<string | null | undefined>} addresses
 * @returns {Promise<Map<string, PrimaryName | null>>}
 */
export async function getPrimaryNames(addresses) {
  const unique = [...new Set(addresses)]
    .filter((a) => typeof a === "string")
    .filter(Boolean);
  const lookups = await Promise.allSettled(unique.map(getPrimaryName));
  /** @type {Map<string, PrimaryName | null>} */
  const names = new Map();
  for (const [i, result] of lookups.entries()) {
    if (result.status === "fulfilled") names.set(unique[i], result.value);
  }
  return names;
}
/**
 * The `.dusk` name someone searched for to reach an account, to show on
 * the account's page: the name in canonical form and its page on the Dusk
 * Domains site, when it resolves to that account and isn't already its
 * primary name, or `null`. A name in a link proves nothing until it is
 * resolved.
 *
 * @param {string | null} name
 * @param {string} address
 * @returns {Promise<PrimaryName | null>}
 */
export async function getSearchedName(name, address) {
  const canonical = normalizeDuskName(name);

  if (!canonical) {
    return null;
  }

  // Both lookups start in this task: one query.
  const [account, primary, release] = await Promise.all([
    resolveDuskName(canonical).catch(() => null),
    getPrimaryName(address).catch(() => null),
    getRelease().catch(() => undefined),
  ]);

  return release &&
    account === address &&
    primary?.name.toLowerCase() !== canonical
    ? { name: canonical, url: nameUrl(release, canonical) }
    : null;
}

/**
 * A name's page on the release's Dusk Domains site.
 *
 * @param {Release} release
 * @param {string} name
 */
const nameUrl = (release, name) =>
  `${release.site}/name/${encodeURIComponent(name)}`;

/**
 * @param {Release} release
 * @param {string} address
 * @returns {Promise<PrimaryName | null>}
 */
async function lookUpPrimaryName(release, address) {
  const primary = await lookupsOf(release).primaryName(address);

  if (!primary.ok) {
    throw new Error("The primary name could not be looked up.");
  }

  return primary.name
    ? { name: primary.name, url: nameUrl(release, primary.name) }
    : null;
}
