/**
 * Each unit, and how a list writes it: "18 s ago", "40 min ago". One day,
 * week, month or year keeps its words: "yesterday", "last week".
 *
 * @typedef {{
 *   factor: number,
 *   name: Intl.RelativeTimeFormatUnit,
 *   short: string,
 *   words?: boolean,
 * }} TimeUnit
 */

/** @type {TimeUnit[]} */
const units = [
  { name: "year", factor: 1000 * 60 * 60 * 24 * 365, short: "y", words: true },
  { name: "month", factor: 1000 * 60 * 60 * 24 * 30, short: "mo", words: true },
  { name: "week", factor: 1000 * 60 * 60 * 24 * 7, short: "wk", words: true },
  { name: "day", factor: 1000 * 60 * 60 * 24, short: "d", words: true },
  { name: "hour", factor: 1000 * 60 * 60, short: "h" },
  { name: "minute", factor: 1000 * 60, short: "min" },
  { name: "second", factor: 1000, short: "s" },
];

const inWords = new Intl.RelativeTimeFormat("en", { numeric: "auto" });

/**
 * The largest unit the difference holds one of, and how many of it, to the
 * nearest. A count that rounds up to the next unit's worth is given in
 * that unit: 59.6 seconds is "1 minute", not "60 seconds".
 *
 * @private
 * @param {Number} diff
 * @returns {[Number, TimeUnit]}
 */
function getCountAndUnit(diff) {
  const index = units.findIndex((unit) => Math.abs(diff) >= unit.factor);
  let unitIndex = index === -1 ? units.length - 1 : index;

  while (
    unitIndex > 0 &&
    Math.round(Math.abs(diff) / units[unitIndex].factor) *
      units[unitIndex].factor >=
      units[unitIndex - 1].factor
  ) {
    unitIndex -= 1;
  }

  const unit = units[unitIndex];

  return [Math.round(diff / unit.factor), unit];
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
  const [count, unit] = getCountAndUnit(date.getTime() - Date.now());

  if (count === 0 || (Math.abs(count) === 1 && unit.words)) {
    return inWords.format(count, unit.name);
  }

  const amount = `${Math.abs(count)} ${unit.short}`;

  return count < 0 ? `${amount} ago` : `in ${amount}`;
}

export default getRelativeTimeString;
