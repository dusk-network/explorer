/**
 * Each unit, and how a list writes it: "18 s ago", "40 min ago". One day,
 * week, month or year keeps its words: "yesterday", "last week".
 *
 * @typedef {[Intl.RelativeTimeFormatUnit,number,string]} TimeUnit
 */
const day = 86400000;
/** @type {TimeUnit[]} */
const units = [
  ["year", 365 * day, "y"],
  ["month", 30 * day, "mo"],
  ["week", 7 * day, "wk"],
  ["day", day, "d"],
  ["hour", 3600000, "h"],
  ["minute", 60000, "min"],
  ["second", 1000, "s"],
];
const inWords = new Intl.RelativeTimeFormat("en", { numeric: "auto" });

/**
 * The largest unit the difference holds one of, and how many of it, to the
 * nearest. A count that rounds up to the next unit's worth is given in
 * that unit: 59.6 seconds is "1 minute", not "60 seconds".
 *
 * @param {number} diff
 */
function unitOf(diff) {
  const span = Math.abs(diff);
  let i = units.findIndex(([, factor]) => span >= factor);
  if (i < 0) i = units.length - 1;
  while (i > 0) {
    const factor = units[i][1];
    if (Math.round(span / factor) * factor < units[i - 1][1]) break;
    i--;
  }
  return units[i];
}
/**
 * How long ago, or how soon, in English, the units short: "18 s ago" or
 * "in 3 h"; but one day, week, month or year in words: "yesterday",
 * "last week".
 *
 * @param {Date} date
 * @return {String}
 */
function getRelativeTimeString(date) {
  const diff = date.getTime() - Date.now();
  const [unit, factor, short] = unitOf(diff);
  const count = Math.round(diff / factor);

  if (count === 0 || (Math.abs(count) === 1 && factor >= day)) {
    return inWords.format(count, unit);
  }

  const amount = `${Math.abs(count)} ${short}`;

  return count < 0 ? `${amount} ago` : `in ${amount}`;
}

export default getRelativeTimeString;
