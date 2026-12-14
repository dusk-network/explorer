import { expect, it, vi } from "vitest";
import { getRelativeTimeString } from "..";

it.each([
  [0, "now"],
  [-59000, "59 s ago"],
  [-59600, "1 min ago"],
  [3599900, "in 1 h"],
  [-86400000, "yesterday"],
  [-604800000, "last week"],
  [2592000000, "next month"],
  [-31536000000, "last year"],
])("formats an offset of %i ms as %s", (offset, expected) => {
  const clock = vi.spyOn(Date, "now").mockReturnValue(0);
  try {
    expect(getRelativeTimeString(new Date(offset))).toBe(expected);
  } finally {
    clock.mockRestore();
  }
});
