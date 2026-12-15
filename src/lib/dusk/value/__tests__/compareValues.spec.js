import { describe, expect, it } from "vitest";

import { compareValues } from "..";

describe("compareValues", () => {
  it.each([
    [1, 2],
    [-2, -1],
    [0, 9007199254740991],
    [9007199254740992n, 9007199254740993n],
    [9007199254740991, 9007199254740992n],
    [13102790940789547n, 14927768807078791n],
    [18446744073709551614n, 18446744073709551615n],
    [-9007199254740993n, 0],
    // As the node's JSON is read: text past 2^53, which orders by value.
    ["9007199254740993", "18446744073709551615"],
    [9007199254740991, "9007199254740993"],
    ["14927768807078791", 18446744073709551615n],
  ])("orders %s below %s in both directions", (less, more) => {
    expect(compareValues(less, more)).toBe(-1);
    expect(compareValues(more, less)).toBe(1);
  });

  it.each([
    [0, 0],
    [0, 0n],
    [9007199254740993n, 9007199254740993n],
    [9007199254740991, 9007199254740991n],
    ["18446744073709551615", 18446744073709551615n],
  ])("compares %s and %s as equal", (a, b) => {
    expect(compareValues(a, b)).toBe(0);
  });

  it("sorts one-LUX differences above 2^53", () => {
    const stakes = [
      9007199254740993n,
      18446744073709551615n,
      9007199254740992n,
      42,
      14927768807078791n,
    ];

    expect(stakes.toSorted(compareValues)).toStrictEqual([
      42,
      9007199254740992n,
      9007199254740993n,
      14927768807078791n,
      18446744073709551615n,
    ]);
  });
});
