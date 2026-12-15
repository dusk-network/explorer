/**
 * Orders two integers, smaller first, exactly: numbers, bigints and the
 * decimal text of one past 2^53 compare by their values. Subtracting would
 * lose the difference between two numbers past 2^53, and two texts compare
 * by their characters.
 *
 * @param {NodeInteger | bigint} a
 * @param {NodeInteger | bigint} b
 * @returns {number}
 */
function compareValues(a, b) {
  const [x, y] = [BigInt(a), BigInt(b)];

  return x < y ? -1 : x > y ? 1 : 0;
}

export default compareValues;
