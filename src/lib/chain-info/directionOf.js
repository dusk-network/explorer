/**
 * Which way a transaction went for an account: out of it, into it, from it
 * back to itself, or neither, as when it only paid a contract another
 * account named.
 *
 * @param {ReturnType<typeof import("./summarizeTransaction").default>} summary
 * @param {string | null | undefined} account
 * @returns {"in" | "out" | "self" | undefined}
 */
export default function directionOf({ from, to }, account) {
  if (!account) return;
  const sent = from?.kind === "account" && from.address === account;
  const received = to?.kind === "account" && to.address === account;
  if (sent) return received ? "self" : "out";
  if (received) return "in";
}

/**
 * The sign an amount takes on an account's page, as in the web wallet: a
 * plus for what came in, a minus for what went out, and none for what was
 * sent to the account itself, for nothing, or for a failure, which moved
 * nothing.
 *
 * @param {"in" | "out" | "self" | undefined} direction
 * @param {NodeInteger} lux
 * @param {boolean} failed
 * @returns {"" | "+" | "−"}
 */
export const amountSign = (direction, lux, failed) =>
  failed || !lux
    ? ""
    : direction === "in"
      ? "+"
      : direction === "out"
        ? "−"
        : "";
