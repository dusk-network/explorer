export { formatDusk, formatDuskExact, formatFee } from "./formatDusk";
/** Convert to a floating-point DUSK amount for price estimates only.
 * @param {number} lux */
export const luxToDusk = (lux) => lux * 1e-9;
