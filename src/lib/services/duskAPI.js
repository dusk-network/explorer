import { decodeBase58 } from "@dusk-network/networks/account";

import { unixTsToDate } from "@duskit/date";
import { failureToRejection } from "@duskit/http";
import { parseJson } from "#lib/dusk/json/index.js";
import { makeNodeUrl } from "#lib/url/index.js";
import { STAKE_CONTRACT } from "#lib/network/index.js";

import {
  addCountAndUnique,
  transformBlock,
  transformSearchResult,
  transformTransaction,
} from "#lib/chain-info/index.js";

import {
  blockDetailsQuery,
  blockHashQuery,
  blockQuery,
  blocksAfterQuery,
  blocksQuery,
  chainTipQuery,
  latestChainQuery,
  mempoolTxQuery,
  searchByHashQuery,
  transactionQuery,
  transactionsAfterQuery,
  transactionsByIdQuery,
  transactionsInQuery,
  transactionsQuery,
} from "./gql-queries";
import { createAccountHistory } from "./accountHistory";

/** @type {(blocks: GQLBlock[]) => Block[]} */
const transformBlocks = (blocks) => blocks.map(transformBlock);

/** @type {(transactions: GQLTransaction[]) => Transaction[]} */
const transformTransactions = (transactions) =>
  transactions.map(transformTransaction);

/**
 * A query on one line: each run of white space outside its strings as one
 * space.
 *
 * @param {string} query
 */
const oneLine = (query) =>
  query
    .replace(/("(?:[^"\\]|\\.)*")|\s+/g, (match, string) => string ?? " ")
    .trim();

/**
 * The node's JSON, read exactly: it writes amounts as bare numbers, and
 * one past 2^53 LUX is a bigint (`parseJson`).
 *
 * @param {Response} res
 * @returns {Promise<any>}
 */
const readExact = (res) => res.text().then(parseJson);

/**
 * A GraphQL query, its values written in, sent as plain text with no
 * headers of its own: a request a browser sends without asking the node
 * first whether it may.
 *
 * @param {string} query
 */
const gqlGet = (query) =>
  fetch(makeNodeUrl("/on/graphql/query"), {
    body: oneLine(query),
    headers: { "Content-Type": "text/plain" },
    method: "POST",
  })
    .then(failureToRejection)
    .then(readExact);

const JSON_HEADERS = {
  Accept: "application/json",
  "Accept-Charset": "utf-8",
  Connection: "Keep-Alive",
};

/**
 * @param {string} endpoint
 * @param {RequestInit} [options]
 */
const nodeAsk = (endpoint, options) =>
  fetch(makeNodeUrl(endpoint), {
    headers: JSON_HEADERS,
    method: "POST",
    ...options,
  }).then(failureToRejection);

/** @param {string} endpoint */
const nodePost = (endpoint) => nodeAsk(endpoint).then(readExact);

/**
 * A request which callers at the same time share.
 *
 * @template T
 * @param {() => Promise<T>} request
 */
function shared(request) {
  /** @type {Promise<T> | null} */
  let inFlight = null;

  return () =>
    (inFlight ??= request().finally(() => {
      inFlight = null;
    }));
}

/** How long the node gets to answer what it is, in ms. */
const NODE_INFO_TIMEOUT = 20_000;

