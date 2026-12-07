import { describe, expect, it } from "vitest";

import { gqlBlock } from "#lib/mock-data/index.js";

import { transformBlock } from "..";

describe("transformBlock", () => {
  const blockData = gqlBlock.block;
  const expectedBlock = {
    header: {
      date: new Date(blockData.header.timestamp * 1000),
      feespaid: 580718,
      generator: blockData.header.generatorBlsPubkey,
      hash: "bd5c99bb720b03500e89f103fe66113ba62f2e124ed9651563f38fd15977719f",
      height: 495868,
      nextblockhash:
        "6011556208a85e6001bd01ccbf936486b91318a7f6cbcf7ab810adf6fae34204",
      prevblockhash:
        "07b74b35c2c7cf8f41426cd0870bafa1a2c7adee3fdd876643548096186fc4cb",
      reward: 16000000000,
      seed: "af15447e3a004a79d4ae8b084f7b76b78d95880bb63e1cfa79250a310731f52e6d84ee42a5d6fc2cb99c5b1f489761f6",
      statehash:
        "20bb0a677b93f084afadfd34bec3ac3feee33a020b81d9549afa2268e8543acb",
    },
    transactions: {
      data: [
        {
          amount: undefined,
          blobHashes: [],
          blockhash:
            "bd5c99bb720b03500e89f103fe66113ba62f2e124ed9651563f38fd15977719f",
          blockheight: 495868,
          contract: undefined,
          date: new Date(blockData.transactions[0].blockTimestamp * 1000),
          deposit: 0,
          feepaid: 290866n,
          from: undefined,
          gaslimit: 500000000,
          gasprice: 1,
          gasspent: 290866,
          memo: blockData.transactions[0].tx.memo,
          method: "transfer",
          nonce: undefined,
          payload: {},
          success: true,
          to: undefined,
          txerror: "",
          txid: "3a3f6f90a1012ae751b4448bcb8e98def0ba2b18170239bd69fcf8e2e37f0602",
          txtype: "Moonlight",
        },
        {
          amount: undefined,
          blobHashes: [],
          blockhash:
            "bd5c99bb720b03500e89f103fe66113ba62f2e124ed9651563f38fd15977719f",
          blockheight: 495868,
          contract: undefined,
          date: new Date(blockData.transactions[1].blockTimestamp * 1000),
          deposit: 0,
          feepaid: 289852n,
          from: undefined,
          gaslimit: 500000000,
          gasprice: 1,
          gasspent: 289852,
          memo: blockData.transactions[1].tx.memo,
          method: "transfer",
          nonce: undefined,
          payload: {},
          success: true,
          to: undefined,
          txerror: "",
          txid: "07bfabea1d94c16f2dc3697fa642f6cecea6e81bf76b9644efbb6e2723b76d00",
          txtype: "Phoenix",
        },
      ],
      stats: {
        averageGasPrice: 1,
        gasLimit: 5000000000,
        gasUsed: 580718,
      },
    },
  };

  it("should transform a block received from the API into the format used by the Explorer", () => {
    expect(transformBlock(blockData)).toStrictEqual(expectedBlock);
  });

  it("should set zero as the average gas price if the gas spent isn't greater than zero", () => {
    expect(transformBlock({ ...blockData, gasSpent: 0 })).toStrictEqual({
      ...expectedBlock,
      transactions: {
        ...expectedBlock.transactions,
        stats: {
          ...expectedBlock.transactions.stats,
          averageGasPrice: 0,
          gasUsed: 0,
        },
      },
    });
  });

  it("should set an empty string to the `generator` if the node gives none", () => {
    expect(
      transformBlock({
        ...blockData,
        header: { ...blockData.header, generatorBlsPubkey: undefined },
      }),
    ).toStrictEqual({
      ...expectedBlock,
      header: { ...expectedBlock.header, generator: "" },
    });
  });

  it("should set an empty string to the `nextblockhash` if it's missing", () => {
    const blockWithoutNextHash = {
      ...blockData,
      header: { ...blockData.header, nextBlockHash: undefined },
    };

    expect(transformBlock(blockWithoutNextHash)).toStrictEqual({
      ...expectedBlock,
      header: { ...expectedBlock.header, nextblockhash: "" },
    });
  });
});
