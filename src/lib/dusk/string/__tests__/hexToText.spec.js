import { describe, expect, it } from "vitest";

import { hexToText } from "..";

describe("hexToText", () => {
  it("decodes UTF-8", () => {
    expect(hexToText("73616d2072362077772073656e64")).toBe("sam r6 ww send");
    expect(hexToText("4361666520e298952031")).toBe("Cafe ☕ 1");
    expect(hexToText("6c696e65310a6c696e6532")).toBe("line1\nline2");
  });

  it.each([
    "ff00",
    "c328",
    "0102030405",
    "",
    "abc",
    "not hex",
    // C1 control (NEL), right-to-left override and a leading BOM a decoder would drop.
    "c285",
    "e280ae",
    "efbbbf6869",
  ])("rejects malformed or unsafe text %s", (input) =>
    expect(hexToText(input)).toBeNull(),
  );
  it("rejects bidi and invisible text but permits indentation", () => {
    const hex = (/** @type {string} */ text) =>
      Array.from(new TextEncoder().encode(text), (b) =>
        b.toString(16).padStart(2, "0"),
      ).join("");

    for (const text of [
      "pay \u202Etxt.exe",
      "a\u2066b\u2069",
      "a\u200Bb",
      "a\uFEFFb",
      "a\u2028b",
    ])
      expect(hexToText(hex(text))).toBeNull();
    expect(hexToText(hex("tab\there\r\nok"))).toBe("tab\there\r\nok");
  });
});
