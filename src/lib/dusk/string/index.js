export { default as getRelativeTimeString } from "./getRelativeTimeString";
export { default as hexToBytes } from "./hexToBytes";
export { default as hexToText } from "./hexToText";
export { default as isValidHex } from "./isValidHex";
// Keep both ends in their original case. Phones use four characters, desktop six.
/** @param {string} id @param {number} [length] */
export const shortId = (id, length = 6) =>
  id.length <= 2 * length
    ? id
    : `${id.substring(0, length)}…${id.substring(id.length - length)}`;
export { shortId as middleEllipsis };
