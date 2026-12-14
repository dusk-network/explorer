import { describe, expect, it, vi } from "vitest";

import { followBlocks, followChainInfo, followTransactions } from "..";

/**
 * @param {string} txid
 * @param {number} blockheight
 * @param {string} [blockhash]
 */
const tx = (txid, blockheight, blockhash = `hash-${blockheight}`) =>
  /** @type {Transaction} */ ({ blockhash, blockheight, txid });

/** @param {{ header: { height: number } }[]} blocks */
const heights = (blocks) => blocks.map(({ header }) => header.height);

/** @param {Transaction[]} transactions */
const ids = (transactions) => transactions.map(({ txid }) => txid);

/**
 * A chain the node answers from: its blocks by height, up to `tip`.
 *
 * @param {number} [tip]
 * @param {Record<number, string[]>} [txs] Transaction IDs by height
 */
function makeChain(tip = 10, txs = {}) {
  /** @type {Block[]} */
  const blocks = [];
  /** @param {number} height @param {string[]} [ids] @param {string} [hash] */
  function add(height, ids = [], hash = `hash-${height}`) {
    const prevblockhash =
      blocks[height - 1]?.header.hash ?? `hash-${height - 1}`;
    blocks[height] = /** @type {Block} */ ({
      header: { hash, height, prevblockhash },
      transactions: { data: ids.map((id) => tx(id, height, hash)) },
    });
  }
  for (let h = 1; h <= tip; h++) add(h, txs[h]);
  /** @param {number} from @param {number} to */
  const between = (from, to) =>
    blocks.slice(Math.max(from, 1), to + 1).reverse();
  /** @param {Block[]} range */
  const transactions = (range) => range.flatMap((b) => b.transactions.data);
  /** @param {number} n */
  const last = (n) => between(blocks.length - n, blocks.length - 1);
  /** @param {number} n */
  const lastTransactions = (n) => transactions(last(blocks.length)).slice(0, n);
  /** @param {number} from @param {number} to */
  const after = (from, to) => ({
    anchor: blocks[from]?.header.hash ?? null,
    blocks: between(from + 1, to),
  });
  const api = {
    getBlocks: vi.fn(async (/** @type {number} */ n) => last(n)),
    getBlocksAfter: vi.fn(
      async (/** @type {number} */ from, /** @type {number} */ to) =>
        after(from, to),
    ),
    getLatestChainInfo: vi.fn(async (/** @type {number} */ n) => ({
      blocks: last(n),
      transactions: lastTransactions(n),
    })),
    getChainTip: vi.fn(async () => {
      const { hash, height } = last(1)[0].header;
      return { date: new Date(0), hash, height };
    }),
    getTransactions: vi.fn(async (/** @type {number} */ n) =>
      lastTransactions(n),
    ),
    getTransactionsAfter: vi.fn(
      async (/** @type {number} */ from, /** @type {number} */ to) => {
        const { anchor, blocks } = after(from, to);
        return {
          anchor,
          blocks: blocks.map(({ header: { hash, height, prevblockhash } }) => ({
            hash,
            height,
            prevblockhash,
          })),
          transactions: transactions(blocks),
        };
      },
    ),
    getTransactionsIn: vi.fn(async (/** @type {number[][]} */ ranges) =>
      ranges.flatMap(([from, to]) => {
        if (to - from + 1 > 200)
          throw new Error("range too large (max 200 blocks)");
        return transactions(between(from, to));
      }),
    ),
  };
  return { chain: { add, between, last, lastTransactions }, api };
}
function blockList() {
  const { chain, api } = makeChain();
  return { chain, api, read: followBlocks(api) };
}
function txList(
  tip = 10,
  /** @type {Record<number,string[]>} */ txs = { 9: ["i1"] },
) {
  const { chain, api } = makeChain(tip, txs);
  return { chain, api, read: followTransactions(api) };
}
describe("followBlocks", () => {
  it("follows new blocks incrementally", async () => {
    const { chain, api, read } = blockList();

    expect(heights(await read(5))).toStrictEqual([10, 9, 8, 7, 6]);
    expect(api.getBlocks).toHaveBeenCalledOnce();
    expect(api.getBlocks).toHaveBeenCalledWith(5);
    expect(api.getBlocksAfter).not.toHaveBeenCalled();

    chain.add(11);
    chain.add(12);

    expect(heights(await read(5))).toStrictEqual([12, 11, 10, 9, 8]);
    expect(api.getBlocksAfter).toHaveBeenCalledOnce();
    expect(api.getBlocksAfter).toHaveBeenLastCalledWith(10, 15);

    // Nothing new: the same blocks.
    expect(heights(await read(5))).toStrictEqual([12, 11, 10, 9, 8]);
    expect(api.getBlocksAfter).toHaveBeenLastCalledWith(12, 17);
    expect(api.getBlocks).toHaveBeenCalledOnce();
  });

  it("refreshes row identities on each read", async () => {
    const { read } = blockList();
    const first = await read(3);
    const second = await read(3);

    expect(second).toStrictEqual(first);
    second.forEach((b, i) => expect(b).not.toBe(first[i]));
  });

  it.each([true, false])(
    "reloads replaced blocks (anchor current: %s)",
    async (current) => {
      const { chain, api, read } = blockList();
      await read(5);
      // Block 10 was replaced between the two parts of the read.
      chain.add(10, [], "another-hash");
      chain.add(11);
      if (!current)
        api.getBlocksAfter.mockResolvedValueOnce({
          anchor: "hash-10",
          blocks: chain.between(11, 15),
        });

      const blocks = await read(5);

      expect(heights(blocks)).toStrictEqual([11, 10, 9, 8, 7]);
      expect(blocks[1].header.hash).toBe("another-hash");
      expect(api.getBlocks).toHaveBeenCalledTimes(2);
    },
  );

  it("reloads on range overflow", async () => {
    const { chain, api, read } = blockList();

    await read(5);

    for (let h = 11; h <= 30; h++) {
      chain.add(h);
    }

    expect(heights(await read(5))).toStrictEqual([30, 29, 28, 27, 26]);
    expect(api.getBlocksAfter).toHaveBeenCalledWith(10, 15);
    expect(api.getBlocks).toHaveBeenCalledTimes(2);
  });

  it("reloads after failure or a size change", async () => {
    const { chain, api, read } = blockList();

    await read(5);
    api.getBlocksAfter.mockRejectedValueOnce(new Error("offline"));

    await expect(read(5)).rejects.toThrow("offline");

    chain.add(11);

    expect(heights(await read(5))).toStrictEqual([11, 10, 9, 8, 7]);
    expect(api.getBlocks).toHaveBeenCalledTimes(2);

    expect(heights(await read(3))).toStrictEqual([11, 10, 9]);
    expect(api.getBlocks).toHaveBeenCalledTimes(3);
  });

  it("serializes overlapping reads", async () => {
    const { chain, api, read } = blockList();

    await read(5);
    chain.add(11);

    const [a, b] = await Promise.all([read(5), read(5)]);

    expect(heights(a)).toStrictEqual([11, 10, 9, 8, 7]);
    expect(heights(b)).toStrictEqual([11, 10, 9, 8, 7]);
    expect(api.getBlocksAfter.mock.calls).toStrictEqual([
      [10, 15],
      [11, 16],
    ]);
  });
});

