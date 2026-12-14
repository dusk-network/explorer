import {
  relayer,
  bscBridge,
  recipient as address,
} from "#lib/mock-data/transactions.js";
import { describe, expect, it } from "vitest";
import { networks } from "@dusk-network/networks";

import { apiNodeInfo } from "#lib/mock-data/index.js";

import {
  STAKE_CONTRACT,
  TRANSFER_CONTRACT,
  duskEvmAddressUrl,
  isMainnet,
  isTestNetwork,
  labelOf,
  networkLabel,
  networkOf,
} from "..";

/** @param {number | null | undefined} chainId */
const nodeOn = (chainId) => ({ ...apiNodeInfo, chain_id: chainId });

describe("network", () => {
  it.each([
    [1, networks.mainnet, "Mainnet", true, false],
    [2, networks.testnet, "Testnet", false, true],
    [3, networks.devnet, "Devnet", false, true],
    [0, null, "Localnet", false, true],
    [41, null, "Localnet", false, true],
    [null, null, "Localnet", false, true],
    [undefined, null, "Unknown", false, false],
  ])("identifies chain %s", (id, network, label, main, test) => {
    const node = nodeOn(id);
    expect(networkOf(id)).toBe(network);
    expect(networkLabel(node)).toBe(label);
    expect(isMainnet(node)).toBe(main);
    expect(isTestNetwork(node)).toBe(test);
  });
  it("keeps account and contract labels network-specific", () => {
    expect(labelOf(2, relayer)).toBe("Sozu relayer");
    expect(labelOf(1, relayer)).toBeNull();
    expect(labelOf(1, bscBridge)).toBe("BSC bridge");
    expect(labelOf(2, bscBridge)).toBeNull();
    expect(labelOf(2, "toString")).toBeNull();
  });

  it("names genesis contracts before the network is known", () => {
    for (const chainId of [0, undefined]) {
      expect(labelOf(chainId, STAKE_CONTRACT)).toBe("Stake contract");
      expect(labelOf(chainId, TRANSFER_CONTRACT)).toBe("Transfer contract");
    }
  });

  it("links to the correct DuskEVM explorer", () => {
    expect(duskEvmAddressUrl(address, 2)).toBe(
      `${networks.testnet.duskEvm?.explorerUrl}/address/${address}`,
    );
    expect(duskEvmAddressUrl(address, 2)).toBe(
      `https://explorer.testnet.evm.dusk.network/address/${address}`,
    );

    // None where there is no DuskEVM: mainnet for now, and other networks.
    for (const chainId of [1, 3, undefined]) {
      expect(duskEvmAddressUrl(address, chainId)).toBeNull();
    }
  });
});
