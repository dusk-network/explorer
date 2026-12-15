/**
 * We take into account only provisioners with
 * the minimum stake amount of 1000 Dusk (1e12 Lux).
 *
 * @param {HostProvisioner} provisioner
 */
const isValid = (provisioner) =>
  BigInt(provisioner.amount) >= 1_000_000_000_000n;

/**
 * Sums the provisioners' amounts, exactly: added as numbers, a total past
 * 2^53 LUX loses digits. Zero if there are none.
 *
 * @param {HostProvisioner[]} provisioners
 * @returns {bigint}
 */
const sumByAmount = (provisioners) =>
  provisioners.reduce((total, p) => total + BigInt(p.amount), 0n);

/**
 * @param {HostProvisioner[]} provisioners
 * @param {number} lastHeight
 * @returns {Stats}
 */
function calculateStats(provisioners, lastHeight) {
  /** @param {HostProvisioner} p */
  const isActive = (p) => p.eligibility <= lastHeight;
  const valid = provisioners.filter(isValid);
  const activeProvisioners = valid.filter(isActive);
  const waitingProvisioners = valid.filter((p) => !isActive(p));

  return {
    activeProvisioners: activeProvisioners.length,
    activeStake: sumByAmount(activeProvisioners),
    lastBlock: lastHeight,
    waitingProvisioners: waitingProvisioners.length,
    waitingStake: sumByAmount(waitingProvisioners),
  };
}

export default calculateStats;
