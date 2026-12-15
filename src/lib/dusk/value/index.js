export { default as compareValues } from "./compareValues";
/** @param {string} locale */
export const createCompactFormatter = (locale) =>
  new Intl.NumberFormat(locale, {
    notation: "compact",
    maximumFractionDigits: 2,
    minimumFractionDigits: 2,
  }).format;
/** @param {string} locale @param {number} [minimumFractionDigits] @param {number} [maximumFractionDigits] */
export const createValueFormatter = (
  locale,
  minimumFractionDigits = 0,
  maximumFractionDigits = 9,
) =>
  new Intl.NumberFormat(locale, {
    minimumFractionDigits,
    maximumFractionDigits,
  }).format;
const formatEnglish = createValueFormatter("en");

/**
 * A number in English, and an integer the node wrote as text past 2^53
 * with every digit.
 *
 * @param {number | bigint | string} value
 */
export const formatNumber = (value) =>
  formatEnglish(typeof value === "string" ? BigInt(value) : value);