describe("followChainInfo", () => {
  it("derives transactions from new blocks", async () => {
    const { chain, api } = makeChain(10, {
      4: ["d1"],
      7: ["g1", "g2"],
      9: ["i1"],
    });
    const read = followChainInfo(api);
    const first = await read(3);

    expect(heights(first.blocks)).toStrictEqual([10, 9, 8]);
    expect(ids(first.transactions)).toStrictEqual(["i1", "g1", "g2"]);

    chain.add(11, ["k1", "k2"]);
    chain.add(12);

    const second = await read(3);

    expect(heights(second.blocks)).toStrictEqual([12, 11, 10]);
    expect(ids(second.transactions)).toStrictEqual(["k1", "k2", "i1"]);
    expect(api.getLatestChainInfo).toHaveBeenCalledOnce();
    expect(api.getBlocksAfter).toHaveBeenCalledWith(10, 13);
  });

  it("includes transactions missing from the first read", async () => {
    const { chain, api } = makeChain(10, { 7: ["g1"], 10: ["j1"] });

    // The transactions were read just before block 10.
    api.getLatestChainInfo.mockResolvedValueOnce({
      blocks: chain.last(3),
      transactions: [tx("g1", 7)],
    });

    const info = await followChainInfo(api)(3);

    expect(ids(info.transactions)).toStrictEqual(["j1", "g1"]);
  });

  it("deduplicates transactions ahead of their block", async () => {
    const { chain, api } = makeChain(11, { 7: ["g1"], 11: ["k1"] });
    const read = followChainInfo(api);

    // The blocks were read just before block 11, the transactions after.
    api.getLatestChainInfo.mockResolvedValueOnce({
      blocks: chain.between(8, 10),
      transactions: chain.lastTransactions(3),
    });

    expect(ids((await read(3)).transactions)).toStrictEqual(["k1", "g1"]);

    const info = await read(3);

    expect(heights(info.blocks)).toStrictEqual([11, 10, 9]);
    expect(ids(info.transactions)).toStrictEqual(["k1", "g1"]);
  });

  it("excludes transactions orphaned during the read", async () => {
    const { chain, api } = makeChain(10, { 9: ["i1"], 10: ["j1"] });
    const read = followChainInfo(api);

    // The transactions were read before block 10 was replaced, the blocks after.
    const transactions = chain.lastTransactions(3);

    chain.add(10, ["j2"], "another-hash");
    api.getLatestChainInfo.mockResolvedValueOnce({
      blocks: chain.last(3),
      transactions,
    });

    expect(ids((await read(3)).transactions)).toStrictEqual(["j2", "i1"]);

    // The next blocks follow the new block 10: nothing is read again.
    chain.add(11);

    expect(ids((await read(3)).transactions)).toStrictEqual(["j2", "i1"]);
    expect(api.getLatestChainInfo).toHaveBeenCalledOnce();
  });

  it("reloads on a replaced head", async () => {
    const { chain, api } = makeChain(10, { 9: ["i1"] });
    const read = followChainInfo(api);

    await read(3);
    chain.add(10, ["j2"], "another-hash");

    const info = await read(3);

    expect(ids(info.transactions)).toStrictEqual(["j2", "i1"]);
    expect(api.getLatestChainInfo).toHaveBeenCalledTimes(2);
  });
});

