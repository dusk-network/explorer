import { describe, expect, it } from "vitest";

import { formatJson } from "..";

describe("formatJson", () => {
  it("indents JSON without rounding", () => {
    const text =
      '{"value":14927768807078791,"max":18446744073709551615,"low":-9007199254740993,"nonce":7,"text":"18446744073709551615","list":[],"none":null,"empty":{ }}';

    expect(formatJson(text)).toBe(`{
  "value": 14927768807078791,
  "max": 18446744073709551615,
  "low": -9007199254740993,
  "nonce": 7,
  "text": "18446744073709551615",
  "list": [],
  "none": null,
  "empty": {}
}`);
  });

  it.each([
    { a: [1, 2.5, "3"], b: { c: true, d: null }, e: "é\n" },
    [[], {}, [[1, [2]], { f: [] }]],
    { "a, b": "c: [d] {e}", g: 'say "hi", \\ ok', h: "" },
    "text",
    -0.5,
    null,
  ])("matches JSON.stringify for %j", (value) => {
    const text = JSON.stringify(value);

    expect(formatJson(text)).toBe(JSON.stringify(value, null, 2));
    expect(formatJson(JSON.stringify(value, null, 4))).toBe(
      JSON.stringify(value, null, 2),
    );
  });

  it("handles millions of escapes", () => {
    // A long string a transaction chose mustn't fail its page.
    const value = '\\"'.repeat(2_000_000);

    expect(formatJson(JSON.stringify({ value }))).toBe(
      JSON.stringify({ value }, null, 2),
    );
  });

  it.each(["", "{", '{"a":}', '"open', "[1 2]", "<html>502</html>"])(
    "rejects %j",
    (text) => {
      expect(() => formatJson(text)).toThrow(SyntaxError);
    },
  );
});
