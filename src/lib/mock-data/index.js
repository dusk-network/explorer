import { encodeBase58 } from "@dusk-network/networks/account";
import stakes from "./stakes.json";
export { default as apiMarketData } from "./api-market-data.json";
export { default as apiNodeInfo } from "./api-node-info.json";
export { default as apiNodeLocations } from "./api-node-locations.json";
export { default as apiStats } from "./api-stats.json";
export { default as gqlBlock } from "./gql-block.json";
export { default as gqlBlockDetails } from "./gql-block-details.json";
export { default as gqlBlocks } from "./gql-blocks.json";
export { default as gqlLatestChainInfo } from "./gql-latest-chain-info.json";
export { default as gqlSearchPossibleResults } from "./gql-search-possible-results.json";
export { default as gqlTransaction } from "./gql-transaction.json";
import gqlTransactionsSample from "./gql-transactions.json";
import hostProvisionersSample from "./host-provisioners.json";
export { default as nodeLocationsCount } from "./node-locations.count.json";

export { default as accounts } from "./accounts.json";

// Keep the recorded stake distribution (including below-minimum and zero
// stakes). Only the first accounts need real keys and distinct owner types.
export const hostProvisioners = [
  ...hostProvisionersSample,
  ...stakes.map((amount, i) => {
    const key = encodeBase58(new Uint8Array(96).fill(i + 1));
    return {
      ...hostProvisionersSample[0],
      amount,
      key,
      owner: { Account: key },
    };
  }),
];

// Enough distinct transactions to exercise paging across block boundaries.
const samples = gqlTransactionsSample.transactions;
export const gqlTransactions = {
  transactions: Array.from({ length: 100 }, (_, i) => {
    const sample = samples[i % samples.length];
    if (i < samples.length) return sample;
    const id = i.toString(16).padStart(64, "0");
    return { ...sample, id, tx: { ...sample.tx, id } };
  }),
};
