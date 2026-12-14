import { expect, it } from "vitest";

import { hostProvisioners } from "#lib/mock-data/index.js";

import { calculateStats } from "..";

it.each([
  [213, 56732778800000000n, hostProvisioners],
  [0, 0n, []],
])(
  "counts %i active provisioners",
  (activeProvisioners, activeStake, roster) => {
    const lastBlock = 1498332;
    expect(calculateStats(roster, lastBlock)).toStrictEqual({
      activeProvisioners,
      activeStake,
      lastBlock,
      waitingProvisioners: 0,
      waitingStake: 0n,
    });
  },
);