describe("followTransactions", () => {
  const busyList = () => txList(10, { 3: ["c1"], 6: ["f1", "f2"], 9: ["i1"] });
  it("reads the tip before following transactions", async () => {
    const { chain, api, read } = busyList();

    expect(ids(await read(3))).toStrictEqual(["i1", "f1", "f2"]);
    expect(api.getChainTip.mock.invocationCallOrder[0]).toBeLessThan(
      api.getTransactions.mock.invocationCallOrder[0],
    );

    chain.add(11, ["k1"]);
    chain.add(12);

    expect(ids(await read(3))).toStrictEqual(["k1", "i1", "f1"]);
    expect(api.getTransactionsAfter).toHaveBeenLastCalledWith(10, 209);

    chain.add(13, ["m1"]);

    expect(ids(await read(3))).toStrictEqual(["m1", "k1", "i1"]);
    expect(api.getTransactionsAfter).toHaveBeenLastCalledWith(12, 211);
    expect(api.getTransactions).toHaveBeenCalledOnce();
  });

  it("deduplicates transactions ahead of the tip", async () => {
    const { api, read } = txList(11, { 9: ["i1"], 11: ["k1"] });

    // The last block was read before block 11, the transactions after it.
    api.getChainTip.mockResolvedValueOnce({
      date: new Date(0),
      hash: "hash-10",
      height: 10,
    });

    expect(ids(await read(3))).toStrictEqual(["k1", "i1"]);
    expect(ids(await read(3))).toStrictEqual(["k1", "i1"]);
  });

  it.each([true, false])(
    "reloads transactions after replacement (anchor current: %s)",
    async (current) => {
      const { chain, api, read } = txList();
      await read(3);
      // Block 10 was replaced between the two parts of the read.
      chain.add(10, ["j1"], "another-hash");
      if (!current) {
        chain.add(11, ["k1"]);
        api.getTransactionsAfter.mockResolvedValueOnce({
          anchor: "hash-10",
          blocks: [
            { hash: "hash-11", height: 11, prevblockhash: "another-hash" },
          ],
          transactions: [tx("k1", 11)],
        });
      }
      expect(ids(await read(3))).toStrictEqual(
        current ? ["j1", "i1"] : ["k1", "j1", "i1"],
      );
      expect(api.getTransactions).toHaveBeenCalledTimes(2);
    },
  );

  it("reloads on range overflow", async () => {
    const { chain, api, read } = txList();

    await read(3);

    for (let h = 11; h <= 400; h++) {
      chain.add(h, h === 400 ? ["x1"] : []);
    }

    expect(ids(await read(3))).toStrictEqual(["x1", "i1"]);
    expect(api.getTransactions).toHaveBeenCalledTimes(2);
  });

  it("reloads after failure", async () => {
    const { api, read } = txList();

    await read(3);
    api.getTransactionsAfter.mockRejectedValueOnce(new Error("offline"));

    await expect(read(3)).rejects.toThrow("offline");
    expect(ids(await read(3))).toStrictEqual(["i1"]);
    expect(api.getTransactions).toHaveBeenCalledTimes(2);
  });

  it("extends the page through the oldest partial block", async () => {
    // Two transactions a block over the last 3,000 blocks.
    /** @type {Record<number, string[]>} */
    const txs = {};

    for (let h = 1; h <= 3_000; h++) {
      txs[h] = h % 10 === 0 ? [`a${h}`, `b${h}`] : [];
    }

    const { chain, api, read } = txList(3_000, txs);

    // 25 cut a block in two.
    expect(ids(await read(25))).toStrictEqual(ids(chain.lastTransactions(25)));

    const more = await read(50);

    expect(ids(more)).toStrictEqual(ids(chain.lastTransactions(50)));
    expect(api.getTransactions).toHaveBeenCalledOnce();
    expect(api.getTransactionsIn).toHaveBeenCalledOnce();

    // And on: the next ones, each once, in order.
    expect(ids(await read(75))).toStrictEqual(ids(chain.lastTransactions(75)));
    expect(api.getTransactions).toHaveBeenCalledOnce();
  });

  it("retains overflow for the next page", async () => {
    const { chain, api, read } = busyList();

    expect(ids(await read(3))).toStrictEqual(["i1", "f1", "f2"]);

    chain.add(11, ["k1"]);

    expect(ids(await read(3))).toStrictEqual(["k1", "i1", "f1"]);
    expect(ids(await read(4))).toStrictEqual(["k1", "i1", "f1", "f2"]);
    expect(api.getTransactionsIn).not.toHaveBeenCalled();
    expect(api.getTransactions).toHaveBeenCalledOnce();
  });

  it("reloads when older blocks cannot fill the page", async () => {
    const { api, read } = txList(5_000, {
      10: ["z1"],
      4_990: ["x1"],
      5_000: ["y1"],
    });

    await read(2);

    expect(ids(await read(3))).toStrictEqual(["y1", "x1", "z1"]);
    expect(api.getTransactionsIn).toHaveBeenCalledTimes(2);
    expect(api.getTransactions).toHaveBeenCalledTimes(2);
  });
});
