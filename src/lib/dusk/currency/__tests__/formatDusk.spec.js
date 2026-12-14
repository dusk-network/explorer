import { describe, expect, it } from "vitest";

import { formatDusk, formatDuskExact, formatFee, luxToDusk } from "..";

describe("formatDusk", () => {
  it("groups thousands and truncates to four decimals", () => {
    expect(formatDusk(1_481_554_712_345)).toBe("1,481.5547");
    expect(formatDusk(500_000_000)).toBe("0.5");
    expect(formatDusk(2_000_000_000)).toBe("2");
    expect(formatDusk(0)).toBe("0");
    expect(formatDusk(-1_234_567_890)).toBe("−1.2345");
  });

  it("avoids floating point noise", () => {
    // 9,435,908.7 DUSK, which LUX × 1e-9 shows as 9,435,908.700000001
    expect(formatDusk(9_435_908_700_000_000)).toBe("9,435,908.7");
    expect(formatDuskExact(9_435_908_700_000_000)).toBe("9,435,908.7");
    expect(formatDusk("13102790940789549")).toBe("13,102,790.9407");
    expect(formatDuskExact(13_102_790_940_789_549n)).toBe(
      "13,102,790.940789549",
    );
  });

  it("truncates small amounts to two significant digits", () => {
    expect(formatDusk(1_853_542)).toBe("0.0018");
    expect(formatDusk(99_999)).toBe("0.000099");
    expect(formatDusk(100_000)).toBe("0.0001");
    expect(formatDusk(1)).toBe("0.000000001");
    expect(formatDuskExact(99_999)).toBe("0.000099999");
  });

  it("defaults invalid amounts to zero", () => {
    expect(formatDusk(Number.NaN)).toBe("0");
    expect(formatDusk(undefined)).toBe("0");
    expect(formatDuskExact("not a number")).toBe("0");
  });
});

describe("formatFee", () => {
  it("rounds fees below 0.01 DUSK to two significant digits", () => {
    expect(formatFee(1_853_542)).toBe("0.0019");
    expect(formatFee(1_849_999)).toBe("0.0018");
    expect(formatFee(12_345_678)).toBe("0.0123");
    expect(formatFee(49_999)).toBe("0.00005");
    expect(formatFee(0)).toBe("0");
  });
});
it("converts LUX to DUSK", () => {
  expect(luxToDusk(1e9)).toBe(1);
  expect(luxToDusk(123_456_789_012)).toBe(123.456789012);
});
