/**
 * DUSK as the explorer shows it, as `@dusk-network/app-core/amounts` writes
 * it for every Dusk app: lists and summaries show at most four decimals,
 * but two significant digits under 0.01 DUSK, the rest cut and trailing
 * zeros trimmed; fees paid round to the nearest; details and hover texts
 * show every decimal. The numbers are written in English, as the
 * explorer's others are.
 *
 * Every function takes LUX, as a number, a bigint or a string of digits.
 */

import { formatDusk as format } from "@dusk-network/app-core/amounts";

/** @param {bigint | number | string | null | undefined} value */
function toLux(value) {
  try {
    return BigInt(
      typeof value === "number" ? Math.trunc(value) : String(value ?? 0),
    );
  } catch {
    return 0n;
  }
}

/** @param {Parameters<typeof format>[1]} options */
const display =
  (options) => /** @param {Parameters<typeof toLux>[0]} value */ (value) =>
    format(toLux(value), { locale: "en", ...options }).text;

export const formatDuskExact = display({ mode: "exact" });
export const formatDusk = display({ round: "down" });
export const formatFee = display({ round: "nearest" });
