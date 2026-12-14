import { describe, expect, it } from "vitest";

import { key } from "#lib/dusk/test-helpers/transfers.js";

import { gqlTransaction } from "#lib/mock-data/index.js";
import { shortId, middleEllipsis } from "..";
describe("shortId", () => {
  it("preserves case and six characters on each side", () => {
    expect(shortId(key)).toBe("qxwSid…kQ2Bgr");
    expect(shortId(gqlTransaction.tx.id)).toBe("487768…ac0e04");
    expect(shortId("abc123")).toBe("abc123");
  });
  it.each([
    ["Hello", 5, "Hello"],
    ["Hi", 2, "Hi"],
    ["HelloWorld", 3, "Hel…rld"],
    ["abcdef", 2, "ab…ef"],
    ["", 2, ""],
    ["A", 0, "…"],
    ["HelloWorld", 0, "…"],
  ])("shortens %s to %i characters per side", (value, n, expected) =>
    expect(middleEllipsis(value, n)).toBe(expected),
  );
});
