/**
 * The stake contract's calls in plain words, as the Dusk wallets name
 * them: the type that pages and lists give, by function. A contract
 * staking for itself reads the same.
 *
 * @type {Map<string, string>}
 */
export const stakeCallLabels = new Map([
  ["stake", "Stake"],
  ["stake_from_contract", "Stake"],
  ["unstake", "Unstake"],
  ["unstake_from_contract", "Unstake"],
  ["withdraw", "Claim rewards"],
  ["withdraw_from_contract", "Claim rewards"],
]);
