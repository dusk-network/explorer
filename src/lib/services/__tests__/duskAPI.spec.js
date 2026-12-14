import { stake } from "#lib/mock-data/transactions.js";
import { saysPending, saysConfirmed } from "#lib/dusk/test-helpers/pending.js";
import { afterAll, afterEach, describe, expect, it, vi } from "vitest";

import * as fixtures from "#lib/mock-data/index.js";

import {
  addCountAndUnique,
  transformBlock,
  transformSearchResult,
  transformTransaction,
} from "#lib/chain-info/index.js";

import { duskAPI as api } from "..";

describe("duskAPI", () => {
  const fetchSpy = vi.spyOn(global, "fetch");
  const node = new URL(import.meta.env.VITE_NODE_URL, import.meta.url);
  const fakeID = "some-id";
  const apiGetOptions = {
    headers: {
      Accept: "application/json",
      "Accept-Charset": "utf-8",
      Connection: "Keep-Alive",
    },
    method: "GET",
  };

  const gqlExpectedURL = new URL("/on/graphql/query", node);
  /** @param {unknown[]} replies */
  function answer(...replies) {
    for (const reply of replies)
      fetchSpy.mockResolvedValueOnce(Response.json(reply));
  }
  const {
    gqlBlock: { block },
    gqlBlocks: { blocks },
    gqlTransactions: { transactions },
    gqlLatestChainInfo: latest,
    hostProvisioners,
  } = fixtures;
  const { nextBlockHash, ...header } = block.header;
  /** @param {string} hash */
  const byHash = (hash) => ({ block: { header: { hash } } });
  // Recorded wire format, independent of the query builders.
  const txFields =
    "fragment TransactionInfo on SpentTransaction { blockHash, blockHeight, blockTimestamp, err, gasSpent, id, tx { blobHashes, callData { contractId, data, fnName }, gasLimit, gasPrice, id, isDeploy, memo, txType, json } }";
  const blockFields = `${txFields} fragment BlockInfo on Block { header { hash, gasLimit, generatorBlsPubkey, height, prevBlockHash, seed, stateHash, timestamp, version }, fees, gasSpent, reward, transactions {...TransactionInfo} }`;
  /** @param {number} index @param {string} body */
  function expectQuery(index, body) {
    expect(fetchSpy.mock.calls[index][0]).toStrictEqual(gqlExpectedURL);
    expect(fetchSpy.mock.calls[index][1]).toStrictEqual({
      body,
      headers: { "Content-Type": "text/plain" },
      method: "POST",
    });
  }
  afterEach(() => {
    fetchSpy.mockReset();
    vi.unstubAllEnvs();
  });

  afterAll(() => {
    fetchSpy.mockRestore();
  });

  it("reads a single block", async () => {
    const byHeight = vi.spyOn(api, "getBlockHashByHeight");
    // The node omits the next block hash. Read it separately by height.
    answer({ block: { ...block, header } }, byHash(nextBlockHash));
    await expect(api.getBlock(fakeID)).resolves.toStrictEqual(
      transformBlock(block),
    );
    expect(fetchSpy).toHaveBeenCalledTimes(2);
    expectQuery(
      0,
      `${blockFields} query { block(hash: "some-id") {...BlockInfo} }`,
    );
    expectQuery(1, `query { block(height: 495869) { header { hash } } }`);
    expect(byHeight).toHaveBeenCalledExactlyOnceWith(header.height + 1);
    byHeight.mockRestore();
  });

  it("requests headers by height or hash", async () => {
    for (const [id, filter] of [
      ["27730", "height: 27730"],
      [fakeID, 'hash: "some-id"'],
    ]) {
      answer({ block: { header: { json: "{}" } } });
      await expect(api.getBlockDetails(id)).resolves.toBe("{}");
      expectQuery(
        fetchSpy.mock.calls.length - 1,
        `query { block(${filter}) { header { json } } }`,
      );
    }
  });
  it("rejects heights beyond the tip", async () => {
    answer({ block: null });

    await expect(api.getBlock("999999999")).rejects.toThrow();
  });

  it("reads a block hash by its height", async () => {
    answer(byHash(nextBlockHash), { block: null });
    await expect(api.getBlockHashByHeight(11)).resolves.toBe(nextBlockHash);
    await expect(api.getBlockHashByHeight(11)).resolves.toBe("");
    expect(fetchSpy).toHaveBeenCalledTimes(2);
    expectQuery(0, `query { block(height: 11) { header { hash } } }`);
    expectQuery(1, `query { block(height: 11) { header { hash } } }`);
  });

  it("reads the details of a single block", async () => {
    answer(fixtures.gqlBlockDetails);

    await expect(api.getBlockDetails(fakeID)).resolves.toBe(
      fixtures.gqlBlockDetails.block.header.json,
    );
    expectQuery(0, `query { block(hash: "some-id") { header { json } } }`);
  });

  it("reads the list of blocks", async () => {
    answer(fixtures.gqlBlocks);

    await expect(api.getBlocks(100)).resolves.toStrictEqual(
      blocks.map(transformBlock),
    );
    expect(fetchSpy).toHaveBeenCalledOnce();
    expectQuery(0, `${blockFields} query { blocks(last: 100) {...BlockInfo} }`);
  });

  it("reads the latest chain info", async () => {
    answer(latest);

    await expect(api.getLatestChainInfo(15)).resolves.toStrictEqual({
      blocks: latest.blocks.map(transformBlock),
      transactions: latest.transactions.map(transformTransaction),
    });
    expect(fetchSpy).toHaveBeenCalledOnce();
    expectQuery(
      0,
      `${blockFields} query { blocks(last: 15) {...BlockInfo}, transactions(last: 15) {...TransactionInfo} }`,
    );
  });

  it.each([true, false])(
    "returns market data with Dusk supply available: %s",
    async (available) => {
      const {
        current_price,
        market_cap,
        circulating_supply,
        price_change_percentage_24h_in_currency,
      } = fixtures.apiMarketData.market_data;
      const supply = 456000000;
      answer(fixtures.apiMarketData);
      if (available)
        fetchSpy.mockResolvedValueOnce(new Response(String(supply)));
      else
        fetchSpy.mockRejectedValueOnce(
          new Error("Supply endpoint unavailable"),
        );
      await expect(api.getMarketData()).resolves.toStrictEqual({
        circulatingSupply: available ? supply : circulating_supply,
        currentPrice: current_price,
        marketCap: available
          ? Object.fromEntries(
              Object.entries(current_price).map(([currency, value]) => [
                currency,
                supply * value,
              ]),
            )
          : market_cap,
        priceChange24h: price_change_percentage_24h_in_currency.usd,
      });
      expect(fetchSpy).toHaveBeenCalledTimes(2);
      expect(fetchSpy).toHaveBeenNthCalledWith(
        1,
        new URL(
          "https://api.coingecko.com/api/v3/coins/dusk-network?community_data=false&developer_data=false&localization=false&market_data=true&sparkline=false&tickers=false",
        ),
        apiGetOptions,
      );
      expect(fetchSpy).toHaveBeenNthCalledWith(
        2,
        "https://supply.dusk.network/",
      );
    },
  );
  it.each(["https://nodes.dusk.network", "https://nodes.dusk.network/"])(
    "joins %s to the peers path",
    async (base) => {
      vi.stubEnv("VITE_NODE_URL", base);
      const replies = fixtures.apiNodeLocations;
      answer(replies, replies);
      for (let i = 1; i <= 2; i++) {
        await expect(api.getNodeLocations()).resolves.toStrictEqual(
          addCountAndUnique(replies),
        );
        expect(fetchSpy).toHaveBeenNthCalledWith(
          i,
          new URL("https://nodes.dusk.network/on/network/peers_location"),
          { ...apiGetOptions, method: "POST" },
        );
        expect(fetchSpy).toHaveBeenCalledTimes(i);
      }
    },
  );
  it("reads the provisioner roster", async () => {
    answer(hostProvisioners);
    await expect(api.getProvisioners()).resolves.toStrictEqual(
      hostProvisioners,
    );
    expect(fetchSpy).toHaveBeenCalledOnce();
  });
  const tip = {
    block: {
      header: { hash: "abc", height: 4692520, timestamp: 1793032599 },
      transactions: [{ id: "a1" }, { id: "b2" }],
    },
  };
  it.each([
    {
      name: "node info",
      read: api.getNodeInfo,
      reply: fixtures.apiNodeInfo,
      expected: fixtures.apiNodeInfo,
    },
    {
      name: "chain tip",
      read: api.getChainTip,
      reply: tip,
      expected: {
        date: new Date(1793032599000),
        hash: "abc",
        height: 4692520,
        transactions: 2,
      },
    },
  ])(
    "shares concurrent requests for $name only until settled",
    async ({ read, reply, expected }) => {
      answer(reply, reply);
      const [first, second] = await Promise.all([read(), read()]);
      expect(first).toStrictEqual(expected);
      expect(second).toBe(first);
      expect(fetchSpy).toHaveBeenCalledOnce();
      if (reply === tip)
        expectQuery(
          0,
          "query { block(height: -1) { header { hash height timestamp } transactions { id } } }",
        );
      await expect(read()).resolves.toStrictEqual(expected);
      expect(fetchSpy).toHaveBeenCalledTimes(2);
    },
  );
  it("posts plain GraphQL without variables and retains each HTTP error response", async () => {
    const queries = [
      () => api.getBlock(fakeID),
      () => api.getBlockDetails(fakeID),
      () => api.getBlockHashByHeight(11),
      () => api.getBlocks(100),
      () => api.getBlocksAfter(10, 25),
      () => api.getChainTip(),
      () => api.getLatestChainInfo(15),
      () => api.getTransaction(fakeID),
      () => api.getTransactions(25),
      () => api.getTransactionsAfter(10, 25),
      () => api.getTransactionsById([fakeID]),
      () => api.getTransactionsIn([[10, 25]]),
      () => api.search("1".repeat(64)),
      () => api.search("123456"),
    ];

    // All queries must preserve the response on failure and use a simple POST.
    for (const [i, query] of queries.entries()) {
      const response = new Response("", { status: 404 });
      fetchSpy.mockResolvedValueOnce(response);
      await expect(query()).rejects.toThrow(
        expect.objectContaining({ cause: response }),
      );
      expectQuery(i, expect.any(String));
      expect(fetchSpy.mock.calls[i][1]?.body).not.toMatch(/\$\w/);
    }
    expect(fetchSpy).toHaveBeenCalledTimes(queries.length);
  });
  it("escapes hash searches as GraphQL strings", async () => {
    const tricky = `${"a".repeat(30)}") { id } evil: tx(hash: "${"b".repeat(8)}`;

    expect(tricky).toHaveLength(64);
    answer({ block: null, tx: null });

    await api.search(tricky);

    expect(fetchSpy.mock.calls[0][1]?.body).toBe(
      `query { block(hash: ${JSON.stringify(tricky)}) { header { hash } }, tx(hash: ${JSON.stringify(tricky)}) { id } }`,
    );
  });

  it("merges ranges newest first in block order", async () => {
    const [a, b, c] = transactions;

    answer({
      r0: [
        { ...a, blockHeight: 300 },
        { ...b, blockHeight: 399 },
        { ...c, blockHeight: 399 },
      ],
      r1: [],
    });

    await expect(
      api.getTransactionsIn([
        [200, 399],
        [0, 199],
      ]),
    ).resolves.toStrictEqual(
      [
        { ...b, blockHeight: 399 },
        { ...c, blockHeight: 399 },
        { ...a, blockHeight: 300 },
      ].map(transformTransaction),
    );
    expect(fetchSpy.mock.calls[0][1]?.body).toContain(
      "r0: blockTxs(range: [200, 399]) {...TransactionInfo} r1: blockTxs(range: [0, 199]) {...TransactionInfo}",
    );
  });

  it("preserves ID order and skips unknown IDs", async () => {
    const [first, second] = transactions;

    answer({ tx0: second, tx1: null, tx2: first });

    await expect(
      api.getTransactionsById([second.id, "unknown", first.id]),
    ).resolves.toStrictEqual([second, first].map(transformTransaction));
    expect(fetchSpy).toHaveBeenCalledOnce();
    expect(fetchSpy.mock.calls[0][1]?.body).toContain(
      `tx0: tx(hash: "${second.id}") { ...TransactionInfo } tx1: tx(hash: "unknown") { ...TransactionInfo } tx2: tx(hash: "${first.id}") { ...TransactionInfo }`,
    );
    await expect(api.getTransactionsById([])).resolves.toStrictEqual([]);
    expect(fetchSpy).toHaveBeenCalledOnce();
  });

  it("reads a bounded suffix with its anchor", async () => {
    const oldestFirst = [...blocks.slice(0, 3)].reverse();

    answer({
      anchor: { header: { hash: "abc" } },
      blocks: oldestFirst,
    });

    await expect(api.getBlocksAfter(10, 25)).resolves.toStrictEqual({
      anchor: "abc",
      blocks: blocks.slice(0, 3).map(transformBlock),
    });
    expect(fetchSpy).toHaveBeenCalledOnce();
    expectQuery(
      0,
      `${blockFields} query { anchor: block(height: 10) { header { hash } }, blocks(range: [11, 25]) {...BlockInfo} }`,
    );
  });

  it("reads transactions with their ancestry", async () => {
    const [newer, older] = blocks.filter((block) => block.transactions.length);

    answer({
      anchor: null,
      blocks: [
        { header: older.header, transactions: older.transactions },
        { header: newer.header, transactions: newer.transactions },
      ],
    });

    await expect(
      api.getTransactionsAfter(older.header.height - 1, newer.header.height),
    ).resolves.toStrictEqual({
      anchor: null,
      blocks: [newer, older].map(({ header }) => ({
        hash: header.hash,
        height: header.height,
        prevblockhash: header.prevBlockHash,
      })),
      transactions: [...newer.transactions, ...older.transactions].map(
        transformTransaction,
      ),
    });
    expect(fetchSpy).toHaveBeenCalledOnce();
    expectQuery(
      0,
      `${txFields} query { anchor: block(height: 1365376) { header { hash } }, blocks(range: [1365377, 1365383]) { header { hash, height, prevBlockHash }, transactions {...TransactionInfo} } }`,
    );
  });

  const address = hostProvisioners[0].key;
  it.each([
    [123120, 362880000000n, 999637120000000n, 31027186n, 10],
    [3086640, 13102790940789549n, 1048434300000001n, 9007199254740993n, 0],
  ])(
    "reads exact stake at eligibility %i",
    async (eligibility, active, inactive, reward, faults) => {
      answer({
        amount: {
          eligibility: String(eligibility),
          locked: String(inactive),
          value: String(active),
        },
        faults,
        hard_faults: 0,
        reward: String(reward),
      });
      await expect(api.getStake(address)).resolves.toStrictEqual({
        active,
        inactive,
        reward,
        eligibility,
        faults,
        hardFaults: 0,
      });
      expect(fetchSpy).toHaveBeenCalledOnce();
      const [url, init] = fetchSpy.mock.calls[0];
      expect(String(url)).toBe(
        new URL(`/on/contracts:${stake}/get_stake`, node).href,
      );
      expect(init).toMatchObject({
        body: JSON.stringify(address),
        headers: { "Content-Type": "application/json" },
        method: "POST",
      });
    },
  );
  it("returns null for an unknown staker", async () => {
    answer(null);

    await expect(api.getStake(address)).resolves.toBeNull();
  });

  const transactionQuery = `${txFields} query { tx(hash: "some-id") { ...TransactionInfo tx { json } } }`;
  it("reads a single transaction", async () => {
    answer(fixtures.gqlTransaction);

    await expect(api.getTransaction(fakeID)).resolves.toStrictEqual(
      transformTransaction(fixtures.gqlTransaction.tx),
    );
    expect(fetchSpy).toHaveBeenCalledOnce();
    expectQuery(0, transactionQuery);
  });

  it("reads the list of transactions", async () => {
    answer(fixtures.gqlTransactions);

    await expect(api.getTransactions(100)).resolves.toStrictEqual(
      transactions.map(transformTransaction),
    );
    expect(fetchSpy).toHaveBeenCalledOnce();
    expectQuery(
      0,
      `${txFields} query { transactions(last: 100) {...TransactionInfo} }`,
    );
  });

  it.each([
    "1".repeat(64),
    "2".repeat(64),
    "fda46b4e06cc78542db9c780adbaee83a27fdf917de653e8ac34294cf924dd63",
    "123456",
  ])("searches %s by hash before considering height", async (id) => {
    const result = /^[12]{64}$/.test(id)
      ? byHash(id)
      : fixtures.gqlSearchPossibleResults[0];
    answer(result);
    await expect(api.search(id)).resolves.toStrictEqual(
      transformSearchResult(result),
    );
    expect(fetchSpy).toHaveBeenCalledOnce();
    expectQuery(
      0,
      id === "123456"
        ? "query { block(height: 123456) { header { hash } } }"
        : `query { block(hash: "${id}") { header { hash } }, tx(hash: "${id}") { id } }`,
    );
  });
  it("handles an empty search reply", async () => {
    answer(null);
    await expect(api.search("42")).resolves.toBeNull();
  });
  it("skips invalid input locally", async () => {
    await expect(api.search("abc")).resolves.toStrictEqual(null);

    expect(fetchSpy).not.toHaveBeenCalled();
  });

  function expectPendingQueries() {
    expectQuery(0, transactionQuery);
    expectQuery(1, 'query { mempoolTx(hash: "some-id") { isDeploy } }');
  }
  it("describes a pending transaction", async () => {
    answer({ tx: null }, { mempoolTx: true });

    const message = await api.getTransaction(fakeID);

    // Words for the processing banner, which say it waits for a block, and
    // never that it's confirmed.
    expect(message).toBeTypeOf("string");

    const words = /** @type {string} */ (message);

    expect(words).toMatch(/\w/);
    expect(saysPending(words)).toBe(true);
    expect(saysConfirmed(words)).toBe(false);

    expect(fetchSpy).toHaveBeenCalledTimes(2);
    expectPendingQueries();
  });

  it("rejects absent transactions", async () => {
    answer({ tx: null }, { mempoolTx: null });

    await expect(api.getTransaction(fakeID)).rejects.toThrow();

    expect(fetchSpy).toHaveBeenCalledTimes(2);
    expectPendingQueries();
  });
});
