/**
 * Whether words say a transaction waits for a block.
 *
 * @param {string} text
 */
export const saysPending = (text) =>
  /\b(mempool|pending|not yet|not confirmed yet|being processed|once it's in a block)\b/i.test(
    text,
  );

/**
 * Whether words say a transaction is confirmed: "confirmed", but for "not
 * (yet) (been) confirmed".
 *
 * @param {string} text
 */
export const saysConfirmed = (text) =>
  /\bconfirmed\b/i.test(
    text.replace(/\bnot (?:yet )?(?:been )?confirmed\b/gi, ""),
  );
