import { describe, expect, it } from "vitest";

import { gqlTransaction } from "#lib/mock-data/index.js";

import { transformTransaction } from "..";

describe("transformTransaction", () => {
  const tx = gqlTransaction.tx;
  const from =
    "kT5BamV2Xq6JpnoCq9ux7EmYRShdg4W1sLzyGFUqicmZTqxeMWLiTGpBWNhpjiPtKqvWFFmdxVBAjts3oEnZgPfuiyTRwDdASJQjTSy7wNhHdCeKtzExREcXZsmmMRLwKbXj";
  const to =
    "mHWZo9qYUhqp2SEmtWN7EuDKFwVrjgdEyzpHdfLB6R9scRAq5EkUQyLB9fBfCGt1wjxfEpFxHq9MBPVVPY3Lk3JKnQLWZzj7UYAR4mGmeGQZwCaeCS8uA63ZPKnGpjiUnj";
  const expectedTx = {
    amount: 9812378912731,
    blobHashes: [],
    blockhash:
      "3c6e4018cfa86723e50644e33d3990bc27fc794f6b49fbf6290e4d308e07bd2d",
    blockheight: 487166,
    contract: undefined,
    date: new Date(tx.blockTimestamp * 1000),
    deposit: 0,
    feepaid: 290766n,
    from: from,
    gaslimit: 500000000,
    gasprice: 1,
    gasspent: 290766,
    json: tx.tx.json,
    memo: tx.tx.memo,
    method: "transfer",
    nonce: 156,
    payload: {
      call: null,
      deposit: 0,
      fee: {
        gas_limit: "2500000",
        gas_price: "1",
        refund_address: from,
      },
      is_deploy: false,
      memo: null,
      nonce: 156,
      receiver: to,
      sender: from,
      type: "moonlight",
      value: 9812378912731,
    },

    success: true,
    to: to,
    txerror: "",
    txid: "4877687c2dbf154248d3ddee9ba0d81e3431f39056f82a46819da041d4ac0e04",
    txtype: "Moonlight",
  };

  it("maps a spent transaction", () => {
    expect(transformTransaction(tx)).toStrictEqual(expectedTx);
  });

  const contractId = "02" + "0".repeat(62);
  const callData = { contractId, fnName: "stake" };
  const hashes = [
    "3656d71948baff2091090423f3b07701223b00d1a10942e44afe644a30865423",
    "d26d6ebba9bfb0504040eadec111627f9f562c358f40e035ea9011b48ed7b55b",
  ];
  it.each([
    [callData, false, null, "stake"],
    [callData, true, null, "deploy"],
    [null, true, null, "deploy"],
    [callData, true, hashes, "blob"],
  ])(
    "prioritizes blobs, deploys and calls in order (%j, %s, %j)",
    (callData, isDeploy, blobHashes, method) => {
      expect(
        transformTransaction({
          ...tx,
          tx: { ...tx.tx, callData, isDeploy, blobHashes },
        }),
      ).toStrictEqual({
        ...expectedTx,
        blobHashes: blobHashes ?? [],
        contract: callData?.contractId,
        method,
      });
    },
  );
  it("keeps a call’s deposit separate", () => {
    const payload = {
      ...JSON.parse(tx.tx.json),
      deposit: 547249940382,
      receiver: null,
      value: 0,
    };
    const data = {
      ...tx,
      tx: { ...tx.tx, callData, json: JSON.stringify(payload) },
    };
    expect(transformTransaction(data)).toStrictEqual({
      ...expectedTx,
      amount: 0,
      contract: data.tx.callData.contractId,
      deposit: 547249940382,
      json: data.tx.json,
      method: "stake",
      payload,
      to: null,
    });
  });

  it("retains the failure message", () => {
    const data = {
      ...tx,
      err: "Some error message",
    };
    const expected = {
      ...expectedTx,
      success: false,
      txerror: data.err,
    };

    expect(transformTransaction(data)).toStrictEqual(expected);
  });
});
