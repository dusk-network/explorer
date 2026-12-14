import { gqlTransaction } from "#lib/mock-data/index.js";
import { transformTransaction } from "#lib/chain-info/index.js";
export const transaction = transformTransaction(gqlTransaction.tx);
export const sender = String(transaction.from);
export const receiver = String(transaction.to);
export const stake =
  "0200000000000000000000000000000000000000000000000000000000000000";
export const bridge =
  "2257e5f8ff49cf7c9704a14ca35acbf48eb7ade11a079d98d5cd5655eea1b31d";

// A 0.5 DUSK deposit to DuskEVM on testnet, which pays 0x5A3d…8a01.
export const recipient = "0x5A3d8e1B7c2f4A6b9e0D1C3f5A7b9C2D4e6F8a01";
export const deposit = {
  ...transaction,
  amount: 0,
  contract: bridge,
  deposit: 500_000_000,
  method: "depositETHToWithValue",
  payload: {
    call: {
      contract: bridge,
      fn_args: "AGXNHQAAAABaPY4bfC9Ka54NHD9ae5wtTm+KAUANAwDg////AAAAAA==",
      fn_name: "depositETHToWithValue",
    },
  },
  to: null,
};

export const call = {
  ...transaction,
  amount: 0,
  contract: stake,
  deposit: 0,
  to: null,
};

export const arrival =
  "0x029e2c6ebfe60452800c97eaa2ac36f40039812679c9cee414ea6a8b1877d61b";
/** The L2 bridge paid the deposit 36 seconds after its block.
 * @param {object|null} [next] @param {string} [value] */
export const payment = (next = null, value = "500000000000000000") =>
  Response.json({
    items: [
      {
        from: { hash: "0x4200000000000000000000000000000000000010" },
        success: true,
        timestamp: "2024-04-16T06:39:45.000000Z",
        transaction_hash: arrival,
        value,
      },
    ],
    next_page_params: next,
  });

// Network IDs pinned independently of the network definitions.
export const relayer =
  "51ced4fad52fc590def2736969c9e3e30013275a996c53714b81d8a08774aa37";
export const bscBridge =
  "24jFms4JqYdWb19jFn3CUjNUQz1AeRozYnwsHuUkLbXAj2gRBq598aLAJmqmsaPcsCNJTgTaJTaUZCXpT3s9UeWBsHTmd5hQx95JymZSUsmtwoibiB8AMp4bZjAiLMjmAH3x";
export const portal =
  "14eeb3d4021aff09af2c515603a01f8d956a7f6411d11a1b1c0b0561a93fb1b9";
export const pool =
  "6fdfdc713a18fc6ca2ad20eb2b4a3305a935ef47d6a872d9a4df8bc9fd9d169e";