const duskAPI = {
  /**
   * An account's public transactions, newest first, a page at a time
   * (`next(size)`), from the archive.
   *
   * @param {string} address
   */
  accountHistory(address) {
    return createAccountHistory(
      {
        getTransactionsById: (ids) => duskAPI.getTransactionsById(ids),
        query: gqlGet,
      },
      address,
    );
  },

  /**
   * @param {string} address
   * @returns {Promise<AccountStatus>}
   */
  getAccountStatus(address) {
    return nodePost(`/on/account:${address}/status`);
  },

  /**
   * @param {string} id A block's hash, or its height
   * @returns {Promise<Block>}
   */
  async getBlock(id) {
    const { block } = await gqlGet(blockQuery(id));

    if (!block) {
      throw new Error("There's no such block.");
    }

    return transformBlock({
      ...block,
      header: {
        ...block.header,
        nextBlockHash: await duskAPI.getBlockHashByHeight(
          block.header.height + 1,
        ),
      },
    });
  },

  /**
   * @param {string} id A block's hash, or its height
   * @returns {Promise<string>}
   */
  getBlockDetails(id) {
    return gqlGet(blockDetailsQuery(id)).then(
      ({ block }) => block?.header?.json,
    );
  },

  /**
   * @param {number} height
   * @returns {Promise<string>}
   */
  getBlockHashByHeight(height) {
    return gqlGet(blockHashQuery(height)).then(({ block }) =>
      block ? block.header.hash : "",
    );
  },

  /**
   * @param {number} amount
   * @returns {Promise<Block[]>}
   */
  getBlocks(amount) {
    return gqlGet(blocksQuery(amount)).then(({ blocks }) =>
      transformBlocks(blocks),
    );
  },

  /**
   * The blocks after height `from` up to height `to`, newest first as
   * `getBlocks` gives them, and the hash of the block at `from`, which
   * they follow when the chain didn't change in between: the ones the node
   * has, in one query.
   *
   * @param {number} from
   * @param {number} to
   * @returns {Promise<{ anchor: string | null, blocks: Block[] }>}
   */
  getBlocksAfter(from, to) {
    return gqlGet(blocksAfterQuery(from, to)).then(({ anchor, blocks }) => ({
      anchor: anchor?.header.hash ?? null,
      blocks: transformBlocks(blocks).reverse(),
    }));
  },

  /**
   * The height, hash and time of the last block, and how many transactions
   * it holds, in one query. Callers at the same time share one request.
   *
   * @type {() => Promise<{ date: Date, hash: string, height: number, transactions: number }>}
   */
  getChainTip: shared(() =>
    gqlGet(chainTipQuery).then(({ block }) => ({
      date: unixTsToDate(block.header.timestamp),
      hash: block.header.hash,
      height: block.header.height,
      transactions: Array.isArray(block.transactions)
        ? block.transactions.length
        : 0,
    })),
  ),

  /**
   * @param {number} amount
   * @returns {Promise<ChainInfo>}
   */
  getLatestChainInfo(amount) {
    return gqlGet(latestChainQuery(amount)).then(
      ({ blocks, transactions }) => ({
        blocks: transformBlocks(blocks),
        transactions: transformTransactions(transactions),
      }),
    );
  },

  /** @returns {Promise<MarketData>} */
  async getMarketData() {
    const COINGECKO_MARKET_URL = new URL(
      "https://api.coingecko.com/api/v3/coins/dusk-network" +
        "?community_data=false" +
        "&developer_data=false" +
        "&localization=false" +
        "&market_data=true" +
        "&sparkline=false" +
        "&tickers=false",
    );

    try {
      // Dusk's own count of the DUSK in circulation, where it can be read.
      const [{ market_data: market }, supply] = await Promise.all([
        fetch(COINGECKO_MARKET_URL, { headers: JSON_HEADERS, method: "GET" })
          .then(failureToRejection)
          .then((res) => res.json()),
        fetch("https://supply.dusk.network/")
          .then(failureToRejection)
          .then((res) => res.text())
          .then(parseFloat)
          .catch(() => NaN),
      ]);
      const currentPrice = market.current_price;
      const isSupplyKnown = !Number.isNaN(supply);

      return {
        circulatingSupply: isSupplyKnown
          ? supply
          : (market.circulating_supply ?? null),
        currentPrice,
        marketCap:
          isSupplyKnown && currentPrice?.usd
            ? Object.fromEntries(
                Object.entries(currentPrice)
                  .filter(([, price]) => price)
                  .map(([currency, price]) => [currency, supply * price]),
              )
            : market.market_cap,
        // How much the price moved over the last 24 hours, in percent.
        priceChange24h:
          market.price_change_percentage_24h_in_currency?.usd ??
          market.price_change_percentage_24h ??
          null,
      };
    } catch (/** @type {any} */ error) {
      throw new Error(`Failed to fetch market data: ${error.message}`);
    }
  },

  /**
   * Callers at the same time share one request.
   *
   * As plain JSON: no amount in it, and the layout compares it as JSON
   * text, which a bigint can't be written as. Its heights up to u64::MAX
   * are never shown.
   *
   * @type {() => Promise<NodeInfo>}
   */
  getNodeInfo: shared(() =>
    nodeAsk("/on/node/info", {
      signal: AbortSignal.timeout(NODE_INFO_TIMEOUT),
    }).then((res) => res.json()),
  ),

  /** @returns {Promise<NodeLocation[]>} */
  getNodeLocations() {
    return nodePost("/on/network/peers_location").then(addCountAndUnique);
  },

  /** @returns {Promise<HostProvisioner[]>} */
  getProvisioners() {
    return nodePost("/on/node/provisioners");
  },

  /**
   * The stake of an account's key, or `null` if it has none: one query to
   * the stake contract, which the node answers in JSON. Amounts are in LUX,
   * as exact integers: a stake can pass what a JavaScript number holds
   * exactly.
   *
   * @param {string} address
   * @returns {Promise<AccountStake | null>}
   */
  getStake(address) {
    return nodeAsk(`/on/contracts:${STAKE_CONTRACT}/get_stake`, {
      body: JSON.stringify(address),
      headers: {
        Accept: "application/json",
        "Content-Type": "application/json",
      },
    })
      .then((res) => res.json())
      .then(
        /**
         * @param {{
         *   amount: { eligibility: string, locked: string, value: string } | null,
         *   faults: number,
         *   hard_faults: number,
         *   reward: string,
         * } | null} data
         */
        (data) =>
          data
            ? {
                active: BigInt(data.amount?.value ?? 0),
                eligibility: Number(data.amount?.eligibility ?? 0),
                faults: data.faults,
                hardFaults: data.hard_faults,
                inactive: BigInt(data.amount?.locked ?? 0),
                reward: BigInt(data.reward),
              }
            : null,
      );
  },

  /**
   * @param {string} id
   * @returns {Promise<Transaction | string>}
   */
  async getTransaction(id) {
    const { tx } = await gqlGet(transactionQuery(id));

    if (tx !== null) {
      return transformTransaction(tx);
    }

    const { mempoolTx } = await gqlGet(mempoolTxQuery(id));

    if (!mempoolTx) {
      throw new Error("No transaction with this ID");
    }

    return "Its details show once it's in a block.";
  },

  /**
   * @param {number} amount
   * @returns {Promise<Transaction[]>}
   */
  getTransactions(amount) {
    return gqlGet(transactionsQuery(amount)).then(({ transactions }) =>
      transformTransactions(transactions),
    );
  },

  /**
   * The transactions of the blocks after height `from` up to height `to`,
   * newest first as `getTransactions` gives them, those blocks' heights,
   * hashes and previous blocks' hashes, newest first, and the hash of the
   * block at `from`: the ones the node has, in one query.
   *
   * @param {number} from
   * @param {number} to
   * @returns {Promise<{ anchor: string | null, blocks: { hash: string, height: number, prevblockhash: string }[], transactions: Transaction[] }>}
   */
  getTransactionsAfter(from, to) {
    return gqlGet(transactionsAfterQuery(from, to)).then(
      ({ anchor, blocks }) => {
        /** @type {{ header: { hash: string, height: number, prevBlockHash: string }, transactions: GQLTransaction[] }[]} */
        const newestFirst = [...blocks].reverse();

        return {
          anchor: anchor?.header.hash ?? null,
          blocks: newestFirst.map(({ header }) => ({
            hash: header.hash,
            height: header.height,
            prevblockhash: header.prevBlockHash,
          })),
          transactions: newestFirst.flatMap((block) =>
            transformTransactions(block.transactions),
          ),
        };
      },
    );
  },

  /**
   * Transactions by their IDs, in their order, in one query; those the
   * node doesn't have are left out.
   *
   * @param {string[]} ids
   * @returns {Promise<Transaction[]>}
   */
  getTransactionsById(ids) {
    return ids.length
      ? gqlGet(transactionsByIdQuery(ids)).then((found) =>
          ids
            .map((_, n) => found?.[`tx${n}`])
            .filter(Boolean)
            .map(transformTransaction),
        )
      : Promise.resolve([]);
  },

  /**
   * The transactions of ranges of blocks, each of the node's bound or
   * less, in one query: newest block first, and in a block in its order,
   * as `getTransactions` gives them.
   *
   * @param {number[][]} ranges Each `[from, to]`, both in
   * @returns {Promise<Transaction[]>}
   */
  getTransactionsIn(ranges) {
    return gqlGet(transactionsInQuery(ranges)).then((found) =>
      transformTransactions(
        ranges
          .flatMap((_, n) => found?.[`r${n}`] ?? [])
          .sort((a, b) => b.blockHeight - a.blockHeight),
      ),
    );
  },

  /**
   * @returns {Promise<{ public: number; shielded: number; total: number }>}
   */
  getTxCount() {
    return nodePost("/on/stats/tx_count");
  },

  /**
   * Search function that handles different query formats:
   * 1. 64-character hexadecimal strings (likely transaction or block hashes)
   * 2. Numeric strings (likely block heights)
   * 3. Base58-encoded strings with a decoded length of 96 bytes (likely addresses)
   *
   * @param {string} query - The search query string
   * @returns {Promise<SearchResult|null>} - Promise resolving to transformed search result
   */
  async search(query) {
    let entry = null;

    // Case 1: Handle 64-character hexadecimal strings (likely tx or block hashes)
    if (query.length === 64) {
      entry = await gqlGet(searchByHashQuery(query));
    }

    // Case 2: Handle numeric strings (likely block heights)
    else if (/^\d+$/.test(query)) {
      entry = await gqlGet(blockHashQuery(+query));
    }

    // Case 3: Handle base58-encoded strings of 96 bytes (likely addresses)
    else if (decodeBase58(query)?.length === 96) {
      entry = { account: { id: query } };
    }

    return entry ? transformSearchResult(entry) : null;
  },
};

export default duskAPI;
